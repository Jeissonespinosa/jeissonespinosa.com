import "server-only";
import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { SESSION_COOKIE, SESSION_MAX_AGE, readSession, signSession } from "./session";

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

const MAX_FAILURES = 5;
const WINDOW_MINUTES = 15;

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

async function passwordMatches(password: string): Promise<boolean> {
  const [saltHex, hashHex] = (process.env.CRM_PASSWORD_HASH ?? "").split(":");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function login(user: string, password: string, ip: string): Promise<LoginResult> {
  const sql = db();
  const [{ failures }] = (await sql`
    select count(*)::int as failures from login_attempts
    where ip = ${ip} and not ok and created_at > now() - make_interval(mins => ${WINDOW_MINUTES})
  `) as { failures: number }[];
  if (failures >= MAX_FAILURES) {
    return { ok: false, error: `Demasiados intentos. Espera ${WINDOW_MINUTES} minutos.` };
  }

  const expectedUser = process.env.CRM_USER ?? "";
  // Se evalúan ambos siempre para no revelar por tiempo cuál de los dos falló.
  const userOk = expectedUser !== "" && safeEqual(user.trim().toLowerCase(), expectedUser.toLowerCase());
  const passwordOk = await passwordMatches(password);
  const ok = userOk && passwordOk;

  await sql`insert into login_attempts (ip, ok) values (${ip}, ${ok})`;
  if (!ok) return { ok: false, error: "Usuario o contraseña incorrectos." };

  const store = await cookies();
  store.set(SESSION_COOKIE, await signSession(expectedUser), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return { ok: true };
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Verificación real de sesión. Llamar en cada página y en cada server action del CRM. */
export async function requireSession(): Promise<{ user: string }> {
  const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) redirect("/crm/login");
  return session;
}
