"use client";

import { useState } from "react";
import NewOffer from "./NewOffer";
import MyDeals from "./MyDeals";
import AdminReview from "./AdminReview";
import AgentSetup from "./AgentSetup";
import PlaybookView from "./PlaybookView";

/**
 * Virtual TC — Rio Group Virtual Transaction Coordinator.
 *
 * Phase 1 scaffolding: tab shell with sub-views. Intake data is held in
 * component state only (no DB persistence yet). The Playbook view fetches
 * from /api/vtc/playbook — the playbook itself never ships in client JS.
 *
 * Phase 2 wires NextAuth + Postgres; Phase 2.5 wires the MCP connector so
 * agents can test end-to-end with Claude in Chrome. See the plan doc in
 * src/components/VirtualTC/plan.md (follows).
 */

type SubView = "new_offer" | "my_deals" | "admin_review" | "agent_setup" | "playbook";

const SUB_VIEWS: { id: SubView; label: string; adminOnly?: boolean }[] = [
  { id: "new_offer", label: "New Offer" },
  { id: "my_deals", label: "My Deals" },
  { id: "admin_review", label: "Admin Review", adminOnly: true },
  { id: "agent_setup", label: "Agent Setup" },
  { id: "playbook", label: "Playbook", adminOnly: true },
];

export default function VirtualTC() {
  const [sub, setSub] = useState<SubView>("new_offer");

  return (
    <div style={{ background: "#FFFFFF", borderRadius: "16px", border: "1px solid #E8E8E8", boxShadow: "0 2px 12px rgba(0,0,0,0.06)", padding: "28px" }}>
      {/* Header */}
      <div style={{ marginBottom: "20px" }}>
        <h2 style={{ fontSize: "1.375rem", fontWeight: 700, color: "#111111", margin: 0, fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif" }}>
          Rio Group Virtual Transaction Coordinator
        </h2>
        <p style={{ margin: "4px 0 0", fontSize: "0.8125rem", color: "#6B6B6B" }}>
          Enter offer details — Claude writes the contract in your TransactionDesk.
        </p>
      </div>

      {/* Sub-view pills */}
      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "24px", borderBottom: "1px solid #ECE8E1", paddingBottom: "4px" }}>
        {SUB_VIEWS.map((v) => {
          const isActive = sub === v.id;
          return (
            <button
              key={v.id}
              onClick={() => setSub(v.id)}
              style={{
                position: "relative",
                padding: "10px 16px",
                fontSize: "0.8125rem",
                fontWeight: isActive ? 600 : 500,
                letterSpacing: "0.02em",
                border: "none",
                background: "transparent",
                color: isActive ? "#1A1A1A" : "#8A857C",
                cursor: "pointer",
                marginBottom: "-1px",
              }}
            >
              {v.label}
              {v.adminOnly && (
                <span style={{ marginLeft: "6px", fontSize: "0.5625rem", padding: "1px 6px", borderRadius: "4px", background: "#F7F6F4", color: "#9B9B9B", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  Admin
                </span>
              )}
              {isActive && (
                <span aria-hidden="true" style={{ position: "absolute", left: "16px", right: "16px", bottom: 0, height: "2px", background: "#C8202A" }} />
              )}
            </button>
          );
        })}
      </div>

      {/* Phase banner */}
      <div style={{ marginBottom: "20px", padding: "10px 14px", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: "8px", fontSize: "0.75rem", color: "#92400E", lineHeight: 1.5 }}>
        <strong>Phase 1 scaffolding.</strong> Intake and sub-view skeleton. Deal persistence, agent sign-in, and the MCP connector that drives Claude land in Phase 2 and the vertical-slice phase. See the setup checklist for the DNS + Vercel steps you need to do.
      </div>

      {/* Sub-view body */}
      {sub === "new_offer" && <NewOffer />}
      {sub === "my_deals" && <MyDeals />}
      {sub === "admin_review" && <AdminReview />}
      {sub === "agent_setup" && <AgentSetup />}
      {sub === "playbook" && <PlaybookView />}
    </div>
  );
}
