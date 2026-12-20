"use client";

import { useState } from "react";
import type { Buyer, DealIntake, Financing, SolarType, EarnestMoneyForm } from "@/lib/server/vtc-types";

/**
 * New Offer intake form. Phase 1: writes to localStorage so you can see the
 * full UX. Phase 2 posts to /api/vtc/deals and persists to Postgres.
 */

const LOCAL_KEY = "rio-vtc-new-offer-draft";

// Default COE = today + 30 days. If weekend, use prior Friday.
function defaultCoe(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  const wd = d.getDay(); // 0 Sun, 6 Sat
  if (wd === 0) d.setDate(d.getDate() - 2); // Sunday → Friday
  if (wd === 6) d.setDate(d.getDate() - 1); // Saturday → Friday
  return d.toISOString().slice(0, 10);
}

// If the offer is being written Friday/Sat/Sun, default response time to 48h.
function defaultResponseHours(): number {
  const today = new Date().getDay();
  return today === 5 || today === 6 || today === 0 ? 48 : 24;
}

const EMPTY: DealIntake = {
  propertyAddress: "",
  mlsNumber: "",
  buyers: [{ fullLegalName: "", email: "" }],
  ageRestricted55Plus: false,
  financing: "conventional",
  loanAmount: 0,
  lenderName: "",
  prequalFileName: undefined,
  price: 0,
  earnestMoneyAmount: 0,
  earnestMoneyPct: 1,
  earnestMoneyForm: "personal_check",
  concessionsDollars: 0,
  scaPct: 3,
  bbaPct: 3,
  coeDate: defaultCoe(),
  inspectionPeriodDays: 10,
  responseTimeHours: defaultResponseHours(),
  addendaHoa: false,
  addendaBuyerContingency: false,
  buyerContingencyPropertyAddress: "",
  addendaSolar: false,
  solarType: "none",
  addendaLeadPaint: false,
  addendaLeadPaintReason: "",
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

export default function NewOffer() {
  const [d, setD] = useState<DealIntake>(() => {
    if (typeof window === "undefined") return EMPTY;
    try {
      const raw = window.localStorage.getItem(LOCAL_KEY);
      if (raw) return { ...EMPTY, ...JSON.parse(raw) };
    } catch { /* ignore */ }
    return EMPTY;
  });
  const [saved, setSaved] = useState(false);

  const update = <K extends keyof DealIntake>(key: K, value: DealIntake[K]) =>
    setD((prev) => ({ ...prev, [key]: value }));

  const updateBuyer = (i: number, patch: Partial<Buyer>) =>
    setD((prev) => ({ ...prev, buyers: prev.buyers.map((b, j) => (j === i ? { ...b, ...patch } : b)) }));
  const addBuyer = () => setD((prev) => ({ ...prev, buyers: [...prev.buyers, { fullLegalName: "", email: "" }] }));
  const removeBuyer = (i: number) =>
    setD((prev) => ({ ...prev, buyers: prev.buyers.length > 1 ? prev.buyers.filter((_, j) => j !== i) : prev.buyers }));

  const saveDraft = () => {
    try { window.localStorage.setItem(LOCAL_KEY, JSON.stringify(d)); } catch { /* ignore */ }
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  const specialFlagged = d.specialInstructions.trim().length > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
      {/* Property */}
      <Section title="Property">
        <Row>
          <Field label="Property address">
            <input type="text" value={d.propertyAddress} onChange={(e) => update("propertyAddress", e.target.value)} placeholder="13665 W Antelope Dr, Sun City West 85375" style={input} />
          </Field>
          <Field label="MLS #">
            <input type="text" value={d.mlsNumber} onChange={(e) => update("mlsNumber", e.target.value)} placeholder="e.g. 6823941" style={input} />
            <Note>Claude pulls the listing details from this MLS number during execution.</Note>
          </Field>
        </Row>
      </Section>

      {/* Buyers */}
      <Section title="Buyer(s)">
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {d.buyers.map((b, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: "10px", alignItems: "end" }}>
              <Field label={`Buyer ${i + 1} — full legal name (exactly as on prequal)`}>
                <input type="text" value={b.fullLegalName} onChange={(e) => updateBuyer(i, { fullLegalName: e.target.value })} placeholder="John Q. Smith" style={input} />
              </Field>
              <Field label="Email">
                <input type="email" value={b.email} onChange={(e) => updateBuyer(i, { email: e.target.value })} placeholder="john@example.com" style={input} />
              </Field>
              {d.buyers.length > 1 && (
                <button onClick={() => removeBuyer(i)} style={removeBtn} aria-label={`Remove buyer ${i + 1}`}>Remove</button>
              )}
            </div>
          ))}
          <button onClick={addBuyer} style={addBtn}>+ Add buyer</button>
        </div>
        <ToggleRow label="55+ age-restricted community?" value={d.ageRestricted55Plus} onChange={(v) => update("ageRestricted55Plus", v)} />
      </Section>

      {/* Financing */}
      <Section title="Financing">
        <Row>
          <Field label="Type">
            <select value={d.financing} onChange={(e) => update("financing", e.target.value as Financing)} style={input}>
              <option value="cash">Cash</option>
              <option value="conventional">Conventional</option>
              <option value="fha">FHA</option>
              <option value="va">VA</option>
              <option value="other">Other</option>
            </select>
          </Field>
          <Field label="Loan amount ($)">
            <input type="number" value={d.loanAmount || ""} onChange={(e) => update("loanAmount", Number(e.target.value))} disabled={d.financing === "cash"} placeholder={d.financing === "cash" ? "N/A for cash" : "e.g. 440000"} style={input} />
          </Field>
          <Field label="Lender name">
            <input type="text" value={d.lenderName} onChange={(e) => update("lenderName", e.target.value)} disabled={d.financing === "cash"} placeholder={d.financing === "cash" ? "N/A for cash" : "e.g. Rocket Mortgage"} style={input} />
          </Field>
        </Row>
        <Field label="Prequal / Proof-of-funds upload">
          <input type="file" onChange={(e) => update("prequalFileName", e.target.files?.[0]?.name)} style={{ ...input, padding: "10px 12px" }} />
          {d.prequalFileName && <Note>Attached: {d.prequalFileName} <em>(stored with the deal in Phase 2)</em></Note>}
        </Field>
      </Section>

      {/* Deal terms */}
      <Section title="Deal terms">
        <Row>
          <Field label="Price ($)">
            <input type="number" value={d.price || ""} onChange={(e) => update("price", Number(e.target.value))} placeholder="e.g. 450000" style={input} />
          </Field>
          <Field label="Earnest money ($)">
            <input type="number" value={d.earnestMoneyAmount || ""} onChange={(e) => update("earnestMoneyAmount", Number(e.target.value))} placeholder="e.g. 4500" style={input} />
          </Field>
          <Field label="EM form">
            <select value={d.earnestMoneyForm} onChange={(e) => update("earnestMoneyForm", e.target.value as EarnestMoneyForm)} style={input}>
              <option value="personal_check">Personal check (deposited with escrow)</option>
              <option value="wire">Wire</option>
              <option value="other">Other</option>
            </select>
          </Field>
        </Row>
        <Row>
          <Field label="Seller concessions ($)">
            <input type="number" value={d.concessionsDollars || ""} onChange={(e) => update("concessionsDollars", Number(e.target.value))} placeholder="0" style={input} />
          </Field>
          <Field label="SCA %">
            <input type="number" step="0.25" value={d.scaPct || ""} onChange={(e) => update("scaPct", Number(e.target.value))} style={input} />
          </Field>
          <Field label="Buyer-Broker Agreement %">
            <input type="number" step="0.25" value={d.bbaPct || ""} onChange={(e) => update("bbaPct", Number(e.target.value))} style={input} />
            {d.bbaPct > d.scaPct && d.scaPct > 0 && (
              <Note>BBA &gt; SCA: the {(d.bbaPct - d.scaPct).toFixed(2)}% difference is a buyer-paid closing cost.</Note>
            )}
          </Field>
        </Row>
      </Section>

      {/* Dates */}
      <Section title="Dates">
        <Row>
          <Field label="COE date">
            <input type="date" value={d.coeDate} onChange={(e) => update("coeDate", e.target.value)} style={input} />
            <Note>Default: today + 30 days (prior Friday if the result lands on a weekend).</Note>
          </Field>
          <Field label="Inspection period (days)">
            <input type="number" value={d.inspectionPeriodDays || ""} onChange={(e) => update("inspectionPeriodDays", Number(e.target.value))} style={input} />
          </Field>
          <Field label="Response time (hours)">
            <input type="number" value={d.responseTimeHours || ""} onChange={(e) => update("responseTimeHours", Number(e.target.value))} style={input} />
            <Note>Default 24h, 48h if writing Friday / Saturday / Sunday.</Note>
          </Field>
        </Row>
      </Section>

      {/* Addenda */}
      <Section title="Addenda">
        <ToggleRow label="HOA addendum" value={d.addendaHoa} onChange={(v) => update("addendaHoa", v)} />
        {d.addendaHoa && (
          <div style={subSection}>
            <ToggleRow compact label="Seller pays transfer fees" value={d.hoaSellerPaysTransferFees} onChange={(v) => update("hoaSellerPaysTransferFees", v)} />
            <ToggleRow compact label="Seller pays capital improvement fees" value={d.hoaSellerPaysCapitalImprovementFees} onChange={(v) => update("hoaSellerPaysCapitalImprovementFees", v)} />
            <ToggleRow compact label="Seller pays other fees" value={d.hoaSellerPaysOtherFees} onChange={(v) => update("hoaSellerPaysOtherFees", v)} />
            <ToggleRow compact label="Seller pays prepaid HOA dues" value={d.hoaSellerPaysPrepaid} onChange={(v) => update("hoaSellerPaysPrepaid", v)} />
            <Field label="Custom split note (e.g. 50/50 capital improvement)">
              <input type="text" value={d.hoaCustomSplitNote} onChange={(e) => update("hoaCustomSplitNote", e.target.value)} style={input} />
            </Field>
          </div>
        )}

        <ToggleRow label="Buyer Contingency addendum" value={d.addendaBuyerContingency} onChange={(v) => update("addendaBuyerContingency", v)} />
        {d.addendaBuyerContingency && (
          <div style={subSection}>
            <Field label="Buyer's current property address (currently under contract)">
              <input type="text" value={d.buyerContingencyPropertyAddress} onChange={(e) => update("buyerContingencyPropertyAddress", e.target.value)} placeholder="e.g. 456 Oak St, Phoenix AZ" style={input} />
              <Note>Purchase Contract + BINSR serve as proof-of-funds for the contingency.</Note>
            </Field>
          </div>
        )}

        <ToggleRow label="Solar addendum" value={d.addendaSolar} onChange={(v) => update("addendaSolar", v)} />
        {d.addendaSolar && (
          <div style={subSection}>
            <Field label="Solar ownership">
              <select value={d.solarType} onChange={(e) => update("solarType", e.target.value as SolarType)} style={input}>
                <option value="none">—</option>
                <option value="seller_owned">Seller-owned</option>
                <option value="leased">Leased</option>
                <option value="financed">Financed</option>
              </select>
            </Field>
          </div>
        )}

        <ToggleRow label="Lead-based paint addendum (home built pre-1978)" value={d.addendaLeadPaint} onChange={(v) => update("addendaLeadPaint", v)} />

        <Field label="Other addenda (free text)">
          <textarea value={d.addendaOther} onChange={(e) => update("addendaOther", e.target.value)} rows={2} placeholder="e.g. Short-sale, Lender concession, Possession after close…" style={{ ...input, resize: "vertical" }} />
        </Field>
      </Section>

      {/* Home warranty */}
      <Section title="Home warranty">
        <Row>
          <Field label="Provider / plan">
            <input type="text" value={d.homeWarrantyProvider} onChange={(e) => update("homeWarrantyProvider", e.target.value)} style={input} />
          </Field>
          <Field label="Amount ($)">
            <input type="number" value={d.homeWarrantyAmount || ""} onChange={(e) => update("homeWarrantyAmount", Number(e.target.value))} style={input} />
          </Field>
          <Field label="Ordered by">
            <select value={d.homeWarrantyOrderedBy} onChange={(e) => update("homeWarrantyOrderedBy", e.target.value as "buyer" | "seller")} style={input}>
              <option value="buyer">Buyer</option>
              <option value="seller">Seller</option>
            </select>
          </Field>
          <Field label="Paid by">
            <select value={d.homeWarrantyPaidBy} onChange={(e) => update("homeWarrantyPaidBy", e.target.value as "buyer" | "seller")} style={input}>
              <option value="seller">Seller</option>
              <option value="buyer">Buyer</option>
            </select>
          </Field>
        </Row>
      </Section>

      {/* Special instructions */}
      <Section title="Special instructions">
        <Field label="Free text — anything specific to this offer">
          <textarea value={d.specialInstructions} onChange={(e) => update("specialInstructions", e.target.value)} rows={3} placeholder="e.g. Buyer requests pool heater stays…" style={{ ...input, resize: "vertical" }} />
        </Field>
        {specialFlagged && (
          <div style={{ marginTop: "8px", padding: "10px 12px", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: "6px", fontSize: "0.75rem", color: "#92400E" }}>
            Flagged for admin review. Claude will <strong>not</strong> add this to contract Section 8 until Rio/Aime approves the exact wording.
          </div>
        )}
      </Section>

      {/* Actions */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", paddingTop: "4px" }}>
        <button onClick={saveDraft} style={primaryBtn}>Save draft</button>
        <button disabled style={{ ...primaryBtn, background: "#F2C7CA", cursor: "not-allowed" }}>Submit to admin for review</button>
        {saved && <span style={{ alignSelf: "center", fontSize: "0.8125rem", color: "#166534", fontWeight: 600 }}>✓ Draft saved locally</span>}
      </div>
      <div style={{ fontSize: "0.6875rem", color: "#9B9B9B", lineHeight: 1.5 }}>
        Phase 1: drafts live in your browser only. Submit is wired in Phase 2 (database + admin review queue).
      </div>
    </div>
  );
}

