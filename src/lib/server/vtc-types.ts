/**
 * Virtual TC — shared types.
 *
 * Safe to import from both server and client code. Anything that references
 * the playbook itself (data, rules, Rio/Aime proprietary workflow) must stay
 * on the server only — see src/lib/server/playbook.ts.
 */

export type DealStatus =
  | "draft"
  | "submitted"
  | "ready_for_claude"
  | "forms_filled"
  | "in_review"
  | "approved_to_send"
  | "sent_to_buyers"
  | "buyers_signed"
  | "listing_email_drafted"
  | "done";

export const DEAL_STATUS_LABELS: Record<DealStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  ready_for_claude: "Ready for Claude",
  forms_filled: "Forms Filled",
  in_review: "In Review",
  approved_to_send: "Approved to Send",
  sent_to_buyers: "Sent to Buyers",
  buyers_signed: "Buyers Signed",
  listing_email_drafted: "Listing Email Drafted",
  done: "Done",
};

export type Financing = "cash" | "conventional" | "fha" | "va" | "other";

export type SolarType = "none" | "seller_owned" | "leased" | "financed";

export type EarnestMoneyForm = "personal_check" | "wire" | "other";

export type Buyer = {
  fullLegalName: string;
  email: string;
};

export type DealIntake = {
  // Property
  propertyAddress: string;
  mlsNumber: string;

  // Buyers
  buyers: Buyer[];
  ageRestricted55Plus: boolean;

  // Financing
  financing: Financing;
  loanAmount: number;
  lenderName: string;
  prequalFileName?: string;         // uploaded file reference (Phase 2 uses blob storage)

  // Deal terms
  price: number;
  earnestMoneyAmount: number;
  earnestMoneyPct?: number;          // if the agent entered a %; otherwise amount is canonical
  earnestMoneyForm: EarnestMoneyForm;

  concessionsDollars: number;
  scaPct: number;                    // Seller Contribution Addendum percentage
  bbaPct: number;                    // Buyer-Broker Agreement percentage

  // Dates
  coeDate: string;                   // ISO yyyy-mm-dd
  inspectionPeriodDays: number;      // default 10
  responseTimeHours: number;         // default 24, 48 if Friday-or-before-weekend

  // Addenda
  addendaHoa: boolean;
  addendaBuyerContingency: boolean;
  buyerContingencyPropertyAddress?: string; // required when buyer contingency = true
  addendaSolar: boolean;
  solarType: SolarType;
  addendaLeadPaint: boolean;         // auto when year-built < 1978
  addendaLeadPaintReason?: string;
  addendaOther: string;              // free-form list

  // HOA fees (seller pays all by default)
  hoaSellerPaysTransferFees: boolean;
  hoaSellerPaysCapitalImprovementFees: boolean;
  hoaSellerPaysOtherFees: boolean;
  hoaSellerPaysPrepaid: boolean;
  hoaCustomSplitNote?: string;       // e.g. "50/50 capital improvement fee"

  // Home warranty (defaults locked in)
  homeWarrantyProvider: string;      // default "Elevate Homescriptions TE Plan"
  homeWarrantyAmount: number;        // default 750
  homeWarrantyOrderedBy: "buyer" | "seller";
  homeWarrantyPaidBy: "buyer" | "seller";

  // Special instructions (admin review required before this hits contract Section 8)
  specialInstructions: string;
};

export type Deal = {
  id: string;
  agentId: string;
  status: DealStatus;
  intake: DealIntake;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNotes?: string;
};

export type ProgressEntry = {
  dealId: string;
  step: string;
  note: string;
  screenshotUrl?: string;
  timestamp: string;
};

// ───────────────────────────────────────────────────────────────────────────
// Playbook — the rules Rio/Aime own. The data itself lives server-side only.
// These TYPES are safe to share because they don't carry any proprietary
// content, just the shape rules take.
// ───────────────────────────────────────────────────────────────────────────

export type PlaybookRule = {
  id: string;
  section: string;                   // e.g. "transaction", "title", "addenda.hoa"
  applies: PlaybookCondition;        // when this rule should fire for a deal
  instructions: string[];            // step-by-step Claude instructions
  notes?: string;                    // admin-visible notes (why, exceptions)
};

export type PlaybookCondition =
  | { kind: "always" }
  | { kind: "financing"; values: Financing[] }
  | { kind: "ageRestricted55Plus"; value: boolean }
  | { kind: "addendaHoa"; value: boolean }
  | { kind: "addendaSolar"; value: boolean }
  | { kind: "solarType"; values: SolarType[] }
  | { kind: "addendaLeadPaint"; value: boolean }
  | { kind: "addendaBuyerContingency"; value: boolean }
  | { kind: "all"; of: PlaybookCondition[] }
  | { kind: "any"; of: PlaybookCondition[] };

export type Playbook = {
  version: number;
  updatedAt: string;
  rules: PlaybookRule[];
};
