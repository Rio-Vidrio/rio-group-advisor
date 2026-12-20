import "server-only";
import { and, eq, inArray, desc } from "drizzle-orm";
import { db, schema } from "../db";
import { HARD_RULES, rulesForDeal } from "../playbook";
import type { DealStatus } from "../vtc-types";

const AGENT_VISIBLE_STATUSES: DealStatus[] = [
  "ready_for_claude",
  "forms_filled",
  "in_review",
  "approved_to_send",
  "sent_to_buyers",
  "buyers_signed",
  "listing_email_drafted",
];

/**
 * list_my_deals: deals this agent owns that are "Ready for Claude" or
 * later. Draft and Submitted-but-not-yet-reviewed deals are hidden — those
 * aren't actionable by Claude yet.
 */
export async function listMyDealsForAgent(agentId: string) {
  const rows = await db
    .select({
      id: schema.deals.id,
      status: schema.deals.status,
      createdAt: schema.deals.createdAt,
      updatedAt: schema.deals.updatedAt,
      intake: schema.deals.intake,
    })
    .from(schema.deals)
    .where(
      and(
        eq(schema.deals.agentId, agentId),
        inArray(schema.deals.status, AGENT_VISIBLE_STATUSES),
      ),
    )
    .orderBy(desc(schema.deals.updatedAt));

  return rows.map((r) => ({
    deal_id: r.id,
    status: r.status,
    property_address: r.intake.propertyAddress,
    mls_number: r.intake.mlsNumber,
    buyer_names: r.intake.buyers.map((b) => b.fullLegalName).join(" & "),
    price: r.intake.price,
    financing: r.intake.financing,
    coe_date: r.intake.coeDate,
    updated_at: r.updatedAt.toISOString(),
  }));
}

/**
 * get_offer_job: the full offer package for a deal — terms + filtered
 * playbook instructions + hard rules. Only returned when the deal is in
 * a state where Claude should be writing it (ready_for_claude through
 * sent_to_buyers).
 */
export async function getOfferJobForAgent(agentId: string, dealId: string) {
  const row = await db.query.deals.findFirst({
    where: and(eq(schema.deals.id, dealId), eq(schema.deals.agentId, agentId)),
  });
  if (!row) return { error: "Deal not found or not owned by this agent." };
  if (!AGENT_VISIBLE_STATUSES.includes(row.status as DealStatus)) {
    return {
      error: `Deal is in status '${row.status}' — not yet ready for Claude.`,
    };
  }

  const applicable = rulesForDeal({ intake: row.intake });

  return {
    deal: {
      id: row.id,
      status: row.status,
      created_at: row.createdAt.toISOString(),
      updated_at: row.updatedAt.toISOString(),
      intake: row.intake,
    },
    hard_rules: HARD_RULES,
    rules: applicable.map((r) => ({
      id: r.id,
      section: r.section,
      instructions: r.instructions,
      notes: r.notes,
    })),
  };
}

/**
 * log_progress: append a step/note (and optional screenshot URL) to the
 * deal's progress log. Agent must own the deal.
 */
export async function logProgressForAgent(
  agentId: string,
  args: { deal_id: string; step: string; note: string; screenshot_url?: string },
) {
  const owns = await db.query.deals.findFirst({
    where: and(eq(schema.deals.id, args.deal_id), eq(schema.deals.agentId, agentId)),
    columns: { id: true },
  });
  if (!owns) return { error: "Deal not found or not owned by this agent." };

  const [entry] = await db
    .insert(schema.progressEntries)
    .values({
      dealId: args.deal_id,
      step: args.step,
      note: args.note,
      screenshotUrl: args.screenshot_url,
      actorId: agentId,
    })
    .returning();

  await db
    .update(schema.deals)
    .set({ updatedAt: new Date() })
    .where(eq(schema.deals.id, args.deal_id));

  return { ok: true, entry_id: entry.id, logged_at: entry.createdAt.toISOString() };
}
