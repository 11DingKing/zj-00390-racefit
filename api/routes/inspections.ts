import { Router, Request, Response } from "express";
import db from "../db";
import type {
  Inspection,
  Athlete,
  Bike,
  InspectionItems,
  InspectionValidationResult,
  Discipline,
} from "../../shared/types";

const router = Router();

const WEIGHT_RULES: Record<
  Discipline,
  { min: number; max: number; label: string }
> = {
  track: { min: 5.0, max: 6.8, label: "场地车限重 ≤ 6.800 kg" },
  road: { min: 5.0, max: 7.5, label: "公路车限重 ≤ 7.500 kg" },
};

const DIMENSION_RULES = {
  wheelBase: {
    track: { min: 950, max: 1000, label: "场地车轴距 950~1000mm" },
    road: { min: 960, max: 1010, label: "公路车轴距 960~1010mm" },
  },
  headTubeAngle: {
    track: { min: 71.0, max: 76.0, label: "场地车头管角 71°~76°" },
    road: { min: 70.0, max: 75.0, label: "公路车头管角 70°~75°" },
  },
  seatTubeAngle: {
    track: { min: 72.0, max: 78.0, label: "场地车座管角 72°~78°" },
    road: { min: 70.0, max: 76.0, label: "公路车座管角 70°~76°" },
  },
};

const TIRE_PRESSURE_RULES: Record<
  Discipline,
  {
    front: { min: number; max: number; label: string };
    rear: { min: number; max: number; label: string };
  }
> = {
  track: {
    front: { min: 8.0, max: 12.0, label: "场地车前轮 8.0~12.0 bar" },
    rear: { min: 8.0, max: 12.0, label: "场地车后轮 8.0~12.0 bar" },
  },
  road: {
    front: { min: 6.0, max: 10.0, label: "公路车前轮 6.0~10.0 bar" },
    rear: { min: 6.0, max: 10.0, label: "公路车后轮 6.0~10.0 bar" },
  },
};

function validateWeight(
  measuredValue: number | null,
  discipline: Discipline,
): { pass: boolean; reason?: string } {
  if (measuredValue === null || measuredValue === undefined) {
    return { pass: false, reason: "未填写实测重量" };
  }
  const rule = WEIGHT_RULES[discipline];
  if (measuredValue < rule.min) {
    return {
      pass: false,
      reason: `实测重量 ${measuredValue.toFixed(3)}kg 低于下限 ${rule.min}kg`,
    };
  }
  if (measuredValue > rule.max) {
    return {
      pass: false,
      reason: `实测重量 ${measuredValue.toFixed(3)}kg 超标，上限 ${rule.max}kg`,
    };
  }
  return { pass: true };
}

function validateDimensions(bike: Bike): { pass: boolean; reason?: string } {
  const d = bike.type as Discipline;
  const reasons: string[] = [];

  const wbRule = DIMENSION_RULES.wheelBase[d];
  if (
    bike.geometry.wheelBase < wbRule.min ||
    bike.geometry.wheelBase > wbRule.max
  ) {
    reasons.push(
      `轴距 ${bike.geometry.wheelBase}mm 不在 ${wbRule.min}~${wbRule.max}mm 范围内`,
    );
  }

  const htaRule = DIMENSION_RULES.headTubeAngle[d];
  if (
    bike.geometry.headTubeAngle < htaRule.min ||
    bike.geometry.headTubeAngle > htaRule.max
  ) {
    reasons.push(
      `头管角 ${bike.geometry.headTubeAngle}° 不在 ${htaRule.min}°~${htaRule.max}° 范围内`,
    );
  }

  const staRule = DIMENSION_RULES.seatTubeAngle[d];
  if (
    bike.geometry.seatTubeAngle < staRule.min ||
    bike.geometry.seatTubeAngle > staRule.max
  ) {
    reasons.push(
      `座管角 ${bike.geometry.seatTubeAngle}° 不在 ${staRule.min}°~${staRule.max}° 范围内`,
    );
  }

  if (reasons.length > 0) {
    return { pass: false, reason: reasons.join("；") };
  }
  return { pass: true };
}

function validateBrakes(items: InspectionItems): {
  pass: boolean;
  reason?: string;
} {
  if (!items.brakes.pass) {
    return { pass: false, reason: items.brakes.note || "刹车检查未通过" };
  }
  return { pass: true };
}

