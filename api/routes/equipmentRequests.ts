import { Router, Request, Response } from "express";
import db from "../db";
import type {
  EquipmentRequest,
  Athlete,
  Bike,
  Inspection,
  AdjustmentHistory,
  User,
} from "../../shared/types";

const router = Router();

function mapRequest(row: any): EquipmentRequest {
  return {
    id: row.id,
    athleteId: row.athlete_id,
    oldBikeId: row.old_bike_id,
    newBikeId: row.new_bike_id,
    requestType: row.request_type,
    reasonType: row.reason_type,
    reason: row.reason,
    status: row.status,
    createdBy: row.created_by,
    createdAt: row.created_at,
    reviewedBy: row.reviewed_by || undefined,
    reviewedAt: row.reviewed_at || undefined,
    rejectReason: row.reject_reason || undefined,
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

function mapAdjustment(row: any): AdjustmentHistory {
  return {
    id: row.id,
    bikeId: row.bike_id,
    athleteId: row.athlete_id,
    field: row.field,
    oldValue: row.old_value,
    newValue: row.new_value,
    adjustedBy: row.adjusted_by,
    adjustedAt: row.adjusted_at,
    note: row.note || undefined,
  };
}

function mapUser(row: any): User {
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    name: row.name,
    createdAt: row.created_at,
  };
}

function enrichRequest(request: EquipmentRequest): EquipmentRequest {
  const athleteRow = db
    .prepare(`SELECT * FROM athletes WHERE id = ?`)
    .get(request.athleteId);
  if (athleteRow) {
    request.athlete = mapAthlete(athleteRow);
  }

  if (request.oldBikeId) {
    const oldBikeRow = db
      .prepare(`SELECT * FROM bikes WHERE id = ?`)
      .get(request.oldBikeId);
    if (oldBikeRow) {
      request.oldBike = mapBike(oldBikeRow);
    }
  }

  const newBikeRow = db
    .prepare(`SELECT * FROM bikes WHERE id = ?`)
    .get(request.newBikeId);
  if (newBikeRow) {
    request.newBike = mapBike(newBikeRow);
  }

  const creatorRow = db
    .prepare(`SELECT * FROM users WHERE id = ?`)
    .get(request.createdBy);
  if (creatorRow) {
    request.creator = mapUser(creatorRow);
  }

  if (request.reviewedBy) {
    const reviewerRow = db
      .prepare(`SELECT * FROM users WHERE id = ?`)
      .get(request.reviewedBy);
    if (reviewerRow) {
      request.reviewer = mapUser(reviewerRow);
    }
  }

  if (request.oldBikeId) {
    const inspectionRow = db
      .prepare(
        `SELECT * FROM inspections WHERE bike_id = ? AND athlete_id = ? ORDER BY inspected_at DESC LIMIT 1`,
      )
      .get(request.oldBikeId, request.athleteId);
    if (inspectionRow) {
      request.inspection = mapInspection(inspectionRow);
    }
  }

  if (request.oldBikeId) {
    const adjustmentRows = db
      .prepare(
        `SELECT * FROM adjustment_history WHERE bike_id = ? AND athlete_id = ? ORDER BY adjusted_at DESC LIMIT 5`,
      )
      .all(request.oldBikeId, request.athleteId);
    request.adjustments = adjustmentRows.map((r: any) => mapAdjustment(r));
  }

  return request;
}

router.get("/", (req: Request, res: Response) => {
  const { status, athleteId } = req.query;
  let sql = `SELECT * FROM equipment_requests`;
  let params: any[] = [];
  const conditions: string[] = [];

  if (status) {
    conditions.push(`status = ?`);
    params.push(status);
  }
  if (athleteId) {
    conditions.push(`athlete_id = ?`);
    params.push(athleteId);
  }

  if (conditions.length > 0) {
    sql += ` WHERE ` + conditions.join(` AND `);
  }
  sql += ` ORDER BY created_at DESC`;

  const rows = db.prepare(sql).all(...params);

  const requests = rows.map((row: any) => {
    const request = mapRequest(row);
    return enrichRequest(request);
  });

  res.json(requests);
});

router.get("/:id", (req: Request, res: Response) => {
  const row = db
    .prepare(`SELECT * FROM equipment_requests WHERE id = ?`)
    .get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: "申请记录不存在" });
  }

  const request = mapRequest(row);
  res.json(enrichRequest(request));
});

