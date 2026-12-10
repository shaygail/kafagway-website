/**
 * Same connection names as the patient schedule.
 * Vercel’s Supabase integration sets POSTGRES_URL to the transaction pooler.
 * The direct db host is IPv6-only, so the pooler is the one this site can reach.
 */

export function readPooledUrl(env: NodeJS.ProcessEnv = process.env): string {
  const database = (env.DATABASE_URL || "").trim();
  const postgres = (env.POSTGRES_URL || "").trim();
  const pooler = /pooler\.supabase\.(?:com|co)/i;
  const supabase = /supabase\.(?:com|co)/i;
  if (pooler.test(postgres) && database !== "" && !pooler.test(database) && supabase.test(database)) {
    return postgres;
  }
  return database || postgres;
}

export function connectionConfig(connectionString: string) {
  const supabase = /supabase\.(?:com|co)/i.test(connectionString);
  let connection = connectionString;
  if (supabase) {
    const hashAt = connection.indexOf("#");
    const hash = hashAt >= 0 ? connection.slice(hashAt) : "";
    const withoutHash = hashAt >= 0 ? connection.slice(0, hashAt) : connection;
    const queryAt = withoutHash.indexOf("?");
    const base = queryAt >= 0 ? withoutHash.slice(0, queryAt) : withoutHash;
    const params = new URLSearchParams(queryAt >= 0 ? withoutHash.slice(queryAt + 1) : "");
    params.set("sslmode", "no-verify");
    connection = `${base}?${params.toString()}${hash}`;
  }
  return {
    connectionString: connection,
    max: 5,
    connectionTimeoutMillis: 8_000,
    idleTimeoutMillis: 20_000,
    ssl: supabase ? { rejectUnauthorized: false as const } : undefined,
  };
}
