"use client";

import { Check, AlertCircle, Loader2 } from "lucide-react";

interface ToolResultCardProps {
  toolName: string;
  state: string;
  output?: Record<string, unknown>;
}

function getLoadingLabel(toolName: string): string {
  switch (toolName) {
    case "get_properties":
      return "Looking up properties...";
    case "get_transactions":
      return "Checking transactions...";
    case "get_reimbursements":
      return "Checking reimbursements...";
    case "calculate_safe_surplus":
      return "Calculating surplus...";
    case "add_transaction":
      return "Recording transaction...";
    case "add_reimbursement":
      return "Creating reimbursement...";
    case "mark_reimbursement_repaid":
      return "Updating reimbursement...";
    case "import_csv_transactions":
      return "Importing transactions...";
    case "file_receipt":
      return "Filing receipt...";
    case "remember_preference":
      return "Noting that...";
    case "set_assistant_persona":
      return "Updating assistant...";
    default:
      return "Working...";
  }
}

export function ToolResultCard({ toolName, state, output }: ToolResultCardProps) {
  // Loading states
  if (
    state === "input-available" ||
    state === "input-streaming" ||
    state === "approval-requested"
  ) {
    return (
      <div className="my-2 flex items-center gap-2 py-2">
        <Loader2 size={14} className="animate-spin text-text-muted" />
        <span className="text-[13px] text-text-muted">
          {getLoadingLabel(toolName)}
        </span>
      </div>
    );
  }

  if (state !== "output-available" || !output) return null;

  // Error state
  if (output.error) {
    return (
      <div className="my-2 border border-destructive/20 bg-destructive-light rounded p-3 flex items-start gap-2">
        <AlertCircle size={14} className="text-destructive mt-0.5 shrink-0" />
        <span className="text-[13px] text-destructive">
          {String(output.error)}
        </span>
      </div>
    );
  }

  // Transaction created
  if (toolName === "add_transaction" && output.transaction_created) {
    const tx = output.transaction_created as Record<string, string>;
    return (
      <div className="my-2 cs-card p-3">
        <div className="flex items-center gap-2 mb-1">
          <Check size={14} className="text-success" />
          <span className="text-[13px] font-medium text-text-primary">
            Transaction recorded
          </span>
        </div>
        <p className="text-[13px] text-text-secondary ml-[22px]">
          {tx.description} — {tx.amount} ({tx.category},{" "}
          {tx.paid_from === "personal" ? "personal funds" : "estate account"})
        </p>
        {output.reimbursement_created && (
          <p className="text-[13px] text-text-muted ml-[22px] mt-0.5">
            Reimbursement record also created.
          </p>
        )}
      </div>
    );
  }

  // Reimbursement created
  if (toolName === "add_reimbursement" && output.reimbursement_created) {
    const r = output.reimbursement_created as Record<string, string>;
    return (
      <div className="my-2 cs-card p-3">
        <div className="flex items-center gap-2 mb-1">
          <Check size={14} className="text-success" />
          <span className="text-[13px] font-medium text-text-primary">
            Reimbursement created
          </span>
        </div>
        <p className="text-[13px] text-text-secondary ml-[22px]">
          {r.reason} — {r.amount}
        </p>
      </div>
    );
  }

  // Reimbursement updated
  if (toolName === "mark_reimbursement_repaid" && output.reimbursement_updated) {
    const u = output.reimbursement_updated as Record<string, string>;
    if (u.error) {
      return (
        <div className="my-2 border border-destructive/20 bg-destructive-light rounded p-3 flex items-start gap-2">
          <AlertCircle size={14} className="text-destructive mt-0.5 shrink-0" />
          <span className="text-[13px] text-destructive">{u.error}</span>
        </div>
      );
    }
    return (
      <div className="my-2 cs-card p-3">
        <div className="flex items-center gap-2 mb-1">
          <Check size={14} className="text-success" />
          <span className="text-[13px] font-medium text-text-primary">
            Reimbursement marked as repaid
          </span>
        </div>
        <p className="text-[13px] text-text-secondary ml-[22px]">
          {u.reason} — {u.amount}
        </p>
      </div>
    );
  }

  // Batch CSV import
  if (toolName === "import_csv_transactions" && output.transactions_imported) {
    return (
      <div className="my-2 cs-card p-3">
        <div className="flex items-center gap-2 mb-1">
          <Check size={14} className="text-success" />
          <span className="text-[13px] font-medium text-text-primary">
            Bank statement imported
          </span>
        </div>
        <div className="text-[13px] text-text-secondary ml-[22px] space-y-0.5">
          <p>
            {String(output.transactions_imported)} transactions recorded
          </p>
          {output.income_count && (
            <p>
              Income: {String(output.income_count)} items totalling{" "}
              {String(output.total_income)}
            </p>
          )}
          {output.expense_count && (
            <p>
              Expenses: {String(output.expense_count)} items totalling{" "}
              {String(output.total_expenses)}
            </p>
          )}
        </div>
      </div>
    );
  }

  // Receipt filed
  if (toolName === "file_receipt" && output.receipt_filed) {
    const r = output.receipt_filed as Record<string, string>;
    return (
      <div className="my-2 cs-card p-3">
        <div className="flex items-center gap-2 mb-1">
          <Check size={14} className="text-success" />
          <span className="text-[13px] font-medium text-text-primary">
            Receipt filed
          </span>
        </div>
        <div className="text-[13px] text-text-secondary ml-[22px] space-y-0.5">
          <p>{r.description} — {r.amount}</p>
          <p className="text-text-muted">{r.supplier} · {r.category} · {r.paid_from === "personal" ? "personal funds" : "estate account"}</p>
        </div>
        {output.reimbursement_created && (
          <p className="text-[13px] text-text-muted ml-[22px] mt-0.5">
            Reimbursement record also created.
          </p>
        )}
      </div>
    );
  }

  // Preference remembered — keep it subtle
  if (toolName === "remember_preference" && output.remembered) {
    return null;
  }

  // Persona updated
  if (toolName === "set_assistant_persona" && output.persona_updated) {
    const p = output.persona_updated as Record<string, string>;
    return (
      <div className="my-2 cs-card p-3">
        <div className="flex items-center gap-2">
          <Check size={14} className="text-success" />
          <span className="text-[13px] font-medium text-text-primary">
            {p.name ? `I'll go by "${p.name}" from now on.` : "Settings updated."}
          </span>
        </div>
      </div>
    );
  }

  // Read-only tools: no card — the AI summarises in text
  return null;
}
