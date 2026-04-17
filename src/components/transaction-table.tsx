"use client";

import { useState, useEffect, Fragment } from "react";
import { formatCurrency, formatDateUK } from "@/lib/format";
import { getCategoryLabel } from "@/lib/categories";
import type { Transaction, Property } from "@/types";
import { cn } from "@/lib/utils";
import { Trash2, StickyNote, Check } from "lucide-react";
import { useStore } from "@/lib/store";

interface TransactionTableProps {
  transactions: Transaction[];
  properties: Property[];
  onDelete?: (id: string) => void;
  showProperty?: boolean;
}

function NotesEditor({
  transaction,
  onClose,
}: {
  transaction: Transaction;
  onClose: () => void;
}) {
  const updateTransaction = useStore((s) => s.updateTransaction);
  const [value, setValue] = useState(transaction.notes || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValue(transaction.notes || "");
  }, [transaction.notes]);

  const handleSave = async () => {
    if (value === (transaction.notes || "")) {
      onClose();
      return;
    }
    setSaving(true);
    await updateTransaction(transaction.id, { notes: value });
    setSaving(false);
    onClose();
  };

  return (
    <div className="px-4 py-3 bg-surface-elevated/50 border-t border-border">
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Add a note — why, who paid, follow-up needed…"
        rows={2}
        autoFocus
        className="w-full bg-surface border border-border rounded px-3 py-2 text-[14px] text-text-primary placeholder:text-text-muted outline-none focus:border-accent transition-colors resize-none"
      />
      <div className="flex gap-2 mt-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[13px] font-medium bg-accent text-white hover:bg-accent/90 disabled:opacity-40 transition-colors"
        >
          <Check size={14} />
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[13px] text-text-secondary hover:bg-surface transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export function TransactionTable({
  transactions,
  properties,
  onDelete,
  showProperty = true,
}: TransactionTableProps) {
  const propertyMap = new Map(properties.map((p) => [p.id, p.nickname || p.name]));
  const [openNotesId, setOpenNotesId] = useState<string | null>(null);

  if (transactions.length === 0) {
    return (
      <div className="cs-card p-8 text-center">
        <p className="text-text-muted text-[15px]">No transactions recorded yet.</p>
      </div>
    );
  }

  const colSpan = 4 + (showProperty ? 1 : 0) + (onDelete ? 1 : 0) + 1;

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
            <th className="px-4 py-3 w-10"></th>
            {onDelete && <th className="px-4 py-3 w-10"></th>}
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => {
            const isOpen = openNotesId === t.id;
            const hasNotes = !!t.notes && t.notes.trim().length > 0;
            return (
              <Fragment key={t.id}>
                <tr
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
                    {hasNotes && !isOpen && (
                      <span className="block text-[12px] text-text-muted italic mt-0.5 line-clamp-1">
                        {t.notes}
                      </span>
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
                  <td className="px-2 py-3">
                    <button
                      onClick={() => setOpenNotesId(isOpen ? null : t.id)}
                      className={cn(
                        "p-1 transition-colors",
                        hasNotes
                          ? "text-accent hover:text-accent/80"
                          : "text-text-muted hover:text-text-primary"
                      )}
                      title={hasNotes ? "Edit note" : "Add note"}
                    >
                      <StickyNote size={14} />
                    </button>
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
                {isOpen && (
                  <tr>
                    <td colSpan={colSpan} className="p-0">
                      <NotesEditor
                        transaction={t}
                        onClose={() => setOpenNotesId(null)}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
