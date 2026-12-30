import { mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate as migrateServer } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzleEmbedded } from "drizzle-orm/pglite";
import { migrate as migrateEmbedded } from "drizzle-orm/pglite/migrator";
import { Pool } from "pg";

/**
 * Два режима работы с одной и той же PostgreSQL-схемой:
 *  - задан DATABASE_URL — внешний сервер PostgreSQL;
 *  - не задан — встроенный PostgreSQL (PGlite), данные лежат в папке на диске.
 */
type Database = NodePgDatabase;
type Connection = {
  db: Database;
  prepare: () => Promise<void>;
  close: () => Promise<void>;
  ready?: Promise<void>;
};

// Один экземпляр на процесс: PGlite нельзя открывать дважды на одной папке.
const globalForDb = globalThis as typeof globalThis & { __severDb?: Connection };

export const isEmbeddedDatabase = () => !process.env.DATABASE_URL;

function connect(): Connection {
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  const url = process.env.DATABASE_URL;

  if (url) {
    const pool = new Pool({ connectionString: url });
    const db = drizzle(pool);
    return {
      db,
      close: () => pool.end(),
      prepare: async () => {
        const result = await db.execute(sql`select to_regclass('public.members') as name`);
        if (!result.rows[0]?.name) await migrateServer(db, { migrationsFolder });
      },
    };
  }

  const dataDir = process.env.SEVER_DATA_DIR || path.join(process.cwd(), "data", "db");
  mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  const embedded = drizzleEmbedded(client);
  return {
    db: embedded as unknown as Database,
    close: () => client.close(),
    prepare: () => migrateEmbedded(embedded, { migrationsFolder }),
  };
}

function connection() {
  return (globalForDb.__severDb ??= connect());
}

/** Создаёт таблицы при первом запуске. */
export function ensureSchema() {
  const current = connection();
  current.ready ??= current.prepare().catch(error => {
    current.ready = undefined;
    throw error;
  });
  return current.ready;
}

// Подключение открывается при первом запросе, а не во время сборки.
export const db = new Proxy({} as Database, {
  get(_target, property) {
    const real = connection().db;
    const value = Reflect.get(real, property);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
