import "server-only";
import type { Playbook } from "./vtc-types";

/**
 * Virtual TC — Playbook
 *
 * SERVER ONLY. Importing this file from a client component will fail at build
 * time (see the "server-only" import above). The playbook content is Rio
 * Group / AZ & Associates IP and must never ship in client JS.
 *
 * Served to:
 *   - The admin Playbook editor (API route, admin-only).
 *   - The MCP connector's get_offer_job tool, which filters this to only the
 *     rules that apply to a specific deal before returning instructions to
 *     the agent's Claude.
 *
 * To update rules: edit here (Phase 1) or via the admin UI once the DB is
 * live (Phase 3).
 */

export const PLAYBOOK: Playbook = {
  version: 1,
  updatedAt: "2026-12-18",
  rules: [
    // ─── Transaction / core ──────────────────────────────────────────────
    {
      id: "transaction.core",
      section: "transaction",
      applies: { kind: "always" },
      instructions: [
        "Open TransactionDesk Classic (not the new TransactionDesk experience).",
        "Start a new transaction from the template 'A. Z. & Associates Buyer'.",
        "Set the agent role to 'Buyers Agent'.",
        "Name the transaction 'ADDRESS - BuyerLast' using the property address and the first buyer's last name.",
      ],
    },

    // ─── Title / escrow ──────────────────────────────────────────────────
    {
      id: "title.landmark",
      section: "title",
      applies: { kind: "always" },
      instructions: [
        "Set title/escrow to Landmark Exclusive Title.",
        "Escrow officer: Liza Vasquez.",
        "Email: Liza.Vasquez@ltaz.com.",
        "Address: 2720 E Camelback Rd Bldg E Ste 100, Phoenix AZ 85016.",
        "Phone: 602-775-5990.",
      ],
    },

    // ─── Contract defaults ────────────────────────────────────────────────
    {
      id: "contract.appraisal_fee",
      section: "contract",
      applies: { kind: "always" },
      instructions: ["Appraisal fee: Buyer."],
    },
    {
      id: "contract.sewer_septic",
      section: "contract",
      applies: { kind: "always" },
      instructions: [
        "Sewer vs septic: take the value from the MLS 'Sewer' field. Do not guess.",
      ],
    },
    {
      id: "contract.personal_property",
      section: "contract",
      applies: { kind: "always" },
      instructions: [
        "Personal property included: fridge, washer, dryer — mark 'Existing' only if shown in the MLS listing or MLS photos.",
      ],
    },

    // ─── Financing — Cash ────────────────────────────────────────────────
    {
      id: "financing.cash",
      section: "financing",
      applies: { kind: "financing", values: ["cash"] },
      instructions: [
        "Line 12: 'Balance of Purchase Price in cash, payable at COE'.",
        "Check 2h ('Cash') in the financing section.",
        "Appraisal cost: Buyer (cash buyers still pay appraisal when ordered).",
      ],
    },

    // ─── Agency ──────────────────────────────────────────────────────────
    {
      id: "agency.buyer_side",
      section: "agency",
      applies: { kind: "always" },
      instructions: [
        "Agency: Buyer side is checked.",
        "9b: confirm the Seller selection for the listing side.",
      ],
    },

    // ─── Lead-based paint (auto by year built) ───────────────────────────
    {
      id: "lead_paint.post_1978",
      section: "addenda.lead_paint",
      applies: { kind: "addendaLeadPaint", value: false },
      instructions: [
        "Year-built is 1978 or later: delete the pre-1978 initial fields.",
        "Keep the 1978-or-later initial fields.",
      ],
      notes: "The addendaLeadPaint flag is true when the home is pre-1978.",
    },
    {
      id: "lead_paint.pre_1978",
      section: "addenda.lead_paint",
      applies: { kind: "addendaLeadPaint", value: true },
      instructions: [
        "Year-built is pre-1978: keep the Lead-Based Paint Disclosure addendum.",
        "Fill the pre-1978 initial fields; delete the 1978-or-later initial fields.",
      ],
    },

    // ─── Solar ───────────────────────────────────────────────────────────
    {
      id: "solar.seller_owned",
      section: "addenda.solar",
      applies: {
        kind: "all",
        of: [
          { kind: "addendaSolar", value: true },
          { kind: "solarType", values: ["seller_owned"] },
        ],
      },
      instructions: [
        "Fill Section 1 (seller-owned solar).",
        "Delete Section 2 initials (do not initial anything in Section 2).",
        "Line 67: transfer fees paid by Buyer.",
      ],
    },
    {
      id: "solar.leased_or_financed",
      section: "addenda.solar",
      applies: {
        kind: "all",
        of: [
          { kind: "addendaSolar", value: true },
          { kind: "solarType", values: ["leased", "financed"] },
        ],
      },
      instructions: [
        "Fill Section 2 (solar lease/loan).",
        "Line 67: transfer fees paid by Buyer.",
      ],
    },

    // ─── HOA addendum ────────────────────────────────────────────────────
    {
      id: "hoa.addendum",
      section: "addenda.hoa",
      applies: { kind: "addendaHoa", value: true },
      instructions: [
        "Page 1 fields: pull from MLS — HOA name, management company, phone, dues, master HOA, and all fees.",
        "Buyer section: dated today (date of signing).",
        "Additional terms per the deal's fee split. Default verbiage when the standard split applies: 'Notwithstanding line 79, Seller shall pay all Prepaid HOA Dues. Seller to pay all Transfer Fees, Capital Improvement Fees, and Other Fees.'",
        "If the deal specifies a custom split (e.g. 50/50 on capital improvements), use the custom verbiage from the deal's hoaCustomSplitNote field instead of the default.",
      ],
    },

    // ─── Seller Contribution Addendum (SCA) ──────────────────────────────
    {
      id: "sca",
      section: "addenda.sca",
      applies: { kind: "always" },
      instructions: [
        "Origination: Buyer.",
        "Date: today.",
        "Contract type: Sale.",
        "Amount: SCA % of purchase price.",
        "Authentisign: place buyer signature + date fields on line 27.",
        "Authentisign: place an X on the 'Buyer' box.",
      ],
    },

    // ─── Buyer-Broker Agreement (BBA) ────────────────────────────────────
    {
      id: "bba",
      section: "bba",
      applies: { kind: "always" },
      instructions: [
        "Dates: today through today + 6 months.",
        "Property type: Residential.",
        "Area: 'Arizona, US'.",
        "Compensation: equals the deal's BBA % of purchase price.",
        "If BBA % > SCA %, the difference is a buyer-paid closing cost. No admin flag required — this is a normal outcome.",
      ],
    },

    // ─── A.Z. & Associates Agency Broker Addendum (ABA) ──────────────────
    {
      id: "aba.az_associates",
      section: "aba",
      applies: { kind: "always" },
      instructions: [
        "Buyer name(s): fill exactly as on the prequal.",
        "Authentisign: place signature + date fields by hand (template coordinates are not reliable).",
      ],
    },

    // ─── Market Conditions Advisory ──────────────────────────────────────
    {
      id: "market_conditions",
      section: "market_conditions",
      applies: { kind: "always" },
      instructions: [
        "Authentisign: place buyer signature, date, and printed-name fields by hand.",
      ],
    },

    // ─── Buyer Contingency Addendum (07/2023) ────────────────────────────
    {
      id: "buyer_contingency",
      section: "addenda.buyer_contingency",
      applies: { kind: "addendaBuyerContingency", value: true },
      instructions: [
        "Use Buyer Contingency Addendum (07/2023 version).",
        "Fill Section 1 — the buyer has a home under contract.",
        "Enter the buyer's current property address (from buyerContingencyPropertyAddress on the deal).",
        "Set the close-by date based on the deal timeline.",
        "Required documents provided: Purchase Contract + BINSR. These act as proof-of-funds for the contingency.",
      ],
    },

    // ─── Signing package ─────────────────────────────────────────────────
    {
      id: "signing.package_order",
      section: "signing",
      applies: { kind: "always" },
      instructions: [
        "Build the Authentisign signing package in this order:",
        "1. Contract",
        "2. BBA",
        "3. Agency Disclosure",
        "4. SCA",
        "5. Market Conditions",
        "6. Solar (only if the deal has a solar addendum)",
        "7. HOA (only if the deal has an HOA addendum)",
        "8. ABA",
        "9. Buyer Contingency (only if applicable)",
        "10. Prequal / Proof-of-Funds",
        "Signers: exactly the buyers listed on the prequal, matching their full legal names.",
      ],
    },

    // ─── Listing agent email ─────────────────────────────────────────────
    {
      id: "listing_email",
      section: "listing_email",
      applies: { kind: "always" },
      instructions: [
        "Create a Gmail DRAFT (never send automatically).",
        "Subject: 'Offer: ADDRESS | PRICE(K) | CONCESSIONS(K) Concessions | SCA% SCA'",
        "Example: 'Offer: 13665 W Antelope Dr | 320K | 0K Concessions | 3% SCA'",
        "Body: short thank-you + bullet summary of key terms (price, EM, concessions, SCA %, BBA %, COE, inspection, addenda).",
        "Attachments: the signed PDFs from the Authentisign 'Signing complete' email, PLUS the prequal/POF. Do NOT attach the BBA.",
      ],
    },

    // ─── Counter offers ──────────────────────────────────────────────────
    {
      id: "counter_offers",
      section: "counters",
      applies: { kind: "always" },
      instructions: [
        "Use AAR Counter Offer #N (N = the next counter number in this transaction).",
        "Origination: Buyer.",
        "Always include the other side's prior counter with 'RESPONSE' checked and buyer signatures on it.",
        "Re-attach any addenda that are still needed (SCA, HOA, Solar, Buyer Contingency, ABA) — Authentisign does not carry them across counters automatically.",
      ],
    },
  ],
};