function validateTirePressure(
  front: number | null,
  rear: number | null,
  discipline: Discipline,
): { pass: boolean; reason?: string } {
  const rule = TIRE_PRESSURE_RULES[discipline];
  const reasons: string[] = [];

  if (front === null || front === undefined) {
    return { pass: false, reason: "未填写前轮胎压" };
  }
  if (rear === null || rear === undefined) {
    return { pass: false, reason: "未填写后轮胎压" };
  }

  if (front < rule.front.min || front > rule.front.max) {
    reasons.push(
      `前轮 ${front}bar 不在 ${rule.front.min}~${rule.front.max}bar`,
    );
  }
  if (rear < rule.rear.min || rear > rule.rear.max) {
    reasons.push(`后轮 ${rear}bar 不在 ${rule.rear.min}~${rule.rear.max}bar`);
  }

  if (reasons.length > 0) {
    return { pass: false, reason: reasons.join("；") };
  }
  return { pass: true };
}

function validateSerialNumber(
  observedFrameNumber: string | undefined,
  registeredFrameNumber: string,
): { pass: boolean; reason?: string } {
  if (!observedFrameNumber) {
    return { pass: false, reason: "未填写实测编号" };
  }
  if (observedFrameNumber.trim() !== registeredFrameNumber.trim()) {
    return {
      pass: false,
      reason: `实测编号 "${observedFrameNumber}" 与登记编号 "${registeredFrameNumber}" 不一致`,
    };
  }
  return { pass: true };
}

function validateInspection(
  items: InspectionItems,
  bike: Bike,
): InspectionValidationResult[] {
  const discipline = bike.type as Discipline;
  return [
    {
      item: "weight",
      ...validateWeight(items.weight.value, discipline),
    },
    {
      item: "dimensions",
      ...validateDimensions(bike),
    },
    {
      item: "brakes",
      ...validateBrakes(items),
    },
    {
      item: "tirePressure",
      ...validateTirePressure(
        items.tirePressure.front,
        items.tirePressure.rear,
        discipline,
      ),
    },
    {
      item: "serialNumber",
      ...validateSerialNumber(
        items.serialNumber.observedFrameNumber,
        bike.frameNumber,
      ),
    },
  ];
}

router.get("/rules", (_req: Request, res: Response) => {
  res.json({
    weight: WEIGHT_RULES,
    dimensions: DIMENSION_RULES,
    tirePressure: TIRE_PRESSURE_RULES,
    serialNumber: { mustMatch: true },
  });
});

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
        observedFrameNumber: row.serial_number_observed || undefined,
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

