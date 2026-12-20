import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { timingSafeEqual } from "crypto";
import { db, schema } from "@/lib/server/db";
import { generateToken } from "@/lib/server/vtc/auth";
import type { DealIntake } from "@/lib/server/vtc-types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * One-time bootstrap: create the two admin agents (Rio, Aime), a test
 * agent with a fresh connector token, and a test deal already in
 * status = ready_for_claude, so the MCP connector has something to
 * return. Call once with ?secret=<VTC_BOOTSTRAP_SECRET>.
 *
 * Idempotent: running twice won't duplicate agents or deals. Connector
 * tokens, however, are rotated each call (previous ones get revoked).
 */

function requireSecret(req: Request): boolean {
  const required = process.env.VTC_BOOTSTRAP_SECRET;
  if (!required) return false;
  const url = new URL(req.url);
  const got = url.searchParams.get("secret") || req.headers.get("x-vtc-bootstrap") || "";
  if (got.length !== required.length) return false;
  try {
    return timingSafeEqual(Buffer.from(got), Buffer.from(required));
  } catch {
    return false;
  }
}

const TEST_DEAL: DealIntake = {
  propertyAddress: "13665 W Antelope Dr, Sun City West AZ 85375",
  mlsNumber: "6823941-TEST",
  buyers: [{ fullLegalName: "Test Buyer One", email: "testbuyer@example.com" }],
  ageRestricted55Plus: true,
  financing: "cash",
  loanAmount: 0,
  lenderName: "",
  prequalFileName: "test_prequal.pdf",
  price: 320000,
  earnestMoneyAmount: 3200,
  earnestMoneyPct: 1,
  earnestMoneyForm: "personal_check",
  concessionsDollars: 0,
  scaPct: 3,
  bbaPct: 3,
  coeDate: "2026-12-30",
  inspectionPeriodDays: 7,
  responseTimeHours: 24,
  addendaHoa: true,
  addendaBuyerContingency: true,
  buyerContingencyPropertyAddress: "123 Test St, Phoenix AZ 85001",
  addendaSolar: true,
  solarType: "seller_owned",
  addendaLeadPaint: false,
  addendaOther: "",
  hoaSellerPaysTransferFees: true,
  hoaSellerPaysCapitalImprovementFees: true,
  hoaSellerPaysOtherFees: true,
  hoaSellerPaysPrepaid: true,
  hoaCustomSplitNote: "",
  homeWarrantyProvider: "Elevate Homescriptions TE Plan",
  homeWarrantyAmount: 750,
  homeWarrantyOrderedBy: "buyer",
  homeWarrantyPaidBy: "seller",
  specialInstructions: "",
};

async function upsertAgent(input: { email: string; name: string; isAdmin: boolean }) {
  const existing = await db.query.agents.findFirst({
    where: eq(schema.agents.email, input.email),
  });
  if (existing) return existing;
  const [row] = await db.insert(schema.agents).values(input).returning();
  return row;
}

async function POST(req: Request) {
  if (!requireSecret(req)) {
    return NextResponse.json(
      { error: "Unauthorized. Pass ?secret= with VTC_BOOTSTRAP_SECRET." },
      { status: 401 },
    );
  }

  // 1) Admins
  const rio = await upsertAgent({
    email: "rio@vidriorealty.com",
    name: "Rio Vidrio",
    isAdmin: true,
  });
  const aime = await upsertAgent({
    email: "aime@vidriorealty.com",
    name: "Aime",
    isAdmin: true,
  });

  // 2) Test agent (non-admin)
  const testAgent = await upsertAgent({
    email: "test-agent@vidriorealty.com",
    name: "Test Agent",
    isAdmin: false,
  });

  // 3) Rotate connector tokens for Rio and the test agent.
  async function issueToken(agentId: string, label: string) {
    await db
      .update(schema.connectorTokens)
      .set({ revokedAt: new Date() })
      .where(eq(schema.connectorTokens.agentId, agentId));
    const { raw, hash, prefix } = generateToken();
    await db.insert(schema.connectorTokens).values({
      agentId,
      label,
      tokenHash: hash,
      tokenPrefix: prefix,
    });
    return raw;
  }
  const rioToken = await issueToken(rio.id, "bootstrap");
  const testAgentToken = await issueToken(testAgent.id, "bootstrap");

  // 4) Test deal. Upsert by property address on this agent.
  const existingDeal = await db.query.deals.findFirst({
    where: eq(schema.deals.agentId, testAgent.id),
  });
  let dealId = existingDeal?.id;
  if (!dealId) {
    const [row] = await db
      .insert(schema.deals)
      .values({
        agentId: testAgent.id,
        status: "ready_for_claude",
        intake: TEST_DEAL,
        submittedAt: new Date(),
      })
      .returning({ id: schema.deals.id });
    dealId = row.id;
  } else {
    await db
      .update(schema.deals)
      .set({ status: "ready_for_claude", intake: TEST_DEAL, submittedAt: new Date() })
      .where(eq(schema.deals.id, dealId));
  }

  const origin = new URL(req.url).origin;

  return NextResponse.json({
    ok: true,
    agents: {
      rio: { id: rio.id, email: rio.email, isAdmin: rio.isAdmin },
      aime: { id: aime.id, email: aime.email, isAdmin: aime.isAdmin },
      test_agent: { id: testAgent.id, email: testAgent.email },
    },
    connector_urls: {
      rio: `${origin}/api/mcp?token=${rioToken}`,
      test_agent: `${origin}/api/mcp?token=${testAgentToken}`,
    },
    test_deal: {
      id: dealId,
      status: "ready_for_claude",
      property: TEST_DEAL.propertyAddress,
    },
    note: "Save the connector URLs above — the tokens are shown only this once. If you lose them, run this endpoint again to rotate.",
  });
}

async function GET() {
  return NextResponse.json({
    hint: "POST to this endpoint with ?secret=<VTC_BOOTSTRAP_SECRET> to seed admins, a test agent, a connector token and a test deal.",
  });
}

export { GET, POST };
