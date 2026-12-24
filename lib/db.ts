import mysql, { type Pool, type RowDataPacket, type ResultSetHeader } from "mysql2/promise";
import fs from "node:fs";
import path from "node:path";

export const DATA_DIR = path.join(process.cwd(), "data");
export const LOGS_DIR = path.join(DATA_DIR, "logs");
export const CACHE_DIR = path.join(DATA_DIR, "cache");
export const BACKUPS_DIR = path.join(DATA_DIR, "backups");

let pool: Pool | null = null;
let poolDisabledUntil = 0;

export function ensureDataDirs() {
  for (const dir of [DATA_DIR, LOGS_DIR, CACHE_DIR, BACKUPS_DIR, path.join(BACKUPS_DIR, "media")]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

export function isDbConfigured(): boolean {
  return Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER);
}

export async function getDbPool(): Promise<Pool | null> {
  if (!isDbConfigured()) return null;
  if (Date.now() < poolDisabledUntil) return null;

  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASS || "",
      database: process.env.DB_NAME,
      charset: "utf8mb4",
      connectTimeout: 4000,
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
    });
  }

  try {
    await pool.query("SELECT 1");
    return pool;
  } catch (err) {
    console.error("[TourlyTransfer DB] Connection warning:", err instanceof Error ? err.message : err);
    poolDisabledUntil = Date.now() + 30_000;
    return null;
  }
}

export async function dbQuery<T extends RowDataPacket[]>(
  sql: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  params: any[] = []
): Promise<T | null> {
  const db = await getDbPool();
  if (!db) return null;
  try {
    const [rows] = await db.query<T>(sql, params);
    return rows;
  } catch (err) {
    console.error("[TourlyTransfer DB] Query error:", err instanceof Error ? err.message : err);
    return null;
  }
}

export async function dbExecute(
  sql: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  params: any[] = []
): Promise<ResultSetHeader | null> {
  const db = await getDbPool();
  if (!db) return null;
  try {
    const [res] = await db.execute<ResultSetHeader>(sql, params);
    return res;
  } catch (err) {
    console.error("[TourlyTransfer DB] Execute error:", err instanceof Error ? err.message : err);
    return null;
  }
}

export function readJsonCache<T>(filename: string, fallback: T): T {
  ensureDataDirs();
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return fallback;
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJsonCache<T>(filename: string, data: T): boolean {
  ensureDataDirs();
  const filePath = path.join(DATA_DIR, filename);
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmpPath, filePath);
    return true;
  } catch {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore cleanup error
    }
    return false;
  }
}