router.get("/", (req: Request, res: Response) => {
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

router.get("/:id", (req: Request, res: Response) => {
  const row = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: "检录记录不存在" });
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

router.post("/", (req: Request, res: Response) => {
  const { bikeId, athleteId } = req.body;

  const existing = db
    .prepare(
      `SELECT id FROM inspections WHERE bike_id = ? AND athlete_id = ? AND status IN ('pending', 'rectify')`,
    )
    .get(bikeId, athleteId);

  if (existing) {
    return res.status(400).json({ error: "该车辆已有未完成的检录记录" });
  }

  const result = db
    .prepare(
      `INSERT INTO inspections (bike_id, athlete_id, status) VALUES (?, ?, 'pending')`,
    )
    .run(bikeId, athleteId);

  const row = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(result.lastInsertRowid);
  res.status(201).json(mapInspection(row));
});

router.put("/:id", (req: Request, res: Response) => {
  const { items } = req.body;

  const existing = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(req.params.id) as any;
  if (!existing) {
    return res.status(404).json({ error: "检录记录不存在" });
  }

  const bikeRow = db
    .prepare(`SELECT * FROM bikes WHERE id = ?`)
    .get(existing.bike_id) as any;
  if (!bikeRow) {
    return res.status(400).json({ error: "关联车辆不存在" });
  }
  const bike = mapBike(bikeRow);

  const validationResults = validateInspection(items, bike);

  const forcedItems: InspectionItems = {
    weight: {
      ...items.weight,
      pass: validationResults.find((v) => v.item === "weight")!.pass,
    },
    dimensions: {
      ...items.dimensions,
      pass: validationResults.find((v) => v.item === "dimensions")!.pass,
    },
    brakes: {
      ...items.brakes,
      pass: validationResults.find((v) => v.item === "brakes")!.pass,
    },
    tirePressure: {
      ...items.tirePressure,
      pass: validationResults.find((v) => v.item === "tirePressure")!.pass,
    },
    serialNumber: {
      ...items.serialNumber,
      pass: validationResults.find((v) => v.item === "serialNumber")!.pass,
    },
  };

  for (const vr of validationResults) {
    if (!vr.pass) {
      const key = vr.item as keyof InspectionItems;
      if (!forcedItems[key].note) {
        forcedItems[key].note = vr.reason;
      }
    }
  }

  const allPassed =
    forcedItems.weight.pass &&
    forcedItems.dimensions.pass &&
    forcedItems.brakes.pass &&
    forcedItems.tirePressure.pass &&
    forcedItems.serialNumber.pass;

  let status: string;
  if (allPassed) {
    status = "passed";
  } else {
    status = "rectify";
  }

  db.prepare(
    `UPDATE inspections 
     SET status = ?,
         weight_pass = ?, weight_value = ?, weight_note = ?,
         dimensions_pass = ?, dimensions_note = ?,
         brakes_pass = ?, brakes_note = ?,
         tire_pressure_pass = ?, tire_pressure_front = ?, tire_pressure_rear = ?, tire_pressure_note = ?,
         serial_number_pass = ?, serial_number_observed = ?, serial_number_note = ?,
         passed_at = ?
     WHERE id = ?`,
  ).run(
    status,
    forcedItems.weight.pass ? 1 : 0,
    forcedItems.weight.value,
    forcedItems.weight.note || null,
    forcedItems.dimensions.pass ? 1 : 0,
    forcedItems.dimensions.note || null,
    forcedItems.brakes.pass ? 1 : 0,
    forcedItems.brakes.note || null,
    forcedItems.tirePressure.pass ? 1 : 0,
    forcedItems.tirePressure.front,
    forcedItems.tirePressure.rear,
    forcedItems.tirePressure.note || null,
    forcedItems.serialNumber.pass ? 1 : 0,
    forcedItems.serialNumber.observedFrameNumber || null,
    forcedItems.serialNumber.note || null,
    status === "passed" ? new Date().toISOString() : null,
    req.params.id,
  );

  const row = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(req.params.id);
  const updatedInspection = mapInspection(row);
  (updatedInspection as any).validationResults = validationResults;
  res.json(updatedInspection);
});

router.post("/:id/rectify", (req: Request, res: Response) => {
  const { notes, adjustedBy } = req.body;

  const existing = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(req.params.id) as any;
  if (!existing) {
    return res.status(404).json({ error: "检录记录不存在" });
  }

  const newRectifyCount = existing.rectify_count + 1;

  db.prepare(
    `UPDATE inspections 
     SET status = 'pending',
         rectify_count = ?,
         inspected_at = ?,
         weight_pass = 0, weight_value = NULL,
         dimensions_pass = 0,
         brakes_pass = 0,
         tire_pressure_pass = 0, tire_pressure_front = NULL, tire_pressure_rear = NULL,
         serial_number_pass = 0, serial_number_observed = NULL,
         passed_at = NULL
     WHERE id = ?`,
  ).run(newRectifyCount, new Date().toISOString(), req.params.id);

  if (notes && adjustedBy) {
    const failItems: Array<{ field: string; note: string }> = [];
    if (!existing.weight_pass && existing.weight_note) {
      failItems.push({ field: "weight", note: existing.weight_note });
    }
    if (!existing.dimensions_pass && existing.dimensions_note) {
      failItems.push({ field: "dimensions", note: existing.dimensions_note });
    }
    if (!existing.brakes_pass && existing.brakes_note) {
      failItems.push({ field: "brakes", note: existing.brakes_note });
    }
    if (!existing.tire_pressure_pass && existing.tire_pressure_note) {
      failItems.push({
        field: "tirePressure",
        note: existing.tire_pressure_note,
      });
    }
    if (!existing.serial_number_pass && existing.serial_number_note) {
      failItems.push({
        field: "serialNumber",
        note: existing.serial_number_note,
      });
    }

    const insertAdjust = db.prepare(`
      INSERT INTO adjustment_history (bike_id, athlete_id, field, old_value, new_value, adjusted_by, note)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    failItems.forEach((item) => {
      insertAdjust.run(
        existing.bike_id,
        existing.athlete_id,
        item.field,
        item.note,
        "已整改",
        adjustedBy,
        notes,
      );
    });
  }

  const row = db
    .prepare(`SELECT * FROM inspections WHERE id = ?`)
    .get(req.params.id);
  res.json(mapInspection(row));
});

export default router;
