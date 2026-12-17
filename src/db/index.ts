import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set. Add it to .env.local (see README).");

export const db = drizzle(process.env.DATABASE_URL, { schema });
