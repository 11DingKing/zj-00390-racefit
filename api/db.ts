import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const dbDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = path.join(dbDir, "racefit.db");
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

function initDb() {
  const initSql = `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('coach', 'technician')),
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS athletes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      height REAL NOT NULL,
      arm_span REAL NOT NULL,
      discipline TEXT NOT NULL CHECK (discipline IN ('track', 'road')),
      power_range_min INTEGER NOT NULL,
      power_range_max INTEGER NOT NULL,
      riding_position TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER NOT NULL,
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS bikes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      frame_number TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('track', 'road')),
      weight REAL NOT NULL,
      geometry_stack REAL NOT NULL,
      geometry_reach REAL NOT NULL,
      head_tube_angle REAL NOT NULL,
      seat_tube_angle REAL NOT NULL,
      wheel_base REAL NOT NULL,
      wheelset TEXT NOT NULL,
      handlebar_position REAL NOT NULL,
      seat_height REAL NOT NULL,
      athlete_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER NOT NULL,
      FOREIGN KEY (athlete_id) REFERENCES athletes(id),
      FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS inspections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bike_id INTEGER NOT NULL,
      athlete_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'passed', 'rectify')),
      weight_pass INTEGER DEFAULT 0,
      weight_value REAL,
      weight_note TEXT,
      dimensions_pass INTEGER DEFAULT 0,
      dimensions_note TEXT,
      brakes_pass INTEGER DEFAULT 0,
      brakes_note TEXT,
      tire_pressure_pass INTEGER DEFAULT 0,
      tire_pressure_front REAL,
      tire_pressure_rear REAL,
      tire_pressure_note TEXT,
      serial_number_pass INTEGER DEFAULT 0,
      serial_number_note TEXT,
      rectify_count INTEGER DEFAULT 0,
      inspected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      passed_at DATETIME,
      FOREIGN KEY (bike_id) REFERENCES bikes(id),
      FOREIGN KEY (athlete_id) REFERENCES athletes(id)
    );

    CREATE TABLE IF NOT EXISTS adjustment_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bike_id INTEGER NOT NULL,
      athlete_id INTEGER NOT NULL,
      field TEXT NOT NULL,
      old_value TEXT NOT NULL,
      new_value TEXT NOT NULL,
      adjusted_by TEXT NOT NULL,
      adjusted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      note TEXT,
      FOREIGN KEY (bike_id) REFERENCES bikes(id),
      FOREIGN KEY (athlete_id) REFERENCES athletes(id)
    );

    CREATE TABLE IF NOT EXISTS equipment_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      athlete_id INTEGER NOT NULL,
      old_bike_id INTEGER,
      new_bike_id INTEGER NOT NULL,
      request_type TEXT NOT NULL CHECK (request_type IN ('borrow', 'replace')),
      reason_type TEXT NOT NULL CHECK (reason_type IN ('project_change', 'injury', 'inspection_fail', 'other')),
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      created_by INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      reviewed_by INTEGER,
      reviewed_at DATETIME,
      reject_reason TEXT,
      FOREIGN KEY (athlete_id) REFERENCES athletes(id),
      FOREIGN KEY (old_bike_id) REFERENCES bikes(id),
      FOREIGN KEY (new_bike_id) REFERENCES bikes(id),
      FOREIGN KEY (created_by) REFERENCES users(id),
      FOREIGN KEY (reviewed_by) REFERENCES users(id)
    );
  `;

  db.exec(initSql);

  const columns = db.prepare("PRAGMA table_info(inspections)").all() as any[];
  const columnNames = columns.map((c) => c.name);
  if (!columnNames.includes("serial_number_observed")) {
    db.exec("ALTER TABLE inspections ADD COLUMN serial_number_observed TEXT");
  }

  const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as {
    count: number;
  };
  if (userCount.count === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (username, password_hash, role, name) VALUES (?, ?, ?, ?)
    `);
    insertUser.run("coach01", "coach123", "coach", "王教练");
    insertUser.run("tech01", "tech123", "technician", "李技师");

    const insertAthlete = db.prepare(`
      INSERT INTO athletes (name, height, arm_span, discipline, power_range_min, power_range_max, riding_position, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const athletes = [
      ["张速", 182.5, 184.0, "track", 350, 1450, "低趴竞速姿势", 1],
      ["李驰", 178.0, 180.5, "track", 320, 1380, "标准竞赛姿势", 1],
      ["王冲", 185.0, 188.0, "road", 380, 1520, "大组赛姿势", 1],
      ["刘跃", 175.5, 177.0, "road", 300, 1320, "爬坡姿势", 1],
      ["陈飞", 180.0, 181.5, "track", 340, 1420, "计时赛姿势", 1],
    ];
    athletes.forEach((a) => insertAthlete.run(...a));

    const insertBike = db.prepare(`
      INSERT INTO bikes (frame_number, type, weight, geometry_stack, geometry_reach, head_tube_angle, seat_tube_angle, wheel_base, wheelset, handlebar_position, seat_height, athlete_id, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const bikes = [
      [
        "TRK-2024-001",
        "track",
        6.798,
        535,
        395,
        72.5,
        74.0,
        985,
        "ZIPP 808 NSW",
        75,
        735,
        1,
        2,
      ],
      [
        "TRK-2024-002",
        "track",
        6.802,
        525,
        390,
        73.0,
        73.5,
        980,
        "ZIPP 808 NSW",
        73,
        725,
        2,
        2,
      ],
      [
        "TRK-2024-003",
        "track",
        6.795,
        545,
        400,
        72.0,
        74.5,
        990,
        "ZIPP 808 NSW",
        77,
        745,
        5,
        2,
      ],
      [
        "ROA-2024-001",
        "road",
        7.2,
        540,
        398,
        71.5,
        73.0,
        995,
        "DT SWISS ARC 1100",
        76,
        740,
        3,
        2,
      ],
      [
        "ROA-2024-002",
        "road",
        7.185,
        520,
        385,
        72.0,
        72.5,
        975,
        "DT SWISS ARC 1100",
        72,
        715,
        4,
        2,
      ],
      [
        "TRK-2024-004",
        "track",
        6.81,
        530,
        392,
        72.5,
        73.8,
        982,
        "ZIPP 808 NSW",
        74,
        730,
        null,
        2,
      ],
    ];
    bikes.forEach((b) => insertBike.run(...b));

    const insertInspection = db.prepare(`
      INSERT INTO inspections (bike_id, athlete_id, status, weight_pass, weight_value, weight_note, dimensions_pass, dimensions_note, brakes_pass, brakes_note, tire_pressure_pass, tire_pressure_front, tire_pressure_rear, tire_pressure_note, serial_number_pass, serial_number_note, rectify_count, inspected_at, passed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const now = new Date().toISOString();
    const inspections = [
      [
        1,
        1,
        "passed",
        1,
        6.798,
        "重量合规",
        1,
        "",
        1,
        "",
        1,
        9.5,
        9.5,
        "",
        1,
        "",
        0,
        now,
        now,
      ],
      [
        2,
        2,
        "rectify",
        0,
        6.85,
        "超重48g",
        1,
        "",
        1,
        "",
        0,
        8.8,
        8.8,
        "胎压不足",
        1,
        "",
        1,
        now,
        null,
      ],
      [
        4,
        3,
        "pending",
        0,
        null,
        null,
        0,
        null,
        0,
        null,
        0,
        null,
        null,
        null,
        0,
        null,
        0,
        now,
        null,
      ],
      [
        5,
        4,
        "passed",
        1,
        7.185,
        "重量合规",
        1,
        "",
        1,
        "",
        1,
        10.0,
        10.0,
        "",
        1,
        "",
        0,
        now,
        now,
      ],
      [
        3,
        5,
        "rectify",
        1,
        6.795,
        "",
        0,
        "座管高度偏差2mm",
        0,
        "后刹制动力不足",
        1,
        9.5,
        9.5,
        "",
        1,
        "",
        2,
        now,
        null,
      ],
    ];
    inspections.forEach((i) => insertInspection.run(...i));

    const insertAdjustment = db.prepare(`
      INSERT INTO adjustment_history (bike_id, athlete_id, field, old_value, new_value, adjusted_by, adjusted_at, note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const adjustments = [
      [
        1,
        1,
        "seatHeight",
        "730",
        "735",
        "李技师",
        now,
        "根据最新fitting数据调整",
      ],
      [1, 1, "handlebarPosition", "74", "75", "李技师", now, "适配新把立"],
      [
        2,
        2,
        "weight",
        "6.850",
        "6.802",
        "李技师",
        now,
        "更换轻量化坐垫减重48g",
      ],
      [3, 5, "seatHeight", "740", "745", "李技师", now, "第一次整改"],
      [3, 5, "brakes", "原厂", "更换刹车块", "李技师", now, "第二次整改"],
    ];
    adjustments.forEach((a) => insertAdjustment.run(...a));

    const insertRequest = db.prepare(`
      INSERT INTO equipment_requests (athlete_id, old_bike_id, new_bike_id, request_type, reason_type, reason, status, created_by, created_at, reviewed_by, reviewed_at, reject_reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const requests = [
      [
        2,
        2,
        6,
        "replace",
        "inspection_fail",
        "车辆检录超重48g，多次整改仍不达标，申请更换备用车",
        "pending",
        1,
        now,
        null,
        null,
        null,
      ],
      [
        5,
        3,
        1,
        "borrow",
        "injury",
        "运动员腰部受伤，需要调整骑姿，借调更舒适的车辆",
        "approved",
        1,
        now,
        2,
        now,
        null,
      ],
      [
        3,
        4,
        5,
        "replace",
        "project_change",
        "运动员临时从公路项目转场地项目",
        "rejected",
        1,
        now,
        2,
        now,
        "车辆类型不匹配，公路车无法直接转为场地车使用",
      ],
    ];
    requests.forEach((r) => insertRequest.run(...r));
  }
}

initDb();

export default db;
