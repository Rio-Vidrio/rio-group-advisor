"use client";

export default function AdminReview() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div style={{ padding: "12px 14px", background: "#FEF3C7", border: "1px solid #FDE68A", borderRadius: "8px", fontSize: "0.75rem", color: "#92400E" }}>
        Admin-only. Rio and Aime review every submitted deal here before Claude can send.
      </div>

      <p style={{ fontSize: "0.875rem", color: "#4B4B4B", margin: 0, lineHeight: 1.6 }}>
        What this view does once the database is live:
      </p>

      <ul style={{ margin: 0, paddingLeft: "20px", fontSize: "0.8125rem", color: "#333", lineHeight: 1.7 }}>
        <li>Shows every deal currently in <strong>Submitted</strong> or <strong>In Review</strong> status.</li>
        <li>For each deal: the terms summary, Claude&apos;s step-by-step progress log, and screenshots Claude uploaded from TransactionDesk and Authentisign.</li>
        <li>Two buttons: <strong>Approve to Send</strong> (clears Claude to click Send in Authentisign) and <strong>Request Changes</strong> (opens a notes box, kicks the deal back to the agent).</li>
        <li>Email notifications fire automatically on both actions — agent gets a digest of changes requested, or the all-clear.</li>
      </ul>

      <div style={{ padding: "32px 20px", textAlign: "center", color: "#9B9B9B", fontSize: "0.875rem", border: "1px dashed #E8E8E8", borderRadius: "10px" }}>
        Empty queue — admin review wiring arrives in Phase 3 after the DB + agent auth are in.
      </div>
    </div>
  );
}
