/**
 * Next.js Instrumentation Hook — runs once when the server starts.
 * Pre-warms the SQL connection pool so the first API request is instant.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { getSql } = await import("@/lib/database/client");
    try {
      const sql = getSql();
      await sql`SELECT 1`;
      console.log("[instrumentation] Database connection ready.");
    } catch (error) {
      // Non-fatal — API routes will retry on first request.
      console.warn("[instrumentation] Database warm-up failed:", error instanceof Error ? error.message : error);
    }
  }
}
