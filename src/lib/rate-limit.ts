import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

type RateLimitOptions = {
  key: string;
  limit: number;
  windowMs: number;
};

const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let nextCleanupAt = 0;

const isRetryableTransactionError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error.code === "P2002" || error.code === "P2034");

export async function consumeRateLimit({
  key,
  limit,
  windowMs,
}: RateLimitOptions) {
  const hashedKey = createHash("sha256").update(key).digest("hex");
  const cleanupNow = Date.now();

  if (cleanupNow >= nextCleanupAt) {
    nextCleanupAt = cleanupNow + CLEANUP_INTERVAL_MS;
    await prisma.rateLimitBucket.deleteMany({
      where: { resetAt: { lt: new Date(cleanupNow) } },
    });
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const now = new Date();
    const resetAt = new Date(now.getTime() + windowMs);

    try {
      return await prisma.$transaction(
        async (transaction) => {
          const bucket = await transaction.rateLimitBucket.findUnique({
            where: { key: hashedKey },
          });

          if (!bucket || bucket.resetAt <= now) {
            await transaction.rateLimitBucket.upsert({
              where: { key: hashedKey },
              update: { count: 1, resetAt },
              create: { key: hashedKey, count: 1, resetAt },
            });

            return { allowed: true, retryAfterSeconds: 0 };
          }

          if (bucket.count >= limit) {
            return {
              allowed: false,
              retryAfterSeconds: Math.max(
                1,
                Math.ceil((bucket.resetAt.getTime() - now.getTime()) / 1000),
              ),
            };
          }

          await transaction.rateLimitBucket.update({
            where: { key: hashedKey },
            data: { count: { increment: 1 } },
          });

          return { allowed: true, retryAfterSeconds: 0 };
        },
        { isolationLevel: "Serializable" },
      );
    } catch (error) {
      if (!isRetryableTransactionError(error) || attempt === 2) {
        throw error;
      }
    }
  }

  return { allowed: false, retryAfterSeconds: Math.ceil(windowMs / 1000) };
}
