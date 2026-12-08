import { SignJWT, jwtVerify } from "jose";

export const ADMIN_COOKIE_NAME = "cmc_admin_session";
const SESSION_DURATION_SECONDS = 12 * 60 * 60; // 12 hours

function getSessionSecret(): Uint8Array {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "ADMIN_SESSION_SECRET must be set and at least 16 characters long."
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signAdminSession(): Promise<string> {
  const secret = getSessionSecret();
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(secret);
}

export async function verifyAdminSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const secret = getSessionSecret();
    const { payload } = await jwtVerify(token, secret);
    return payload?.role === "admin";
  } catch {
    return false;
  }
}

// Constant-time password comparison using Web Crypto SHA-256 (works in Edge & Node)
export async function verifyAdminPassword(inputPassword: string): Promise<boolean> {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !inputPassword) return false;

  const enc = new TextEncoder();
  const [aHash, bHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(inputPassword)),
    crypto.subtle.digest("SHA-256", enc.encode(expected)),
  ]);

  const aBytes = new Uint8Array(aHash);
  const bBytes = new Uint8Array(bHash);
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

// In-memory rate limiter: 5 attempts per 15 minutes per IP
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const loginAttempts = new Map<string, RateLimitEntry>();

export function checkLoginRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const existing = loginAttempts.get(ip);

  if (!existing || now >= existing.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (existing.count >= RATE_LIMIT_MAX) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetLoginRateLimit(ip: string): void {
  loginAttempts.delete(ip);
}
