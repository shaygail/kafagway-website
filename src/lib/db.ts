import { readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { connectionConfig, readPooledUrl } from "@/lib/postgres";

const databaseUrl = readPooledUrl();

export function hasSharedDatabase(): boolean {
  return databaseUrl !== "";
}

export type Sql = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

let pool: pg.Pool | undefined;
let ready: Promise<void> | undefined;

const globalForDb = globalThis as typeof globalThis & { __kafagwaySite?: Promise<PGlite> };

function getPool(): pg.Pool {
  pool ??= new pg.Pool(connectionConfig(databaseUrl));
  return pool;
}

async function schemaSql(): Promise<string> {
  return readFile(path.join(process.cwd(), "src/lib/website.sql"), "utf8");
}

async function applySchema(exec: (sql: string) => Promise<void>): Promise<void> {
  const file = await schemaSql();
  const statements = file
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  for (const statement of statements) {
    await exec(statement);
  }
}

function ensureReady(): Promise<void> {
  ready ??= (async () => {
    if (databaseUrl !== "") {
      await applySchema(async (statement) => {
        await getPool().query(statement);
      });
      return;
    }
    const db = await getLocal();
    await applySchema(async (statement) => {
      await db.exec(statement);
    });
  })().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

function getLocal(): Promise<PGlite> {
  globalForDb.__kafagwaySite ??= Promise.resolve(new PGlite()).catch((error: unknown) => {
    globalForDb.__kafagwaySite = undefined;
    throw error;
  });
  return globalForDb.__kafagwaySite;
}

export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  await ensureReady();
  if (databaseUrl !== "") {
    const result = await getPool().query(text, params);
    return result.rows as T[];
  }
  const db = await getLocal();
  const result = await db.query<T>(text, params);
  return result.rows;
}

export async function transaction<T>(fn: (query: Sql) => Promise<T>): Promise<T> {
  await ensureReady();
  if (databaseUrl !== "") {
    const client = await getPool().connect();
    try {
      await client.query("begin");
      const query: Sql = async (text, params = []) => (await client.query(text, params)).rows as never[];
      const value = await fn(query);
      await client.query("commit");
      return value;
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
  const db = await getLocal();
  await db.exec("begin");
  try {
    const query: Sql = async (text, params = []) => (await db.query(text, params)).rows as never[];
    const value = await fn(query);
    await db.exec("commit");
    return value;
  } catch (error) {
    await db.exec("rollback");
    throw error;
  }
}
