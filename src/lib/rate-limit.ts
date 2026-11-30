export async function rateLimit(identifier: string, limit: number = 10, window: number = 60) {
    // Without Redis (e.g. a fresh Vercel deploy) rate limiting is skipped instead of crashing.
    if (!process.env.REDIS_URL) {
        return { success: true, remaining: limit };
    }

    try {
        const { default: connection } = await import("@/lib/queue/redis");
        const key = `rate_limit:${identifier}`;
        const current = await connection.incr(key);

        if (current === 1) {
            await connection.expire(key, window);
        }

        if (current > limit) {
            return { success: false, remaining: 0 };
        }

        return { success: true, remaining: limit - current };
    } catch (error) {
        console.error("Rate limit check failed, allowing request:", error);
        return { success: true, remaining: limit };
    }
}