router.post("/", (req: Request, res: Response) => {
  const {
    athleteId,
    oldBikeId,
    newBikeId,
    requestType,
    reasonType,
    reason,
    createdBy,
  } = req.body;

  if (
    !athleteId ||
    !newBikeId ||
    !requestType ||
    !reasonType ||
    !reason ||
    !createdBy
  ) {
    return res.status(400).json({ error: "缺少必要参数" });
  }

  const newBike = db
    .prepare(`SELECT * FROM bikes WHERE id = ?`)
    .get(newBikeId) as any;
  if (!newBike) {
    return res.status(404).json({ error: "目标车辆不存在" });
  }

  if (newBike.athlete_id && newBike.athlete_id !== athleteId) {
    return res.status(400).json({ error: "目标车辆已被其他运动员占用" });
  }

  const pendingRequest = db
    .prepare(
      `SELECT id FROM equipment_requests WHERE athlete_id = ? AND status = 'pending'`,
    )
    .get(athleteId);
  if (pendingRequest) {
    return res.status(400).json({ error: "该运动员已有待审批的申请" });
  }

  const result = db
    .prepare(
      `INSERT INTO equipment_requests (athlete_id, old_bike_id, new_bike_id, request_type, reason_type, reason, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      athleteId,
      oldBikeId || null,
      newBikeId,
      requestType,
      reasonType,
      reason,
      createdBy,
    );

  const row = db
    .prepare(`SELECT * FROM equipment_requests WHERE id = ?`)
    .get(result.lastInsertRowid);
  const request = mapRequest(row);
  res.status(201).json(enrichRequest(request));
});

router.put("/:id/approve", (req: Request, res: Response) => {
  const { reviewedBy } = req.body;

  const existing = db
    .prepare(`SELECT * FROM equipment_requests WHERE id = ?`)
    .get(req.params.id) as any;
  if (!existing) {
    return res.status(404).json({ error: "申请记录不存在" });
  }

  if (existing.status !== "pending") {
    return res.status(400).json({ error: "该申请已处理，无法重复审批" });
  }

  const newBike = db
    .prepare(`SELECT * FROM bikes WHERE id = ?`)
    .get(existing.new_bike_id) as any;
  if (newBike.athlete_id && newBike.athlete_id !== existing.athlete_id) {
    return res.status(400).json({ error: "目标车辆已被其他运动员占用" });
  }

  const now = new Date().toISOString();

  const updateResult = db
    .prepare(
      `UPDATE equipment_requests SET status = 'approved', reviewed_by = ?, reviewed_at = ? WHERE id = ?`,
    )
    .run(reviewedBy || null, now, req.params.id);

  if (existing.old_bike_id) {
    db.prepare(`UPDATE bikes SET athlete_id = NULL WHERE id = ?`).run(
      existing.old_bike_id,
    );
  }

  db.prepare(`UPDATE bikes SET athlete_id = ? WHERE id = ?`).run(
    existing.athlete_id,
    existing.new_bike_id,
  );

  const oldBikeFrame = existing.old_bike_id
    ? (
        db
          .prepare(`SELECT frame_number FROM bikes WHERE id = ?`)
          .get(existing.old_bike_id) as any
      )?.frame_number || "无"
    : "无";
  const newBikeFrame = newBike.frame_number;

  db.prepare(
    `INSERT INTO adjustment_history (bike_id, athlete_id, field, old_value, new_value, adjusted_by, note)
     VALUES (?, ?, 'bike', ?, ?, ?, '赛前器材替换')`,
  ).run(
    existing.new_bike_id,
    existing.athlete_id,
    oldBikeFrame,
    newBikeFrame,
    reviewedBy
      ? (
          db
            .prepare(`SELECT name FROM users WHERE id = ?`)
            .get(reviewedBy) as any
        )?.name || "系统"
      : "系统",
  );

  const row = db
    .prepare(`SELECT * FROM equipment_requests WHERE id = ?`)
    .get(req.params.id);
  const request = mapRequest(row);
  res.json(enrichRequest(request));
});

router.put("/:id/reject", (req: Request, res: Response) => {
  const { reviewedBy, rejectReason } = req.body;

  if (!rejectReason) {
    return res.status(400).json({ error: "请填写驳回原因" });
  }

  const existing = db
    .prepare(`SELECT * FROM equipment_requests WHERE id = ?`)
    .get(req.params.id) as any;
  if (!existing) {
    return res.status(404).json({ error: "申请记录不存在" });
  }

  if (existing.status !== "pending") {
    return res.status(400).json({ error: "该申请已处理，无法重复审批" });
  }

  const now = new Date().toISOString();

  db.prepare(
    `UPDATE equipment_requests SET status = 'rejected', reviewed_by = ?, reviewed_at = ?, reject_reason = ? WHERE id = ?`
  ).run(reviewedBy || null, now, rejectReason, req.params.id);

  const row = db
    .prepare(`SELECT * FROM equipment_requests WHERE id = ?`)
    .get(req.params.id);
  const request = mapRequest(row);
  res.json(enrichRequest(request));
});

export default router;
