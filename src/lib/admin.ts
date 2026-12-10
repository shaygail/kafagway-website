import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { hasSharedDatabase, hostedWithoutDatabase, sql } from "@/lib/db";

const COOKIE = "kdc_admin";
const SESSION_DAYS = 14;

export function passwordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim());
}

/** Production saves need the shared clinic database. Development can use a temporary one. */
export function savesWillLast(): boolean {
  return hasSharedDatabase() || process.env.NODE_ENV !== "production";
}

function expectedPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (password) return password;
  if (process.env.NODE_ENV !== "production") return "local-clinic";
  return null;
}

export function passwordsMatch(input: string, expected: string): boolean {
  const left = Buffer.from(input);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function tooManyAttempts(ip: string): Promise<boolean> {
  const rows = await sql<{ n: number | string }>(
    "select count(*)::int as n from website_login_attempts where ip is not distinct from $1 and at > now() - interval '1 hour'",
    [ip],
  );
  return Number(rows[0]?.n ?? 0) >= 8;
}

export async function recordAttempt(ip: string): Promise<void> {
  await sql("insert into website_login_attempts (ip) values ($1)", [ip || null]);
}

export async function openSession(): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await sql("insert into website_sessions (token_hash, expires_at) values ($1, now() + interval '14 days')", [
    hashToken(token),
  ]);
  return token;
}

export function sessionCookie(token: string) {
  return {
    name: COOKIE,
    value: token,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    },
  };
}

export async function hasSession(): Promise<boolean> {
  try {
    const token = (await cookies()).get(COOKIE)?.value ?? "";
    if (!/^[a-f0-9]{64}$/.test(token)) return false;
    if (hostedWithoutDatabase()) return false;
    const rows = await sql<{ ok: number | string }>(
      "select 1 as ok from website_sessions where token_hash = $1 and expires_at > now()",
      [hashToken(token)],
    );
    return Boolean(rows[0]);
  } catch {
    return false;
  }
}

export async function clearSession(): Promise<void> {
  try {
    const token = (await cookies()).get(COOKIE)?.value ?? "";
    if (/^[a-f0-9]{64}$/.test(token)) {
      await sql("delete from website_sessions where token_hash = $1", [hashToken(token)]);
    }
  } catch {
    // The cookie is cleared by the route even when the session row cannot be removed.
  }
}

export function devPassword(): string | null {
  return expectedPassword();
}

export async function checkPassword(input: string): Promise<"ok" | "missing" | "wrong"> {
  const expected = expectedPassword();
  if (!expected) return "missing";
  return passwordsMatch(input, expected) ? "ok" : "wrong";
}
