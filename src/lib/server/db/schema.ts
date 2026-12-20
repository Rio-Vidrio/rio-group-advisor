// Drizzle CLI loads this schema; runtime DB access remains guarded in index.ts.
import {
  pgTable,
  text,
  uuid,
  timestamp,
  boolean,
  jsonb,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";
import type { DealIntake } from "../vtc-types";

/**
 * Virtual TC — database schema (Postgres via Neon through Vercel).
 *
 * Tables are singular-table names, snake_case columns, timestamps in UTC.
 * This file is imported only by server code (drizzle.config.ts and the
 * runtime db client). Never from client components.
 */

export const dealStatusEnum = pgEnum("deal_status", [
  "draft",
  "submitted",
  "ready_for_claude",
  "forms_filled",
  "in_review",
  "approved_to_send",
  "sent_to_buyers",
  "buyers_signed",
  "listing_email_drafted",
  "done",
]);

export const approvalKindEnum = pgEnum("approval_kind", [
  "approved_to_send",
  "changes_requested",
]);

export const agents = pgTable(
  "agents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    isAdmin: boolean("is_admin").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    emailIdx: index("agents_email_idx").on(t.email),
  }),
);

/**
 * Connector tokens: one-or-more per agent. The `tokenHash` column holds a
 * SHA-256 of the actual token so a DB leak alone does not expose live
 * tokens. The token itself is shown to the user exactly once at creation
 * (surfaced through the Agent Setup page).
 */
export const connectorTokens = pgTable(
  "connector_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agentId: uuid("agent_id")
      .notNull()
      .references(() => agents.id, { onDelete: "cascade" }),
    label: text("label").notNull().default("default"),
    tokenHash: text("token_hash").notNull().unique(),
    tokenPrefix: text("token_prefix").notNull(), // first 8 chars, for UI display
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  },
  (t) => ({
    tokenHashIdx: index("connector_tokens_token_hash_idx").on(t.tokenHash),
    agentIdx: index("connector_tokens_agent_idx").on(t.agentId),
  }),
);

export const deals = pgTable(
  "deals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    agentId: uuid("agent_id")
      .notNull()
      .references(() => agents.id, { onDelete: "restrict" }),
    status: dealStatusEnum("status").notNull().default("draft"),
    intake: jsonb("intake").$type<DealIntake>().notNull(),
    reviewNotes: text("review_notes"),
    reviewedById: uuid("reviewed_by_id").references(() => agents.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  },
  (t) => ({
    agentIdx: index("deals_agent_idx").on(t.agentId),
    statusIdx: index("deals_status_idx").on(t.status),
  }),
);

export const progressEntries = pgTable(
  "progress_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    dealId: uuid("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    step: text("step").notNull(),
    note: text("note").notNull(),
    screenshotUrl: text("screenshot_url"),
    actorId: uuid("actor_id").references(() => agents.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    dealIdx: index("progress_entries_deal_idx").on(t.dealId),
  }),
);

export const approvalEvents = pgTable(
  "approval_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    dealId: uuid("deal_id")
      .notNull()
      .references(() => deals.id, { onDelete: "cascade" }),
    kind: approvalKindEnum("kind").notNull(),
    notes: text("notes"),
    actorId: uuid("actor_id")
      .notNull()
      .references(() => agents.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    dealIdx: index("approval_events_deal_idx").on(t.dealId),
  }),
);

export type Agent = typeof agents.$inferSelect;
export type ConnectorToken = typeof connectorTokens.$inferSelect;
export type DealRow = typeof deals.$inferSelect;
export type ProgressEntry = typeof progressEntries.$inferSelect;
export type ApprovalEvent = typeof approvalEvents.$inferSelect;
