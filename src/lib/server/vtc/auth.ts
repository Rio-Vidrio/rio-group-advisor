import "server-only";
import { createHash, randomBytes } from "crypto";
import { eq, and, isNull } from "drizzle-orm";
import { db, schema } from "../db";

/**
 * MCP connector token authentication.
 *
 * Tokens are long random strings issued per agent. We never store them in
 * plaintext — only a SHA-256 hash lives in the DB. Agents paste the token
 * into Claude in Chrome's custom-connector URL as ?token=....
 *
 * A token is valid only when:
 *   - its hash matches a row in connector_tokens with revoked_at IS NULL
 *   - the owning agent has is_active = true
 *
 * Deactivating an agent therefore kills every connector they own.
 */

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function extractTokenFromRequest(req: Request): string | null {
  const url = new URL(req.url);
  const q = url.searchParams.get("token");
  if (q) return q.trim();
  const auth = req.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  return null;
}

export type AuthContext = {
  agentId: string;
  agentEmail: string;
  agentName: string;
  isAdmin: boolean;
  tokenId: string;
};

export async function authenticateFromRequest(req: Request): Promise<AuthContext | null> {
  const raw = extractTokenFromRequest(req);
  if (!raw) return null;
  const hash = hashToken(raw);

  const rows = await db
    .select({
      agentId: schema.agents.id,
      agentEmail: schema.agents.email,
      agentName: schema.agents.name,
      isAdmin: schema.agents.isAdmin,
      isActive: schema.agents.isActive,
      tokenId: schema.connectorTokens.id,
    })
    .from(schema.connectorTokens)
    .innerJoin(schema.agents, eq(schema.agents.id, schema.connectorTokens.agentId))
    .where(
      and(
        eq(schema.connectorTokens.tokenHash, hash),
        isNull(schema.connectorTokens.revokedAt),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row || !row.isActive) return null;

  // Update lastUsedAt but don't block on it.
  void db
    .update(schema.connectorTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(schema.connectorTokens.id, row.tokenId))
    .catch(() => {});

  return {
    agentId: row.agentId,
    agentEmail: row.agentEmail,
    agentName: row.agentName,
    isAdmin: row.isAdmin,
    tokenId: row.tokenId,
  };
}

/**
 * Generate a new raw token. Return the raw token (shown to the user once)
 * and the hash to store.
 */
export function generateToken(): { raw: string; hash: string; prefix: string } {
  // 32 bytes of randomness → 64 hex chars. Prefix with "rvtc_" for easy spotting.
  const bytes = randomBytes(32).toString("hex");
  const raw = `rvtc_${bytes}`;
  return { raw, hash: hashToken(raw), prefix: raw.slice(0, 13) };
}
