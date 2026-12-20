import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { authenticateFromRequest, type AuthContext } from "@/lib/server/vtc/auth";
import {
  getOfferJobForAgent,
  listMyDealsForAgent,
  logProgressForAgent,
} from "@/lib/server/vtc/deals";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Rio Group Virtual TC — remote MCP server.
 *
 * Agents paste `${APP_URL}/api/mcp?token=rvtc_...` into Claude in Chrome's
 * custom-connector field. Tokens are per-agent, revocable, and tied to
 * agent.is_active (deactivating an agent kills every connector they own).
 *
 * Phase 2.5 vertical slice: list_my_deals, get_offer_job, log_progress.
 * submit_for_review, check_approval, mark_sent, mark_buyers_signed,
 * get_listing_agent_email arrive in Phase 3 once the admin-review queue
 * is wired.
 */

function buildHandlerForAgent(auth: AuthContext) {
  return createMcpHandler(
    (server) => {
      server.registerTool(
        "list_my_deals",
        {
          description:
            "List the deals owned by this agent that are Ready for Claude or later.",
          inputSchema: z.object({}),
        },
        async () => {
          const deals = await listMyDealsForAgent(auth.agentId);
          return {
            content: [
              {
                type: "text",
                text:
                  deals.length === 0
                    ? "No deals ready for Claude yet. Have Rio or Aime approve one from Admin Review first."
                    : `${deals.length} deal(s) ready:\n\n${JSON.stringify(deals, null, 2)}`,
              },
            ],
          };
        },
      );

      server.registerTool(
        "get_offer_job",
        {
          description:
            "Return the deal's terms, the hard rules, and the filtered playbook instructions Claude should follow to write this offer.",
          inputSchema: z.object({
            deal_id: z
              .string()
              .uuid()
              .describe("The deal UUID from list_my_deals."),
          }),
        },
        async ({ deal_id }) => {
          const job = await getOfferJobForAgent(auth.agentId, deal_id);
          return {
            content: [{ type: "text", text: JSON.stringify(job, null, 2) }],
          };
        },
      );

      server.registerTool(
        "log_progress",
        {
          description:
            "Append a progress entry (step name, free-text note, optional screenshot URL) to the deal.",
          inputSchema: z.object({
            deal_id: z.string().uuid(),
            step: z
              .string()
              .min(1)
              .describe(
                "Short step label, e.g. 'started_contract', 'completed_sca', 'signing_package_built'.",
              ),
            note: z
              .string()
              .min(1)
              .describe("Free-text detail about what was just done."),
            screenshot_url: z
              .string()
              .url()
              .optional()
              .describe("Optional URL of a screenshot proving the step completed."),
          }),
        },
        async ({ deal_id, step, note, screenshot_url }) => {
          const result = await logProgressForAgent(auth.agentId, {
            deal_id,
            step,
            note,
            screenshot_url,
          });
          return { content: [{ type: "text", text: JSON.stringify(result) }] };
        },
      );
    },
    {
      capabilities: { tools: {} },
      serverInfo: { name: "Rio Group Virtual TC", version: "0.1.0" },
      verboseLogs: process.env.NODE_ENV !== "production",
    },
  );
}

export const maxDuration = 60;

async function wrapped(req: Request): Promise<Response> {
  const auth = await authenticateFromRequest(req);
  if (!auth) {
    return new Response(
      JSON.stringify({
        error:
          "Unauthorized. Pass your connector token as ?token= in the URL, or as an 'Authorization: Bearer' header. Contact Rio if your token isn't working.",
      }),
      { status: 401, headers: { "content-type": "application/json" } },
    );
  }
  const handler = buildHandlerForAgent(auth);
  return handler(req);
}

export { wrapped as GET, wrapped as POST, wrapped as DELETE };
