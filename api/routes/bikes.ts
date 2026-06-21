import { Router, Request, Response } from "express";
import db from "../db";
import type { Bike, Athlete } from "../../shared/types";

const router = Router();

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

router.get("/", (req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT b.*, a.name as athlete_name 
       FROM bikes b 
       LEFT JOIN athletes a ON b.athlete_id = a.id 
       ORDER BY b.created_at DESC`,
    )
    .all();

  const bikes = rows.map((row: any) => {
    const bike = mapBike(row);
    if (row.athlete_id) {
      const athleteRow = db
        .prepare(`SELECT * FROM athletes WHERE id = ?`)
        .get(row.athlete_id);
      if (athleteRow) {
        bike.athlete = mapAthlete(athleteRow);
      }
    }
    return bike;
  });

  res.json(bikes);
});

router.get("/:id", (req: Request, res: Response) => {
  const row = db.prepare(`SELECT * FROM bikes WHERE id = ?`).get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: "车辆不存在" });
  }

  const bike = mapBike(row);
  if (bike.athleteId) {
    const athleteRow = db
      .prepare(`SELECT * FROM athletes WHERE id = ?`)
      .get(bike.athleteId);
    if (athleteRow) {
      bike.athlete = mapAthlete(athleteRow);
    }
  }

  res.json(bike);
});

router.post("/", (req: Request, res: Response) => {
  const {
    frameNumber,
    type,
    weight,
    geometry,
    wheelset,
    handlebarPosition,
    seatHeight,
    athleteId,
    createdBy,
  } = req.body;

  const result = db
    .prepare(
      `INSERT INTO bikes (frame_number, type, weight, geometry_stack, geometry_reach, head_tube_angle, 
                          seat_tube_angle, wheel_base, wheelset, handlebar_position, seat_height, athlete_id, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      frameNumber,
      type,
      weight,
      geometry.stack,
      geometry.reach,
      geometry.headTubeAngle,
      geometry.seatTubeAngle,
      geometry.wheelBase,
      wheelset,
      handlebarPosition,
      seatHeight,
      athleteId || null,
      createdBy,
    );

  const row = db
    .prepare(`SELECT * FROM bikes WHERE id = ?`)
    .get(result.lastInsertRowid);
  res.status(201).json(mapBike(row));
});

router.put("/:id", (req: Request, res: Response) => {
  const {
    frameNumber,
    type,
    weight,
    geometry,
    wheelset,
    handlebarPosition,
    seatHeight,
  } = req.body;

  const existing = db
    .prepare(`SELECT id, athlete_id FROM bikes WHERE id = ?`)
    .get(req.params.id) as
    | { id: number; athlete_id: number | null }
    | undefined;
  if (!existing) {
    return res.status(404).json({ error: "车辆不存在" });
  }

  const oldBike = db
    .prepare(`SELECT * FROM bikes WHERE id = ?`)
    .get(req.params.id) as any;

  db.prepare(
    `UPDATE bikes 
     SET frame_number = ?, type = ?, weight = ?, geometry_stack = ?, geometry_reach = ?, 
         head_tube_angle = ?, seat_tube_angle = ?, wheel_base = ?, wheelset = ?, 
         handlebar_position = ?, seat_height = ?
     WHERE id = ?`,
  ).run(
    frameNumber,
    type,
    weight,
    geometry.stack,
    geometry.reach,
    geometry.headTubeAngle,
    geometry.seatTubeAngle,
    geometry.wheelBase,
    wheelset,
    handlebarPosition,
    seatHeight,
    req.params.id,
  );

  const fieldMap: Record<string, string> = {
    weight: "weight",
    handlebarPosition: "handlebar_position",
    seatHeight: "seat_height",
    geometry_stack: "geometry_stack",
    geometry_reach: "geometry_reach",
    wheelset: "wheelset",
  };

  const changes: Array<{ field: string; oldVal: string; newVal: string }> = [];
  if (oldBike.weight !== weight) {
    changes.push({
      field: "weight",
      oldVal: String(oldBike.weight),
      newVal: String(weight),
    });
  }
  if (oldBike.handlebar_position !== handlebarPosition) {
    changes.push({
      field: "handlebarPosition",
      oldVal: String(oldBike.handlebar_position),
      newVal: String(handlebarPosition),
    });
  }
  if (oldBike.seat_height !== seatHeight) {
    changes.push({
      field: "seatHeight",
      oldVal: String(oldBike.seat_height),
      newVal: String(seatHeight),
    });
  }
  if (oldBike.wheelset !== wheelset) {
    changes.push({
      field: "wheelset",
      oldVal: oldBike.wheelset,
      newVal: wheelset,
    });
  }

  const insertAdjust = db.prepare(`
    INSERT INTO adjustment_history (bike_id, athlete_id, field, old_value, new_value, adjusted_by, note)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  changes.forEach((c) => {
    if (existing.athlete_id) {
      insertAdjust.run(
        req.params.id,
        existing.athlete_id,
        c.field,
        c.oldVal,
        c.newVal,
        "系统更新",
        "参数调整",
      );
    }
  });

  const row = db.prepare(`SELECT * FROM bikes WHERE id = ?`).get(req.params.id);
  res.json(mapBike(row));
});

router.post("/:id/assign", (req: Request, res: Response) => {
  const { athleteId, adjustedBy } = req.body;

  const existing = db
    .prepare(`SELECT * FROM bikes WHERE id = ?`)
    .get(req.params.id) as any;
  if (!existing) {
    return res.status(404).json({ error: "车辆不存在" });
  }

  const oldAthleteId = existing.athlete_id;

  db.prepare(`UPDATE bikes SET athlete_id = ? WHERE id = ?`).run(
    athleteId || null,
    req.params.id,
  );

  if (athleteId && oldAthleteId !== athleteId) {
    db.prepare(
      `
      INSERT INTO adjustment_history (bike_id, athlete_id, field, old_value, new_value, adjusted_by, note)
      VALUES (?, ?, 'athlete', ?, ?, ?, '车辆分配变更')
    `,
    ).run(
      req.params.id,
      athleteId,
      oldAthleteId ? String(oldAthleteId) : "无",
      String(athleteId),
      adjustedBy || "系统",
    );
  }

  const row = db.prepare(`SELECT * FROM bikes WHERE id = ?`).get(req.params.id);
  res.json(mapBike(row));
});

router.delete("/:id", (req: Request, res: Response) => {
  const existing = db
    .prepare(`SELECT id FROM bikes WHERE id = ?`)
    .get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: "车辆不存在" });
  }

  db.prepare(`DELETE FROM bikes WHERE id = ?`).run(req.params.id);
  res.status(204).send();
});

export default router;