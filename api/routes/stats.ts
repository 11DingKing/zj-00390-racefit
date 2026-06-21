import { Router, Request, Response } from "express";
import db from "../db";
import type {
  StatsPassRate,
  RectifyCountItem,
  AdjustmentHistory,
  AthleteBikeChangeCount,
} from "../../shared/types";

const router = Router();

router.get("/pass-rate", (req: Request, res: Response) => {
  const result = db
    .prepare(
      `SELECT 
        COUNT(*) as totalInspected,
        SUM(CASE WHEN status = 'passed' THEN 1 ELSE 0 END) as passedCount,
        SUM(CASE WHEN status = 'rectify' THEN 1 ELSE 0 END) as rectifyCount,
        AVG(rectify_count) as avgRectifyTimes
       FROM inspections`,
    )
    .get() as any;

  const totalInspected = result.totalInspected || 0;
  const passedCount = result.passedCount || 0;
  const rectifyCount = result.rectifyCount || 0;
  const passRate =
    totalInspected > 0 ? (passedCount / totalInspected) * 100 : 0;

  const stats: StatsPassRate = {
    passRate: Math.round(passRate * 10) / 10,
    totalInspected,
    passedCount,
    rectifyCount,
    averageRectifyTimes: Math.round((result.avgRectifyTimes || 0) * 10) / 10,
  };

  res.json(stats);
});

router.get("/rectify-count", (req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT 
        i.athlete_id, a.name as athlete_name,
        i.bike_id, b.frame_number,
        i.rectify_count
       FROM inspections i
       JOIN athletes a ON i.athlete_id = a.id
       JOIN bikes b ON i.bike_id = b.id
       WHERE i.rectify_count > 0
       ORDER BY i.rectify_count DESC
       LIMIT 10`,
    )
    .all();

  const result: RectifyCountItem[] = rows.map((row: any) => ({
    athleteId: row.athlete_id,
    athleteName: row.athlete_name,
    bikeId: row.bike_id,
    frameNumber: row.frame_number,
    rectifyCount: row.rectify_count,
  }));

  res.json(result);
});

router.get("/adjust-history/:athleteId", (req: Request, res: Response) => {
  const { athleteId } = req.params;

  const rows = db
    .prepare(
      `SELECT ah.*, a.name as athlete_name, b.frame_number
       FROM adjustment_history ah
       JOIN athletes a ON ah.athlete_id = a.id
       JOIN bikes b ON ah.bike_id = b.id
       WHERE ah.athlete_id = ?
       ORDER BY ah.adjusted_at DESC`,
    )
    .all(athleteId);

  const result: AdjustmentHistory[] = rows.map((row: any) => ({
    id: row.id,
    bikeId: row.bike_id,
    athleteId: row.athlete_id,
    field: row.field,
    oldValue: row.old_value,
    newValue: row.new_value,
    adjustedBy: row.adjusted_by,
    adjustedAt: row.adjusted_at,
    note: row.note || undefined,
  }));

  res.json(result);
});

router.get("/adjust-history", (req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT ah.*, a.name as athlete_name, b.frame_number
       FROM adjustment_history ah
       JOIN athletes a ON ah.athlete_id = a.id
       JOIN bikes b ON ah.bike_id = b.id
       ORDER BY ah.adjusted_at DESC
       LIMIT 50`,
    )
    .all();

  const result: AdjustmentHistory[] = rows.map((row: any) => ({
    id: row.id,
    bikeId: row.bike_id,
    athleteId: row.athlete_id,
    field: row.field,
    oldValue: row.old_value,
    newValue: row.new_value,
    adjustedBy: row.adjusted_by,
    adjustedAt: row.adjusted_at,
    note: row.note || undefined,
    athlete: {
      id: row.athlete_id,
      name: row.athlete_name,
      height: 0,
      armSpan: 0,
      discipline: "track",
      powerRangeMin: 0,
      powerRangeMax: 0,
      ridingPosition: "",
      createdAt: "",
      createdBy: 0,
    },
    bike: {
      id: row.bike_id,
      frameNumber: row.frame_number,
      type: "track",
      weight: 0,
      geometry: {
        stack: 0,
        reach: 0,
        headTubeAngle: 0,
        seatTubeAngle: 0,
        wheelBase: 0,
      },
      wheelset: "",
      handlebarPosition: 0,
      seatHeight: 0,
      athleteId: null,
      createdAt: "",
      createdBy: 0,
    },
  }));

  res.json(result);
});

router.get("/bike-change-count", (req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT 
        a.id as athlete_id,
        a.name as athlete_name,
        a.discipline,
        COUNT(er.id) as change_count
       FROM athletes a
       LEFT JOIN equipment_requests er ON a.id = er.athlete_id AND er.status = 'approved'
       GROUP BY a.id, a.name, a.discipline
       ORDER BY change_count DESC, a.name ASC`,
    )
    .all();

  const result: AthleteBikeChangeCount[] = rows.map((row: any) => ({
    athleteId: row.athlete_id,
    athleteName: row.athlete_name,
    changeCount: row.change_count || 0,
    discipline: row.discipline,
  }));

  res.json(result);
});

export default router;
