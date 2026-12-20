import type { Config } from "drizzle-kit";

const migrationUrl =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL;

if (!migrationUrl) {
  throw new Error(
    "drizzle.config.ts: set DATABASE_URL_UNPOOLED (preferred) or DATABASE_URL."
  );
}

export default {
  schema: "./src/lib/server/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: migrationUrl },
  strict: true,
  verbose: true,
} satisfies Config;
