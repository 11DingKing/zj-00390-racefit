import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const dbDir = path.join(projectRoot, "data");
const dbPath = path.join(dbDir, "racefit.db");

const errors: string[] = [];
const warnings: string[] = [];

function addError(msg: string) {
  errors.push(`❌ ${msg}`);
}

function addWarning(msg: string) {
  warnings.push(`⚠️  ${msg}`);
}

function assertNonNull(value: any, context: string, field: string) {
  if (value === null || value === undefined || value === "") {
    addError(`${context} 缺失字段: ${field}`);
  }
}

function assertRange(value: number, context: string, field: string, min: number, max: number) {
  if (value < min || value > max) {
    addError(`${context} 字段 ${field}=${value} 超出合理范围 [${min}, ${max}]`);
  }
}

function assertEnum<T extends string>(value: T, context: string, field: string, allowed: T[]) {
  if (!allowed.includes(value)) {
    addError(`${context} 字段 ${field}="${value}" 不在允许值 [${allowed.join(", ")}] 中`);
  }
}

if (!fs.existsSync(dbPath)) {
  console.log("[validate:data] ⚠️  数据库不存在，跳过数据校验。请先运行 npm run db:seed");
  process.exit(0);
}

const db = new Database(dbPath, { readonly: true });

try {
  console.log("[validate:data] 开始校验数据库示例数据...\n");

  const tables = ["users", "athletes", "bikes", "inspections", "adjustment_history", "equipment_requests"];
  for (const t of tables) {
    const row = db.prepare(`SELECT COUNT(*) as c FROM ${t}`).get() as { c: number };
    if (row.c === 0) {
      addWarning(`表 ${t} 为空，可能需要补充示例数据`);
    } else {
      console.log(`  ✓ 表 ${t}: ${row.c} 条记录`);
    }
  }
  console.log("");

  const users = db.prepare("SELECT * FROM users").all() as any[];
  users.forEach((u) => {
    const ctx = `用户 id=${u.id}`;
    assertNonNull(u.username, ctx, "username");
    assertNonNull(u.name, ctx, "name");
    assertNonNull(u.role, ctx, "role");
    assertEnum(u.role, ctx, "role", ["coach", "technician"]);
  });

  const athletes = db.prepare("SELECT * FROM athletes").all() as any[];
  athletes.forEach((a) => {
    const ctx = `运动员 id=${a.id}`;
    assertNonNull(a.name, ctx, "name");
    assertNonNull(a.height, ctx, "height");
    assertNonNull(a.arm_span, ctx, "arm_span");
    assertNonNull(a.discipline, ctx, "discipline");
    assertNonNull(a.power_range_min, ctx, "power_range_min");
    assertNonNull(a.power_range_max, ctx, "power_range_max");
    assertNonNull(a.riding_position, ctx, "riding_position");
    assertEnum(a.discipline, ctx, "discipline", ["track", "road"]);
    assertRange(a.height, ctx, "height", 100, 250);
    assertRange(a.arm_span, ctx, "arm_span", 100, 250);
    if (a.power_range_min > a.power_range_max) {
      addError(`${ctx} power_range_min(${a.power_range_min}) > power_range_max(${a.power_range_max})`);
    }
  });

  const bikes = db.prepare("SELECT * FROM bikes").all() as any[];
  bikes.forEach((b) => {
    const ctx = `器材 id=${b.id} frame=${b.frame_number}`;
    assertNonNull(b.frame_number, ctx, "frame_number");
    assertNonNull(b.type, ctx, "type");
    assertNonNull(b.weight, ctx, "weight");
    assertNonNull(b.geometry_stack, ctx, "geometry_stack");
    assertNonNull(b.geometry_reach, ctx, "geometry_reach");
    assertNonNull(b.head_tube_angle, ctx, "head_tube_angle");
    assertNonNull(b.seat_tube_angle, ctx, "seat_tube_angle");
    assertNonNull(b.wheel_base, ctx, "wheel_base");
    assertNonNull(b.wheelset, ctx, "wheelset");
    assertNonNull(b.handlebar_position, ctx, "handlebar_position");
    assertNonNull(b.seat_height, ctx, "seat_height");
    assertEnum(b.type, ctx, "type", ["track", "road"]);
    assertRange(b.weight, ctx, "weight", 3, 20);
    assertRange(b.geometry_stack, ctx, "geometry_stack", 400, 700);
    assertRange(b.geometry_reach, ctx, "geometry_reach", 300, 500);
    assertRange(b.head_tube_angle, ctx, "head_tube_angle", 60, 90);
    assertRange(b.seat_tube_angle, ctx, "seat_tube_angle", 60, 90);
    assertRange(b.wheel_base, ctx, "wheel_base", 800, 1200);
  });

  const inspections = db.prepare("SELECT * FROM inspections").all() as any[];
  inspections.forEach((i) => {
    const ctx = `检录 id=${i.id} bike=${i.bike_id} athlete=${i.athlete_id}`;
    assertNonNull(i.bike_id, ctx, "bike_id");
    assertNonNull(i.athlete_id, ctx, "athlete_id");
    assertNonNull(i.status, ctx, "status");
    assertEnum(i.status, ctx, "status", ["pending", "passed", "rectify"]);

    if (i.status === "passed") {
      if (i.weight_pass !== 1) addError(`${ctx} 状态=passed 但 weight_pass!=1`);
      if (i.dimensions_pass !== 1) addError(`${ctx} 状态=passed 但 dimensions_pass!=1`);
      if (i.brakes_pass !== 1) addError(`${ctx} 状态=passed 但 brakes_pass!=1`);
      if (i.tire_pressure_pass !== 1) addError(`${ctx} 状态=passed 但 tire_pressure_pass!=1`);
      if (i.serial_number_pass !== 1) addError(`${ctx} 状态=passed 但 serial_number_pass!=1`);
      if (!i.passed_at) addError(`${ctx} 状态=passed 但 passed_at 为空`);
    }
  });

  const requests = db.prepare("SELECT * FROM equipment_requests").all() as any[];
  requests.forEach((r) => {
    const ctx = `器材申请 id=${r.id}`;
    assertNonNull(r.athlete_id, ctx, "athlete_id");
    assertNonNull(r.new_bike_id, ctx, "new_bike_id");
    assertNonNull(r.request_type, ctx, "request_type");
    assertNonNull(r.reason_type, ctx, "reason_type");
    assertNonNull(r.reason, ctx, "reason");
    assertNonNull(r.status, ctx, "status");
    assertEnum(r.request_type, ctx, "request_type", ["borrow", "replace"]);
    assertEnum(r.reason_type, ctx, "reason_type", ["project_change", "injury", "inspection_fail", "other"]);
    assertEnum(r.status, ctx, "status", ["pending", "approved", "rejected"]);

    if (r.status === "approved" || r.status === "rejected") {
      if (!r.reviewed_by) addWarning(`${ctx} 已审批但 reviewed_by 为空`);
      if (!r.reviewed_at) addWarning(`${ctx} 已审批但 reviewed_at 为空`);
    }
    if (r.status === "rejected" && !r.reject_reason) {
      addWarning(`${ctx} 已驳回但 reject_reason 为空`);
    }
  });

  console.log("");
  warnings.forEach((w) => console.log(w));
  errors.forEach((e) => console.log(e));

  console.log("");
  if (errors.length > 0) {
    console.log(`[validate:data] ❌ 数据校验失败，发现 ${errors.length} 个错误，${warnings.length} 个警告`);
    process.exit(1);
  } else if (warnings.length > 0) {
    console.log(`[validate:data] ⚠️  数据校验通过（${warnings.length} 个警告）`);
  } else {
    console.log("[validate:data] ✅ 数据校验全部通过");
  }
} finally {
  db.close();
}
