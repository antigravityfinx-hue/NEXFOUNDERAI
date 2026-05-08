/**
 * Next.js Instrumentation Hook — runs once when the server starts.
 * Pre-warms the SQL connection pool so the first API request is instant.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getSqlPool } = await import("@/lib/database/client");
    try {
      await getSqlPool();
      console.log("[instrumentation] SQL pool ready.");
    } catch (error) {
      // Non-fatal — API routes will retry on first request.
      console.warn("[instrumentation] SQL pool warm-up failed:", error instanceof Error ? error.message : error);
    }
  }
}
