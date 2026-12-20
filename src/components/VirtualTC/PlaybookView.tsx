"use client";

import { useEffect, useState } from "react";
import type { Playbook, PlaybookRule, PlaybookCondition } from "@/lib/server/vtc-types";

/**
 * Admin playbook view. Fetches from /api/vtc/playbook — the playbook content
 * never ships in the client JS bundle.
 */
export default function PlaybookView() {
  const [state, setState] = useState<{
    loading: boolean;
    error?: string;
    playbook?: Playbook;
    hardRules?: readonly string[];
  }>({ loading: true });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/vtc/playbook", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setState({ loading: false, playbook: data.playbook, hardRules: data.hardRules });
        }
      } catch (err) {
        if (!cancelled) setState({ loading: false, error: (err as Error).message });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (state.loading) return <div style={{ padding: "32px", textAlign: "center", color: "#9B9B9B", fontSize: "0.875rem" }}>Loading playbook…</div>;
  if (state.error) return <div style={{ padding: "12px 14px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", fontSize: "0.8125rem", color: "#991B1B" }}>Failed to load playbook: {state.error}</div>;
  if (!state.playbook) return null;

  const { playbook, hardRules = [] } = state;

  // Group rules by top-level section
  const sections: Record<string, PlaybookRule[]> = {};
  for (const rule of playbook.rules) {
    const top = rule.section.split(".")[0];
    (sections[top] ||= []).push(rule);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div style={{ padding: "12px 14px", background: "#FEF3C7", border: "1px solid #FDE68A", borderRadius: "8px", fontSize: "0.75rem", color: "#92400E" }}>
        Admin-only. Playbook content is served server-side and not bundled into the public JS. Phase 3 lets Rio/Aime edit rules here directly.
      </div>

      <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", fontSize: "0.75rem", color: "#4B4B4B" }}>
        <div><strong>Version:</strong> {playbook.version}</div>
        <div><strong>Updated:</strong> {playbook.updatedAt}</div>
        <div><strong>Total rules:</strong> {playbook.rules.length}</div>
      </div>

      {/* Hard rules — always returned with every MCP job */}
      <div style={{ border: "2px solid #C8202A", background: "#FEF2F2", borderRadius: "10px", padding: "16px" }}>
        <div style={{ fontSize: "0.6875rem", fontWeight: 700, color: "#C8202A", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "10px" }}>
          Hard rules — Claude must follow these on every job
        </div>
        <ol style={{ margin: 0, paddingLeft: "20px", fontSize: "0.8125rem", color: "#111", lineHeight: 1.7 }}>
          {hardRules.map((r, i) => <li key={i}>{r}</li>)}
        </ol>
      </div>

      {/* Per-section rules */}
      {Object.entries(sections).map(([section, rules]) => (
        <div key={section} style={{ border: "1px solid #E8E8E8", borderRadius: "10px", overflow: "hidden" }}>
          <div style={{ padding: "10px 14px", background: "#FAF8F3", borderBottom: "1px solid #ECE8E1", fontSize: "0.75rem", fontWeight: 700, color: "#111", letterSpacing: "0.04em" }}>
            {section.toUpperCase()}
          </div>
          <div>
            {rules.map((r) => (
              <RuleCard key={r.id} rule={r} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function RuleCard({ rule }: { rule: PlaybookRule }) {
  return (
    <div style={{ padding: "12px 14px", borderBottom: "1px solid #ECE8E1" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: "10px", flexWrap: "wrap", marginBottom: "6px" }}>
        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#111" }}>{rule.id}</span>
        <span style={{ fontSize: "0.6875rem", color: "#9B9B9B" }}>when: {describeCondition(rule.applies)}</span>
      </div>
      <ol style={{ margin: "6px 0 0", paddingLeft: "20px", fontSize: "0.8125rem", color: "#333", lineHeight: 1.6 }}>
        {rule.instructions.map((ins, i) => <li key={i}>{ins}</li>)}
      </ol>
      {rule.notes && <div style={{ marginTop: "6px", fontSize: "0.6875rem", color: "#9B9B9B", fontStyle: "italic" }}>Note: {rule.notes}</div>}
    </div>
  );
}

function describeCondition(c: PlaybookCondition): string {
  switch (c.kind) {
    case "always": return "always applies";
    case "financing": return `financing ∈ {${c.values.join(", ")}}`;
    case "ageRestricted55Plus": return `age-restricted 55+ = ${c.value}`;
    case "addendaHoa": return `HOA addendum = ${c.value}`;
    case "addendaSolar": return `solar addendum = ${c.value}`;
    case "solarType": return `solar type ∈ {${c.values.join(", ")}}`;
    case "addendaLeadPaint": return `lead-based paint = ${c.value}`;
    case "addendaBuyerContingency": return `buyer contingency = ${c.value}`;
    case "all": return `all of (${c.of.map(describeCondition).join(" AND ")})`;
    case "any": return `any of (${c.of.map(describeCondition).join(" OR ")})`;
  }
}
