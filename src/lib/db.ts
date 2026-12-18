import pg from "pg";
import { connectionCandidates, connectionConfig } from "@/lib/postgres";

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

create table if not exists website_media_uploads (
  id text primary key,
  key text not null,
  byte_size integer not null,
  created_at timestamptz not null default now()
);

create table if not exists website_media_chunks (
  upload_id text not null,
  idx integer not null,
  bytes bytea not null,
  primary key (upload_id, idx)
);

alter table website_content enable row level security;
alter table website_media enable row level security;
alter table website_sessions enable row level security;
alter table website_login_attempts enable row level security;
alter table website_media_uploads enable row level security;
alter table website_media_chunks enable row level security;
`;

export function hasSharedDatabase(): boolean {
  return connectionCandidates().length > 0;
}

/** Hosted builds have no durable disk. A temporary database there would crash the function. */
export function hostedWithoutDatabase(): boolean {
  return connectionCandidates().length === 0 && Boolean(process.env.VERCEL);
}

export type Sql = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

type LocalDatabase = {
  exec(query: string): Promise<unknown>;
  query<T>(query: string, params?: unknown[]): Promise<{ rows: T[] }>;
};

let pool: pg.Pool | undefined;
let ready: Promise<void> | undefined;

const globalForDb = globalThis as typeof globalThis & { __kafagwaySite?: Promise<LocalDatabase> };

function connectionTarget(url: string): string {
  try {
    const parsed = new URL(url);
    const user = decodeURIComponent(parsed.username || "unknown");
    return `${user}@${parsed.hostname}:${parsed.port || "5432"}`;
  } catch {
    return "invalid connection";
  }
}

function placeholderPassword(url: string): boolean {
  try {
    const password = decodeURIComponent(new URL(url).password);
    return password.trim() === "" || /\[(YOUR-DATABASE-PASSWORD|password)\]/i.test(password);
  } catch {
    return false;
  }
}

async function openPool(): Promise<pg.Pool> {
  if (pool) return pool;
  const urls = connectionCandidates();
  const usable = urls.filter((url) => !placeholderPassword(url));
  if (usable.length === 0) {
    const error = new Error("placeholder");
    (error as { code?: string }).code = "PLACEHOLDER";
    throw error;
  }
  let last: unknown;
  const refused: string[] = [];
  for (const url of usable) {
    const next = new pg.Pool(connectionConfig(url));
    try {
      await applySchema(async (statement) => {
        await next.query(statement);
      });
      pool = next;
      return next;
    } catch (error) {
      last = error;
      const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
      if (code === "28P01") refused.push(connectionTarget(url));
      await next.end().catch(() => undefined);
    }
  }
  if (refused.length > 0) {
    const error = new Error(refused.join(", "));
    (error as { code?: string }).code = "28P01";
    throw error;
  }
  throw last instanceof Error ? last : new Error("The clinic database could not be opened.");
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
    if (connectionCandidates().length > 0) {
      await openPool();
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
  if (pool) {
    const result = await pool.query(text, params);
    return result.rows as T[];
  }
  const db = await getLocal();
  const result = await db.query<T>(text, params);
  return result.rows;
}

export async function transaction<T>(fn: (query: Sql) => Promise<T>): Promise<T> {
  await ensureReady();
  if (pool) {
    const client = await pool.connect();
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
