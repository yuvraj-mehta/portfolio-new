/**
 * Creates an Express rate limiter middleware.
 * Restricts the number of HTTP requests a client (identified by IP) can make
 * within a specified time window.
 *
 * @param {number} [maxRequests=5] - The maximum number of requests allowed in the window.
 * @param {number} [windowMs=900000] - The duration of the sliding window in milliseconds (default is 15 minutes).
 * @returns {import("express").RequestHandler} Express middleware function that handles rate limiting.
 */
export const createRateLimiter = (maxRequests = 5, windowMs = 15 * 60 * 1000) => {
  const clients = new Map();
  setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [ip, data] of clients) if (data.timestamps.at(-1) <= cutoff) clients.delete(ip);
  }, windowMs).unref();
  return (req, res, next) => {

    const ip = req.ip || req.connection.remoteAddress || "unknown";
    const now = Date.now();

    // Initialize or get existing request data for this IP
    let userData = clients.get(ip);
    if (!userData) {
      userData = { timestamps: [] };
      clients.set(ip, userData);
    }
    const { timestamps } = userData;

    // Remove timestamps outside the current window
    userData.timestamps = timestamps.filter((timestamp) => now - timestamp < windowMs);

    // Check if limit exceeded
    if (userData.timestamps.length >= maxRequests) {
      const oldestTimestamp = userData.timestamps[0];
      const resetTime = new Date(oldestTimestamp + windowMs);
      const secondsUntilReset = Math.ceil((resetTime - now) / 1000);
      const minutesUntilReset = Math.ceil(secondsUntilReset / 60);

      res.set("Retry-After", String(secondsUntilReset));
      return res.status(429).json({
        success: false,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          title: "Too many requests",
          description: `Too many requests. Please wait before trying again.`,
          details: {
            limit: maxRequests,
            timeWindow: `${windowMs / 1000 / 60} minutes`,
            remainingTime: `${minutesUntilReset} minute${minutesUntilReset > 1 ? 's' : ''}`,
            secondsUntilReset: secondsUntilReset,
            resetAt: resetTime.toISOString(),
          },
          suggestion: `You can ask your next request in ${minutesUntilReset} minute${minutesUntilReset > 1 ? 's' : ''}.`,
        },
      });
    }

    // Add current request timestamp
    userData.timestamps.push(now);

    // Add rate limit info to response headers
    res.setHeader("X-RateLimit-Limit", maxRequests);
    res.setHeader("X-RateLimit-Remaining", maxRequests - userData.timestamps.length);
    res.setHeader("X-RateLimit-Reset", new Date(now + windowMs).toISOString());

    next();
  };
};

/**
 * Default rate limiter: 50 questions per 15 minutes
 */
export const askRateLimiter = createRateLimiter(50, 15 * 60 * 1000);
