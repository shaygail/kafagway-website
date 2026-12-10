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

/** Project ref from the clinic Supabase URL. The pooler user is postgres.<ref>, not postgres. */
const CLINIC_PROJECT_REF = "ajpbgmeppcncqjgmdmtz";

function isSupabasePooler(url: string): boolean {
  return /pooler\.supabase\.(?:com|co)/i.test(url);
}

export function readPooledUrl(env: NodeJS.ProcessEnv = process.env): string {
  return connectionCandidates(env)[0] ?? "";
}

/** Pooler URLs first, then a URL built from the separate host and user, then any direct URL. */
export function connectionCandidates(env: NodeJS.ProcessEnv = process.env): string[] {
  const raw = URL_KEYS.map((key) => (env[key] || "").trim()).filter(isPostgresUrl);
  const refs = projectRefs(env);
  const urls: string[] = [];
  const add = (url: string) => {
    const trimmed = url.trim();
    if (trimmed && isPostgresUrl(trimmed) && !urls.includes(trimmed)) urls.push(trimmed);
  };
  const repaired = raw.filter(isSupabasePooler).flatMap((url) => repairedPoolerUrls(url, refs));
  for (const url of repaired) add(url);
  for (const url of raw.filter(isSupabasePooler)) add(url);
  const built = fromParts(env);
  if (built) add(built);
  for (const url of raw.filter((url) => !isSupabasePooler(url))) add(url);
  return urls;
}

function isPostgresUrl(url: string): boolean {
  return /^postgres(?:ql)?:\/\//i.test(url);
}

function projectRefs(env: NodeJS.ProcessEnv): string[] {
  const refs = new Set<string>([CLINIC_PROJECT_REF]);
  const user = (env.POSTGRES_USER || "").trim();
  if (user.startsWith("postgres.")) refs.add(user.slice("postgres.".length));
  for (const value of Object.values(env)) {
    if (typeof value !== "string") continue;
    for (const match of value.matchAll(/https?:\/\/([a-z0-9]{20})\.supabase\.(?:com|co)/g)) refs.add(match[1]);
    for (const match of value.matchAll(/db\.([a-z0-9]{20})\.supabase\.(?:com|co)/g)) refs.add(match[1]);
    for (const match of value.matchAll(/postgres\.([a-z0-9]{20})/g)) refs.add(match[1]);
  }
  return [...refs].filter((ref) => /^[a-z0-9]{20}$/.test(ref));
}

/** The pooler rejects user "postgres". It expects postgres.<project ref>, on port 6543 or 5432. */
function repairedPoolerUrls(url: string, refs: string[]): string[] {
  if (!isSupabasePooler(url)) return [];
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return [];
  }
  if (decodeURIComponent(parsed.username) !== "postgres") return [];
  const ports = parsed.port === "5432" ? ["5432", "6543"] : ["6543", "5432"];
  const urls: string[] = [];
  for (const ref of refs) {
    for (const port of ports) {
      const next = new URL(parsed.toString());
      next.username = `postgres.${ref}`;
      next.port = port;
      urls.push(next.toString());
    }
  }
  return urls;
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
