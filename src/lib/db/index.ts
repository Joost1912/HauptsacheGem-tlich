import "server-only";
import fs from "node:fs";
import path from "node:path";
import { env } from "@/lib/env";
import { DEFAULT_CATEGORIES, SCHEMA_SQL } from "./schema";

export type Row = Record<string, unknown>;
export type Query = <T = Row>(text: string, params?: unknown[]) => Promise<T[]>;

type Driver = { query: Query; transaction: <T>(fn: (q: Query) => Promise<T>) => Promise<T> };

/** Mit DATABASE_URL: PostgreSQL (z. B. Supabase). Ohne: eingebettete Datenbank in ./data. */
async function createDriver(): Promise<Driver> {
  if (env.databaseUrl) {
    const { default: postgres } = await import("postgres");
    // prepare:false ist nötig für den Supabase-Transaction-Pooler
    const sql = postgres(env.databaseUrl, { prepare: false, max: 5, onnotice: () => {} });
    await sql.begin(async (tx) => {
      // verhindert, dass parallel startende Instanzen das Schema gleichzeitig anlegen
      await tx.unsafe("SELECT pg_advisory_xact_lock(727274)");
      await tx.unsafe(SCHEMA_SQL);
    });
    return {
      query: async <T>(text: string, params: unknown[] = []) =>
        (await sql.unsafe(text, params as never[])) as unknown as T[],
      transaction: async <T>(fn: (q: Query) => Promise<T>) =>
        (await sql.begin((tx) =>
          fn(async <R>(text: string, params: unknown[] = []) =>
            (await tx.unsafe(text, params as never[])) as unknown as R[],
          ),
        )) as T,
    };
  }

  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL fehlt. Auf Vercel wird eine PostgreSQL-Datenbank benötigt.");
  }
  const { PGlite } = await import("@electric-sql/pglite");
  let location = "memory://";
  if (process.env.DATA_DIR !== "memory") {
    location = path.join(env.dataDir, "db");
    fs.mkdirSync(env.dataDir, { recursive: true });
  }
  const db = new PGlite(location);
  await db.exec(SCHEMA_SQL);
  return {
    query: async <T>(text: string, params: unknown[] = []) =>
      (await db.query<T>(text, params as never[])).rows,
    transaction: async <T>(fn: (q: Query) => Promise<T>) =>
      (await db.transaction((tx) =>
        fn(async <R>(text: string, params: unknown[] = []) =>
          (await tx.query<R>(text, params as never[])).rows,
        ),
      )) as T,
  };
}

async function init(): Promise<Driver> {
  const driver = await createDriver();
  const [{ count }] = await driver.query<{ count: string }>("SELECT count(*) AS count FROM categories");
  if (Number(count) === 0) {
    for (const [i, [slug, name, description]] of DEFAULT_CATEGORIES.entries()) {
      await driver.query(
        "INSERT INTO categories (slug, name, description, position) VALUES ($1,$2,$3,$4) ON CONFLICT (slug) DO NOTHING",
        [slug, name, description, i],
      );
    }
  }
  return driver;
}

const globalForDb = globalThis as unknown as { __db?: Promise<Driver> };

function getDriver() {
  globalForDb.__db ??= init().catch((error) => {
    globalForDb.__db = undefined;
    throw error;
  });
  return globalForDb.__db;
}

export const query: Query = async <T>(text: string, params?: unknown[]) =>
  (await getDriver()).query<T>(text, params);

export async function queryOne<T = Row>(text: string, params?: unknown[]): Promise<T | null> {
  return (await query<T>(text, params))[0] ?? null;
}

export async function transaction<T>(fn: (q: Query) => Promise<T>): Promise<T> {
  return (await getDriver()).transaction(fn);
}
