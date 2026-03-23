"use client";

import { formatCurrency, formatDateUK } from "@/lib/format";
import { getCategoryLabel } from "@/lib/categories";
import type { Transaction, Property } from "@/types";
import { cn } from "@/lib/utils";
import { Trash2 } from "lucide-react";

interface TransactionTableProps {
  transactions: Transaction[];
  properties: Property[];
  onDelete?: (id: string) => void;
  showProperty?: boolean;
}

export function TransactionTable({
  transactions,
  properties,
  onDelete,
  showProperty = true,
}: TransactionTableProps) {
  const propertyMap = new Map(properties.map((p) => [p.id, p.nickname || p.name]));

  if (transactions.length === 0) {
    return (
      <div className="cs-card p-8 text-center">
        <p className="text-text-muted text-[15px]">No transactions recorded yet.</p>
      </div>
    );
  }

  return (
    <div className="cs-card overflow-hidden">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-border bg-surface-elevated">
            <th className="cs-label px-4 py-3 font-medium text-xs">Date</th>
            {showProperty && (
              <th className="cs-label px-4 py-3 font-medium text-xs">Property</th>
            )}
            <th className="cs-label px-4 py-3 font-medium text-xs">Category</th>
            <th className="cs-label px-4 py-3 font-medium text-xs">Description</th>
            <th className="cs-label px-4 py-3 font-medium text-xs text-right">Amount</th>
            {onDelete && <th className="px-4 py-3 w-10"></th>}
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr
              key={t.id}
              className="border-b border-border last:border-0 hover:bg-surface-elevated/50 transition-colors"
            >
              <td className="px-4 py-3 text-[14px] text-text-secondary tabular-nums">
                {formatDateUK(t.date)}
              </td>
              {showProperty && (
                <td className="px-4 py-3 text-[14px] text-text-primary">
                  {propertyMap.get(t.property_id) || ""}
                </td>
              )}
              <td className="px-4 py-3">
                <span
                  className={cn(
                    "inline-block px-2 py-0.5 rounded text-xs font-medium",
                    t.type === "income"
                      ? "bg-success-light text-success"
                      : "bg-surface-elevated text-text-secondary"
                  )}
                >
                  {getCategoryLabel(t.category)}
                </span>
              </td>
              <td className="px-4 py-3 text-[14px] text-text-primary">
                {t.description}
                {t.paid_from === "personal" && (
                  <span className="ml-2 text-xs text-warning">(personal)</span>
                )}
              </td>
              <td
                className={cn(
                  "px-4 py-3 text-right tabular-nums text-[14px] font-medium",
                  t.type === "income" ? "text-success" : "text-text-primary"
                )}
              >
                {t.type === "income" ? "+" : "-"}
                {formatCurrency(t.amount_pence)}
              </td>
              {onDelete && (
                <td className="px-4 py-3">
                  <button
                    onClick={() => onDelete(t.id)}
                    className="p-1 text-text-muted hover:text-destructive transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
