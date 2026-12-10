/**
 * Same connection names as the patient schedule.
 * Vercel’s Supabase integration sets POSTGRES_URL to the transaction pooler.
 * The direct db host is IPv6-only, so the pooler is the one this site can reach.
 * A second saved URL is tried when the first one is refused.
 */

const URL_KEYS = [
  "POSTGRES_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL_NON_POOLING",
  "DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
] as const;

function isSupabasePooler(url: string): boolean {
  return /pooler\.supabase\.(?:com|co)/i.test(url);
}

export function readPooledUrl(env: NodeJS.ProcessEnv = process.env): string {
  return connectionCandidates(env)[0] ?? "";
}

/** Pooler URLs first, then a URL built from the separate host and user, then any direct URL. */
export function connectionCandidates(env: NodeJS.ProcessEnv = process.env): string[] {
  const raw = URL_KEYS.map((key) => (env[key] || "").trim()).filter((url) => url.length > 0);
  const ordered = [...raw.filter(isSupabasePooler), ...raw.filter((url) => !isSupabasePooler(url))];
  const urls: string[] = [];
  const add = (url: string) => {
    const trimmed = url.trim();
    if (trimmed && !urls.includes(trimmed)) urls.push(trimmed);
  };
  for (const url of ordered) add(url);
  for (const url of ordered) {
    const fixed = poolerUsername(url, env);
    if (fixed) add(fixed);
  }
  const built = fromParts(env);
  if (built) add(built);
  return urls;
}

/**
 * The pooler rejects user "postgres". The project user looks like postgres.<ref>
 * and is stored separately by the hosting integration.
 */
function poolerUsername(url: string, env: NodeJS.ProcessEnv): string | null {
  if (!isSupabasePooler(url)) return null;
  const preferred = (env.POSTGRES_USER || "").trim();
  if (!preferred.startsWith("postgres.")) return null;
  try {
    const parsed = new URL(url);
    if (decodeURIComponent(parsed.username) !== "postgres") return null;
    parsed.username = preferred;
    return parsed.toString();
  } catch {
    return null;
  }
}

function fromParts(env: NodeJS.ProcessEnv): string {
  const user = (env.POSTGRES_USER || "").trim();
  const password = env.POSTGRES_PASSWORD ?? "";
  const host = (env.POSTGRES_HOST || "").trim();
  const database = (env.POSTGRES_DATABASE || "postgres").trim() || "postgres";
  if (!user || !password.trim() || !host) return "";
  const pooler = isSupabasePooler(host);
  const port = (env.POSTGRES_PORT || "").trim() || (pooler ? "6543" : "5432");
  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${encodeURIComponent(database)}`;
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