/* ─── UI primitives ──────────────────────────────────────────────────── */

const input: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: "8px",
  border: "1px solid #E8E8E8",
  fontSize: "0.875rem",
  color: "#111",
  background: "#FFFFFF",
  outline: "none",
  boxSizing: "border-box" as const,
};

const primaryBtn: React.CSSProperties = {
  padding: "11px 20px",
  borderRadius: "8px",
  background: "#C8202A",
  color: "#FFFFFF",
  border: "none",
  fontSize: "0.875rem",
  fontWeight: 700,
  cursor: "pointer",
  letterSpacing: "0.03em",
};

const addBtn: React.CSSProperties = {
  alignSelf: "flex-start",
  padding: "8px 14px",
  borderRadius: "8px",
  background: "#FFFFFF",
  color: "#C8202A",
  border: "1.5px dashed #C8202A",
  fontSize: "0.8125rem",
  fontWeight: 600,
  cursor: "pointer",
};

const removeBtn: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: "6px",
  background: "#FFFFFF",
  color: "#6B6B6B",
  border: "1px solid #E8E8E8",
  fontSize: "0.75rem",
  fontWeight: 500,
  cursor: "pointer",
};

const subSection: React.CSSProperties = {
  marginLeft: "22px",
  marginTop: "6px",
  marginBottom: "4px",
  padding: "10px 14px",
  background: "#FAF8F3",
  borderRadius: "8px",
  border: "1px solid #ECE8E1",
  display: "flex",
  flexDirection: "column",
  gap: "8px",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 style={{ fontSize: "0.6875rem", fontWeight: 700, color: "#C8202A", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: "12px" }}>
        {title}
      </h3>
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>{children}</div>
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>{children}</div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
      <span style={{ fontSize: "0.6875rem", fontWeight: 600, color: "#4B4B4B", letterSpacing: "0.04em" }}>{label}</span>
      {children}
    </label>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <span style={{ fontSize: "0.6875rem", color: "#9B9B9B", lineHeight: 1.5 }}>{children}</span>;
}

function ToggleRow({ label, value, onChange, compact }: { label: string; value: boolean; onChange: (v: boolean) => void; compact?: boolean }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: "10px", padding: compact ? "4px 0" : "6px 0", cursor: "pointer" }}>
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} style={{ accentColor: "#C8202A", width: "16px", height: "16px" }} />
      <span style={{ fontSize: compact ? "0.75rem" : "0.8125rem", color: "#111", fontWeight: 500 }}>{label}</span>
    </label>
  );
}
