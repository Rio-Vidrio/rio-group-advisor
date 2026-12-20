"use client";

import { useEffect, useState } from "react";

const CONNECTOR_URL_TEMPLATE = (origin: string, token: string) =>
  `${origin}/api/mcp?token=${token}`;

const TEXT_TO_AGENTS = `Rio Group Virtual TC — one-time setup:

1. Install the Claude in Chrome extension: https://claude.com/chrome
2. In Claude in Chrome → Settings → MCP Connectors → Add Custom Connector.
3. Name: Rio Group VTC. URL: <your personal connector URL — Rio will send it>.
4. Keep TransactionDesk and Authentisign logged in in Chrome.
5. When you've entered a deal in rio-group-advisor-prod.vercel.app → Virtual TC, say to Claude: "Write my offer for deal #<id>."`;

export default function AgentSetup() {
  const [origin, setOrigin] = useState("https://rio-group-advisor-prod.vercel.app");
  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);
  const placeholderUrl = CONNECTOR_URL_TEMPLATE(origin, "AGENT_TOKEN_HERE");
  const [copied, setCopied] = useState<"url" | "text" | null>(null);
  const copy = (value: string, which: "url" | "text") => {
    void navigator.clipboard?.writeText(value);
    setCopied(which);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <p style={{ fontSize: "0.875rem", color: "#4B4B4B", margin: 0, lineHeight: 1.6 }}>
        One-time setup for each agent. The connector lets your own Claude account read your deals and drive the offer forms in <em>your</em> TransactionDesk and Authentisign — Rio Group never logs in on your behalf.
      </p>

      {/* Steps */}
      <ol style={{ margin: 0, padding: 0, listStyle: "none", counterReset: "step" }}>
        {[
          <>Install <strong>Claude in Chrome</strong> (<a href="https://claude.com/chrome" target="_blank" rel="noreferrer" style={{ color: "#C8202A" }}>claude.com/chrome</a>) and sign in with your Claude account.</>,
          <>In Claude in Chrome: <strong>Settings → MCP Connectors → Add Custom Connector</strong>.</>,
          <>Name it <strong>Rio Group VTC</strong>. Paste your personal connector URL (below) as the <strong>Server URL</strong>.</>,
          <>Keep <strong>TransactionDesk</strong> and <strong>Authentisign</strong> signed in in the same Chrome. Claude never enters your password — it drives the forms through your live session.</>,
          <>Enter the deal here first (<strong>New Offer</strong> tab, submit to Rio), then tell Claude: <em>&ldquo;Write my offer for deal #&lt;id&gt;.&rdquo;</em></>,
        ].map((step, i) => (
          <li key={i} style={{ display: "flex", gap: "14px", padding: "12px 0", borderBottom: "1px solid #ECE8E1" }}>
            <span style={{ flexShrink: 0, width: "28px", height: "28px", borderRadius: "50%", background: "#C8202A", color: "#FFFFFF", fontSize: "0.75rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
            <div style={{ fontSize: "0.875rem", color: "#333", lineHeight: 1.6, paddingTop: "3px" }}>{step}</div>
          </li>
        ))}
      </ol>

      {/* Personal connector URL */}
      <div>
        <div style={{ fontSize: "0.6875rem", fontWeight: 700, color: "#C8202A", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "8px" }}>Your personal connector URL</div>
        <div style={{ display: "flex", gap: "8px", alignItems: "stretch" }}>
          <input
            readOnly
            value={placeholderUrl}
            style={{ flex: 1, padding: "10px 12px", borderRadius: "8px", border: "1px solid #E8E8E8", fontSize: "0.8125rem", color: "#4B4B4B", fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace", background: "#FAF8F3" }}
          />
          <button
            onClick={() => copy(placeholderUrl, "url")}
            style={{ padding: "0 14px", borderRadius: "8px", background: "#C8202A", color: "#FFFFFF", border: "none", fontSize: "0.8125rem", fontWeight: 600, cursor: "pointer" }}
          >
            {copied === "url" ? "✓ Copied" : "Copy URL"}
          </button>
        </div>
        <div style={{ marginTop: "6px", fontSize: "0.6875rem", color: "#9B9B9B", lineHeight: 1.5 }}>
          Placeholder for Phase 1. Once Rio enables your agent in Phase 2, this swaps to your real, revocable token. Deactivating your agent kills the connector immediately.
        </div>
      </div>

      {/* Copy-paste text for Rio */}
      <div>
        <div style={{ fontSize: "0.6875rem", fontWeight: 700, color: "#C8202A", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "8px" }}>5-step text to send to your agents</div>
        <textarea
          readOnly
          value={TEXT_TO_AGENTS}
          rows={8}
          style={{ width: "100%", padding: "12px 14px", borderRadius: "8px", border: "1px solid #E8E8E8", fontSize: "0.8125rem", color: "#333", background: "#FAF8F3", fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace", resize: "vertical", boxSizing: "border-box" }}
        />
        <button
          onClick={() => copy(TEXT_TO_AGENTS, "text")}
          style={{ marginTop: "8px", padding: "8px 14px", borderRadius: "8px", background: "#111", color: "#FFFFFF", border: "none", fontSize: "0.8125rem", fontWeight: 600, cursor: "pointer" }}
        >
          {copied === "text" ? "✓ Copied" : "Copy agent text"}
        </button>
      </div>
    </div>
  );
}
