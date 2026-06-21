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
      serial_number_observed TEXT,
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

  const columns = db.prepare("PRAGMA table_info(inspections)").all() as Array<{
    name: string;
  }>;
  const columnNames = columns.map((c) => c.name);
  if (!columnNames.includes("serial_number_observed")) {
    db.exec("ALTER TABLE inspections ADD COLUMN serial_number_observed TEXT");
  }

  const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as {
    count: number;
  };
  if (userCount.count === 0) {
    console.warn(
      "[db] ⚠️  users 表为空，请先运行 `npm run db:seed` 初始化示例数据",
    );
  }
}

initDb();

export default db;
