import { createHash } from "node:crypto";
import { Firestore, Timestamp } from "firebase-admin/firestore";

export const RATE_LIMIT_COLLECTION = "contactRateLimits";
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
export const RATE_LIMIT_MAX_REQUESTS = 5;

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export type RateLimitChecker = (ip: string, nowMs: number) => Promise<RateLimitResult>;

/**
 * Hashes a client IP with SHA-256 so raw IP addresses are never stored in Firestore.
 * Uses a static prefix to avoid plaintext exposure; note this is not a keyed HMAC
 * against exhaustive IPv4 enumeration if the collection were ever exposed.
 */
export function hashIpAddress(ip: string): string {
  return createHash("sha256")
    .update(`portfolio-contact-rl:${ip.trim().toLowerCase()}`)
    .digest("hex");
}

/**
 * Enforces a sliding-window per-IP rate limit in Firestore (5 requests per 10 minutes).
 * Stores `expiresAt` so a Firestore TTL policy can automatically prune stale entries.
 */
export function createFirestoreRateLimiter(
  db: Firestore,
  options: { maxRequests?: number; windowMs?: number } = {}
): RateLimitChecker {
  const maxRequests = options.maxRequests ?? RATE_LIMIT_MAX_REQUESTS;
  const windowMs = options.windowMs ?? RATE_LIMIT_WINDOW_MS;

  return async (ip: string, nowMs: number): Promise<RateLimitResult> => {
    const docId = hashIpAddress(ip || "unknown");
    const docRef = db.collection(RATE_LIMIT_COLLECTION).doc(docId);
    const cutoffMs = nowMs - windowMs;

    return db.runTransaction(async (tx) => {
      const snapshot = await tx.get(docRef);
      const rawTimestamps = snapshot.exists ? snapshot.get("timestamps") : [];
      const recentMs: number[] = Array.isArray(rawTimestamps)
        ? rawTimestamps
            .map((entry) =>
              entry instanceof Timestamp ? entry.toMillis() : typeof entry === "number" ? entry : NaN
            )
            .filter((ms) => Number.isFinite(ms) && ms > cutoffMs)
            .sort((a, b) => a - b)
        : [];

      if (recentMs.length >= maxRequests) {
        const oldestMs = recentMs[0] ?? nowMs;
        const retryAfterSeconds = Math.max(1, Math.ceil((oldestMs + windowMs - nowMs) / 1000));
        return { allowed: false, retryAfterSeconds };
      }

      const updatedTimestamps = [...recentMs, nowMs].map((ms) => Timestamp.fromMillis(ms));
      tx.set(docRef, {
        timestamps: updatedTimestamps,
        expiresAt: Timestamp.fromMillis(nowMs + windowMs),
        updatedAt: Timestamp.fromMillis(nowMs),
      });

      return { allowed: true, retryAfterSeconds: 0 };
    });
  };
}
