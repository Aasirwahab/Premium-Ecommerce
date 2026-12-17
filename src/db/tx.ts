import "server-only";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

// `db` (src/db/index.ts) talks over HTTP, which can't hold a transaction open.
// This opens a short-lived WebSocket pool for one transaction, then closes it (the usual pattern on serverless).
export async function inTransaction<T>(work: (tx: Parameters<Parameters<ReturnType<typeof drizzle<typeof schema>>["transaction"]>[0]>[0]) => Promise<T>) {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    return await drizzle(pool, { schema }).transaction(work);
  } finally {
    await pool.end();
  }
}
