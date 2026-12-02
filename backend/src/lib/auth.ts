import crypto from "crypto";
import { NextResponse } from "next/server";

const SESSION_COOKIE_NAME = "rovia_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 jours
const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString("hex");

function getSessionSecret(): string {
  return process.env.ROVIA_SESSION_SECRET || EPHEMERAL_DEV_SECRET;
}

export function normalizePhone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s().-]/g, "");
  if (!cleaned) return "";
  return cleaned;
}

export function buildPhoneCandidates(raw: string): string[] {
  const normalized = normalizePhone(raw);
  if (!normalized) return [];
  const candidates = new Set<string>([normalized, raw.trim()]);
  if (!normalized.startsWith("+")) {
    candidates.add(`+229${normalized}`);
    candidates.add(`+225${normalized}`);
  }
  return Array.from(candidates);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;
  if (storedHash.startsWith("scrypt:")) {
    const parts = storedHash.split(":");
    if (parts.length !== 3) return false;
    const [, salt, originalHex] = parts;
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  }
  // Fallback legacy plaintext comparison if an unmigrated seed exists
  return password === storedHash;
}

export interface SessionPayload {
  userId: string;
  role: "CLIENT" | "MECHANIC" | "ADMIN";
  exp: number;
}

export function createSessionToken(userId: string, role: "CLIENT" | "MECHANIC" | "ADMIN"): string {
  const payload: SessionPayload = {
    userId,
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [data, sig] = parts;
    const expectedSig = crypto
      .createHmac("sha256", getSessionSecret())
      .update(data)
      .digest("base64url");

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (!decoded.userId || !decoded.role || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function getSessionFromRequest(request: Request): SessionPayload | null {
  const cookieHeader = request.headers.get("cookie") || "";
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(";").map((c) => c.trim());
  const sessionCookie = cookies.find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!sessionCookie) return null;
  const rawToken = decodeURIComponent(sessionCookie.slice(SESSION_COOKIE_NAME.length + 1));
  return verifySessionToken(rawToken);
}

export function attachSessionCookie(
  response: NextResponse,
  userId: string,
  role: "CLIENT" | "MECHANIC" | "ADMIN"
): NextResponse {
  const token = createSessionToken(userId, role);
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export function sanitizeUser<T extends { passwordHash?: string }>(user: T): Omit<T, "passwordHash"> {
  const { passwordHash: _omit, ...safeUser } = user;
  return safeUser;
}
