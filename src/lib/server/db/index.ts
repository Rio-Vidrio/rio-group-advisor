import "server-only";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

/**
 * Drizzle client, Node-runtime friendly. Uses the pooled Neon connection
 * via DATABASE_URL (same value as POSTGRES_URL from Vercel's Neon
 * integration). For migrations we use DATABASE_URL_UNPOOLED so the pooler
 * doesn't block CREATE TYPE / CREATE TABLE statements.
 */

function connectionString(): string {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set (expected Vercel-Neon env vars).");
  }
  return url;
}

// Lazy-init the client so Next's build-time "collect page data" pass (which
// evaluates each route module) doesn't need DATABASE_URL. Cache across
// invocations in the same container for serverless warm paths.
type SqlClient = ReturnType<typeof postgres>;
type DrizzleClient = ReturnType<typeof drizzle<typeof schema>>;

const globalForDb = globalThis as unknown as {
  _vtcSql?: SqlClient;
  _vtcDb?: DrizzleClient;
};

function openSql(): SqlClient {
  return postgres(connectionString(), {
    max: 10,
    ssl: "require",
    prepare: false, // Neon's pgbouncer rejects prepared statements in transaction mode
  });
}

function openDb(): DrizzleClient {
  const sql = globalForDb._vtcSql ?? openSql();
  if (process.env.NODE_ENV !== "production") globalForDb._vtcSql = sql;
  return drizzle(sql, { schema });
}

export const db = new Proxy({} as DrizzleClient, {
  get(_target, prop, receiver) {
    if (!globalForDb._vtcDb) globalForDb._vtcDb = openDb();
    const value = Reflect.get(globalForDb._vtcDb as object, prop, receiver);
    return typeof value === "function" ? value.bind(globalForDb._vtcDb) : value;
  },
});
export { schema };
