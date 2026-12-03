import { SignJWT, jwtVerify } from "jose";

// Este archivo lo usan tanto el proxy como el servidor: no debe importar "server-only" ni next/headers.

export const SESSION_COOKIE = "crm_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 días

function secretKey(): Uint8Array {
  const secret = process.env.CRM_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("CRM_SESSION_SECRET no está definido o tiene menos de 32 caracteres.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(user: string): Promise<string> {
  return new SignJWT({ sub: user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

export async function readSession(token: string | undefined): Promise<{ user: string } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return typeof payload.sub === "string" ? { user: payload.sub } : null;
  } catch {
    return null;
  }
}
