"use client";

import { DEAL_STATUS_LABELS } from "@/lib/server/vtc-types";

export default function MyDeals() {
  // Phase 1: no DB yet, so this is a static preview of the status flow.
  const statuses = Object.keys(DEAL_STATUS_LABELS) as (keyof typeof DEAL_STATUS_LABELS)[];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <p style={{ fontSize: "0.875rem", color: "#4B4B4B", margin: 0 }}>
        Deals you&apos;ve submitted will show up here, each with a status chip that tracks progress end-to-end.
      </p>

      <div style={{ padding: "18px", background: "#FAF8F3", border: "1px solid #ECE8E1", borderRadius: "10px" }}>
        <div style={{ fontSize: "0.6875rem", fontWeight: 700, color: "#C8202A", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "12px" }}>Status flow</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {statuses.map((s, i) => (
            <div key={s} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ padding: "4px 10px", borderRadius: "999px", background: "#FFFFFF", border: "1px solid #E8E8E8", fontSize: "0.75rem", color: "#111", fontWeight: 500 }}>
                {DEAL_STATUS_LABELS[s]}
              </span>
              {i < statuses.length - 1 && <span style={{ color: "#C8C8C8", fontSize: "0.75rem" }}>›</span>}
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: "32px 20px", textAlign: "center", color: "#9B9B9B", fontSize: "0.875rem", border: "1px dashed #E8E8E8", borderRadius: "10px" }}>
        No deals yet.
        <div style={{ fontSize: "0.75rem", marginTop: "6px" }}>
          Phase 2 wires this to Postgres — drafts become real deals once you sign in with your agent email.
        </div>
      </div>
    </div>
  );
}
