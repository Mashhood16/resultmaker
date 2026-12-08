import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "admin_school_context";

function getSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET
  if (!secret) {
    throw new Error('AUTH_SECRET (or NEXTAUTH_SECRET) must be configured. Refusing to use an insecure fallback secret.')
  }
  return secret
}

function signSchoolId(schoolId: string): string {
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(schoolId)
    .digest("base64url");
  return `${schoolId}.${sig}`;
}

function verifyToken(token: string): string | null {
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const schoolId = token.slice(0, idx);
  const sig = token.slice(idx + 1);
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(schoolId)
    .digest("base64url");
  if (sig !== expected) return null;
  return schoolId;
}

export function setAdminImpersonatedSchoolId(schoolId: string) {
  cookies().set(COOKIE_NAME, signSchoolId(schoolId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 60 * 60,
  });
}

export function getAdminImpersonatedSchoolId(): string | null {
  try {
    const token = cookies().get(COOKIE_NAME)?.value;
    if (!token) return null;
    return verifyToken(token);
  } catch {
    return null;
  }
}

export function clearAdminImpersonatedSchoolId() {
  cookies().delete(COOKIE_NAME);
}
