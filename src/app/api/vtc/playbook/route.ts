import { NextResponse } from "next/server";
import { PLAYBOOK, HARD_RULES } from "@/lib/server/playbook";

/**
 * Serve the Playbook to the admin UI.
 *
 * Runs only on the server, so the playbook content never ends up in the
 * client bundle. The outer password gate is this endpoint's current access
 * control. Phase 2 (agent auth) replaces that with a proper admin role
 * check — see TODO below.
 */
export async function GET(_req: Request) {
  // TODO(phase-2): require session.user.role === "admin" via NextAuth.
  // For now the password gate at the app shell is the only barrier, so
  // anyone inside the app can see the playbook. The payload still never
  // ships in the client JS bundle — this route sends it fresh per request.
  void _req;
  return NextResponse.json({
    playbook: PLAYBOOK,
    hardRules: HARD_RULES,
  });
}
