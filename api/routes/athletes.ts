import { Router, Request, Response } from "express";
import db from "../db";
import type { Athlete } from "../../shared/types";

const router = Router();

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

router.get("/", (_req: Request, res: Response) => {
  const rows = db
    .prepare(`SELECT * FROM athletes ORDER BY created_at DESC`)
    .all();
  const athletes = rows.map(mapAthlete);
  res.json(athletes);
});

router.get("/:id", (req: Request, res: Response) => {
  const row = db
    .prepare(`SELECT * FROM athletes WHERE id = ?`)
    .get(req.params.id);
  if (!row) {
    return res.status(404).json({ error: "运动员不存在" });
  }
  res.json(mapAthlete(row));
});

router.post("/", (req: Request, res: Response) => {
  const {
    name,
    height,
    armSpan,
    discipline,
    powerRangeMin,
    powerRangeMax,
    ridingPosition,
    createdBy,
  } = req.body;

  const result = db
    .prepare(
      `INSERT INTO athletes (name, height, arm_span, discipline, power_range_min, power_range_max, riding_position, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      name,
      height,
      armSpan,
      discipline,
      powerRangeMin,
      powerRangeMax,
      ridingPosition,
      createdBy,
    );

  const row = db
    .prepare(`SELECT * FROM athletes WHERE id = ?`)
    .get(result.lastInsertRowid);
  res.status(201).json(mapAthlete(row));
});

router.put("/:id", (req: Request, res: Response) => {
  const {
    name,
    height,
    armSpan,
    discipline,
    powerRangeMin,
    powerRangeMax,
    ridingPosition,
  } = req.body;

  const existing = db
    .prepare(`SELECT id FROM athletes WHERE id = ?`)
    .get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: "运动员不存在" });
  }

  db.prepare(
    `UPDATE athletes 
     SET name = ?, height = ?, arm_span = ?, discipline = ?, 
         power_range_min = ?, power_range_max = ?, riding_position = ?
     WHERE id = ?`,
  ).run(
    name,
    height,
    armSpan,
    discipline,
    powerRangeMin,
    powerRangeMax,
    ridingPosition,
    req.params.id,
  );

  const row = db
    .prepare(`SELECT * FROM athletes WHERE id = ?`)
    .get(req.params.id);
  res.json(mapAthlete(row));
});

router.delete("/:id", (req: Request, res: Response) => {
  const existing = db
    .prepare(`SELECT id FROM athletes WHERE id = ?`)
    .get(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: "运动员不存在" });
  }

  db.prepare(`DELETE FROM athletes WHERE id = ?`).run(req.params.id);
  res.json({ success: true });
});

export default router;
