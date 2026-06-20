import { Router, Request, Response } from 'express';
import db from '../db';
import type { Inspection, Athlete, Bike } from '../../shared/types';

const router = Router();

function mapInspection(row: any): Inspection {
  return {
    id: row.id,
    bikeId: row.bike_id,
    athleteId: row.athlete_id,
    status: row.status,
    items: {
      weight: {
        pass: !!row.weight_pass,
        value: row.weight_value,
        note: row.weight_note || undefined,
      },
      dimensions: {
        pass: !!row.dimensions_pass,
        note: row.dimensions_note || undefined,
      },
      brakes: {
        pass: !!row.brakes_pass,
        note: row.brakes_note || undefined,
      },
      tirePressure: {
        pass: !!row.tire_pressure_pass,
        front: row.tire_pressure_front,
        rear: row.tire_pressure_rear,
        note: row.tire_pressure_note || undefined,
      },
      serialNumber: {
        pass: !!row.serial_number_pass,
        note: row.serial_number_note || undefined,
      },
    },
    rectifyCount: row.rectify_count,
    inspectedAt: row.inspected_at,
    passedAt: row.passed_at || undefined,
  };
}

function mapAthlete(row: any): Athlete {
  return {
    id: row.id,
    name: row.name,
    height: row.height,
    armSpan: row.arm_span,
    discipline: row.discipline,
    powerRangeMin: row.power_range_min,
    powerRangeMax: row.power_range_max,
    ridingPosition: row.riding_position,
    createdAt: row.created_at,
    createdBy: row.created_by,
  };
}

function mapBike(row: any): Bike {
  return {
    id: row.id,
    frameNumber: row.frame_number,
    type: row.type,
    weight: row.weight,
    geometry: {
      stack: row.geometry_stack,
      reach: row.geometry_reach,
      headTubeAngle: row.head_tube_angle,
      seatTubeAngle: row.seat_tube_angle,
      wheelBase: row.wheel_base,
    },
    wheelset: row.wheelset,
    handlebarPosition: row.handlebar_position,
    seatHeight: row.seat_height,
    athleteId: row.athlete_id,
    createdAt: row.created_at,
    createdBy: row.created_by,
  };
}

router.get('/', (req: Request, res: Response) => {
  const { status } = req.query;
  let sql = `SELECT * FROM inspections`;
  let params: any[] = [];
  if (status) {
    sql += ` WHERE status = ?`;
    params.push(status);
  }
  sql += ` ORDER BY inspected_at DESC`;

  const rows = db.prepare(sql).all(...params);

  const inspections = rows.map((row: any) => {
    const inspection = mapInspection(row);
    const athleteRow = db
      .prepare(`SELECT * FROM athletes WHERE id = ?`)
      .get(inspection.athleteId);
    if (athleteRow) {
      inspection.athlete = mapAthlete(athleteRow);
    }
    const bikeRow = db
      .prepare(`SELECT * FROM bikes WHERE id = ?`)
      .get(inspection.bikeId);
    if (bikeRow) {
      inspection.bike = mapBike(bikeRow);
    }
    return inspection;
  });

  res.json(inspections);
});

router.get('/:id', (req: Request, res: Response) => {
  const row = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: '检录记录不存在' });
  }

  const inspection = mapInspection(row);
  const athleteRow = db
    .prepare(`SELECT * FROM athletes WHERE id = ?`)
    .get(inspection.athleteId);
  if (athleteRow) {
    inspection.athlete = mapAthlete(athleteRow);
  }
  const bikeRow = db
    .prepare(`SELECT * FROM bikes WHERE id = ?`)
    .get(inspection.bikeId);
  if (bikeRow) {
    inspection.bike = mapBike(bikeRow);
  }

  res.json(inspection);
});

router.post('/', (req: Request, res: Response) => {
  const { bikeId, athleteId } = req.body;

  const existing = db
    .prepare(
      `SELECT id FROM inspections WHERE bike_id = ? AND athlete_id = ? AND status IN ('pending', 'rectify')`
    )
    .get(bikeId, athleteId);

  if (existing) {
    return res.status(400).json({ error: '该车辆已有未完成的检录记录' });
  }

  const result = db
    .prepare(
      `INSERT INTO inspections (bike_id, athlete_id, status) VALUES (?, ?, 'pending')`
    )
    .run(bikeId, athleteId);

  const row = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(result.lastInsertRowid);
  res.status(201).json(mapInspection(row));
});

