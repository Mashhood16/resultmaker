import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "parent_portal_session";

function getSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET
  if (!secret) {
    throw new Error('AUTH_SECRET (or NEXTAUTH_SECRET) must be configured. Refusing to use an insecure fallback secret.')
  }
  return secret
}

export function normalizePhoneTail(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export interface ParentSessionPayload {
  phoneTail: string;
  studentId: string;
  exp: number;
}

function signPayload(payload: ParentSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): ParentSessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  if (sig !== expected) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as ParentSessionPayload;
    if (!parsed.phoneTail || !parsed.studentId || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setParentSessionCookie(phoneTail: string, studentId: string) {
  const token = signPayload({
    phoneTail,
    studentId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export function getParentSession(): ParentSessionPayload | null {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function clearParentSessionCookie() {
  cookies().delete(COOKIE_NAME);
}
