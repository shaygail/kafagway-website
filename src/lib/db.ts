import pg from "pg";
import { connectionConfig, readPooledUrl } from "@/lib/postgres";

const databaseUrl = readPooledUrl();

/** Kept in the bundle so the hosted function does not need to read a file off disk. */
const SCHEMA = `
create table if not exists website_content (
  id integer primary key,
  document jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists website_media (
  key text primary key,
  content_type text not null,
  bytes bytea not null,
  updated_at timestamptz not null default now()
);

create table if not exists website_sessions (
  token_hash text primary key,
  expires_at timestamptz not null
);

create table if not exists website_login_attempts (
  id bigserial primary key,
  ip text,
  at timestamptz not null default now()
);

create index if not exists website_login_attempts_at_idx on website_login_attempts (at);
`;

export function hasSharedDatabase(): boolean {
  return databaseUrl !== "";
}

/** Hosted builds have no durable disk. A temporary database there would crash the function. */
export function hostedWithoutDatabase(): boolean {
  return databaseUrl === "" && Boolean(process.env.VERCEL);
}

export type Sql = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

type LocalDatabase = {
  exec(query: string): Promise<unknown>;
  query<T>(query: string, params?: unknown[]): Promise<{ rows: T[] }>;
};

let pool: pg.Pool | undefined;
let ready: Promise<void> | undefined;

const globalForDb = globalThis as typeof globalThis & { __kafagwaySite?: Promise<LocalDatabase> };

function getPool(): pg.Pool {
  pool ??= new pg.Pool(connectionConfig(databaseUrl));
  return pool;
}

async function applySchema(exec: (statement: string) => Promise<void>): Promise<void> {
  const statements = SCHEMA.split(";")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  for (const statement of statements) {
    await exec(statement);
  }
}

function ensureReady(): Promise<void> {
  ready ??= (async () => {
    if (hostedWithoutDatabase()) {
      throw new Error("The clinic database is not connected.");
    }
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

async function getLocal(): Promise<LocalDatabase> {
  if (hostedWithoutDatabase()) {
    throw new Error("The clinic database is not connected.");
  }
  globalForDb.__kafagwaySite ??= (async () => {
    const { PGlite } = await import("@electric-sql/pglite");
    return new PGlite();
  })().catch((error: unknown) => {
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