router.put('/:id', (req: Request, res: Response) => {
  const { items } = req.body;

  const existing = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(req.params.id) as any;
  if (!existing) {
    return res.status(404).json({ error: '检录记录不存在' });
  }

  const allPassed =
    items.weight.pass &&
    items.dimensions.pass &&
    items.brakes.pass &&
    items.tirePressure.pass &&
    items.serialNumber.pass;

  const hasAnyFail =
    !items.weight.pass ||
    !items.dimensions.pass ||
    !items.brakes.pass ||
    !items.tirePressure.pass ||
    !items.serialNumber.pass;

  let status = existing.status;
  if (allPassed) {
    status = 'passed';
  } else if (hasAnyFail) {
    status = 'rectify';
  }

  db.prepare(
    `UPDATE inspections 
     SET status = ?,
         weight_pass = ?, weight_value = ?, weight_note = ?,
         dimensions_pass = ?, dimensions_note = ?,
         brakes_pass = ?, brakes_note = ?,
         tire_pressure_pass = ?, tire_pressure_front = ?, tire_pressure_rear = ?, tire_pressure_note = ?,
         serial_number_pass = ?, serial_number_note = ?,
         passed_at = ?
     WHERE id = ?`
  ).run(
    status,
    items.weight.pass ? 1 : 0,
    items.weight.value,
    items.weight.note || null,
    items.dimensions.pass ? 1 : 0,
    items.dimensions.note || null,
    items.brakes.pass ? 1 : 0,
    items.brakes.note || null,
    items.tirePressure.pass ? 1 : 0,
    items.tirePressure.front,
    items.tirePressure.rear,
    items.tirePressure.note || null,
    items.serialNumber.pass ? 1 : 0,
    items.serialNumber.note || null,
    status === 'passed' ? new Date().toISOString() : null,
    req.params.id
  );

  const row = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(req.params.id);
  res.json(mapInspection(row));
});

router.post('/:id/rectify', (req: Request, res: Response) => {
  const { notes, adjustedBy } = req.body;

  const existing = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(req.params.id) as any;
  if (!existing) {
    return res.status(404).json({ error: '检录记录不存在' });
  }

  const newRectifyCount = existing.rectify_count + 1;

  db.prepare(
    `UPDATE inspections 
     SET status = 'pending', rectify_count = ?, inspected_at = ?
     WHERE id = ?`
  ).run(
    newRectifyCount,
    new Date().toISOString(),
    req.params.id
  );

  if (notes && adjustedBy) {
    const failItems: Array<{ field: string; note: string }> = [];
    if (!existing.weight_pass && existing.weight_note) {
      failItems.push({ field: 'weight', note: existing.weight_note });
    }
    if (!existing.dimensions_pass && existing.dimensions_note) {
      failItems.push({ field: 'dimensions', note: existing.dimensions_note });
    }
    if (!existing.brakes_pass && existing.brakes_note) {
      failItems.push({ field: 'brakes', note: existing.brakes_note });
    }
    if (!existing.tire_pressure_pass && existing.tire_pressure_note) {
      failItems.push({ field: 'tirePressure', note: existing.tire_pressure_note });
    }
    if (!existing.serial_number_pass && existing.serial_number_note) {
      failItems.push({ field: 'serialNumber', note: existing.serial_number_note });
    }

    const insertAdjust = db.prepare(`
      INSERT INTO adjustment_history (bike_id, athlete_id, field, old_value, new_value, adjusted_by, note)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    failItems.forEach(item => {
      insertAdjust.run(
        existing.bike_id,
        existing.athlete_id,
        item.field,
        item.note,
        '已整改',
        adjustedBy,
        notes
      );
    });
  }

  const row = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(req.params.id);
  res.json(mapInspection(row));
});

export default router;