/**
 * Filter the playbook to only the rules that apply to a given deal.
 * This is what MCP's get_offer_job returns so Claude only sees the
 * relevant instructions, not the whole playbook.
 */
export function rulesForDeal(deal: {
  intake: Pick<
    import("./vtc-types").DealIntake,
    | "financing"
    | "ageRestricted55Plus"
    | "addendaHoa"
    | "addendaSolar"
    | "solarType"
    | "addendaLeadPaint"
    | "addendaBuyerContingency"
  >;
}): import("./vtc-types").PlaybookRule[] {
  const intake = deal.intake;
  const matches = (cond: import("./vtc-types").PlaybookCondition): boolean => {
    switch (cond.kind) {
      case "always": return true;
      case "financing": return cond.values.includes(intake.financing);
      case "ageRestricted55Plus": return intake.ageRestricted55Plus === cond.value;
      case "addendaHoa": return intake.addendaHoa === cond.value;
      case "addendaSolar": return intake.addendaSolar === cond.value;
      case "solarType": return cond.values.includes(intake.solarType);
      case "addendaLeadPaint": return intake.addendaLeadPaint === cond.value;
      case "addendaBuyerContingency": return intake.addendaBuyerContingency === cond.value;
      case "all": return cond.of.every(matches);
      case "any": return cond.of.some(matches);
    }
  };
  return PLAYBOOK.rules.filter((r) => matches(r.applies));
}

/**
 * Hard rules — returned with every MCP job. Claude MUST follow these
 * regardless of the per-deal instructions above.
 */
export const HARD_RULES: readonly string[] = [
  "Never click Send in Authentisign unless check_approval returns Approved.",
  "Never send email to the listing agent; only create a Gmail draft.",
  "Never enter passwords; the agent logs in themselves.",
  "Fill every applicable checkbox; never leave one blank.",
  "Never add text to Section 8 of the contract except admin-approved special instructions.",
];
