"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/layout/page-header";
import { formatCurrency, formatDateUK, getTodayISO, dateToMonth } from "@/lib/format";
import { CurrencyInput } from "@/components/currency-input";
import { Plus, X, Check } from "lucide-react";

export default function ReimbursementsPage() {
  const properties = useStore((s) => s.properties);
  const reimbursements = useStore((s) => s.reimbursements);
  const addReimbursement = useStore((s) => s.addReimbursement);
  const updateReimbursement = useStore((s) => s.updateReimbursement);

  const [showForm, setShowForm] = useState(false);
  const [formPropertyId, setFormPropertyId] = useState("");
  const [formDate, setFormDate] = useState(getTodayISO());
  const [formPaidBy, setFormPaidBy] = useState("");
  const [formReason, setFormReason] = useState("");
  const [formAmountPence, setFormAmountPence] = useState(0);
  const [formNotes, setFormNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const propertyMap = new Map(properties.map((p) => [p.id, p.nickname || p.name]));

  const outstanding = reimbursements.filter((r) => r.status !== "repaid");
  const repaid = reimbursements.filter((r) => r.status === "repaid");

  const totalOutstanding = outstanding.reduce(
    (sum, r) => sum + (r.amount_pence - (r.amount_repaid_pence || 0)),
    0
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formReason || formAmountPence <= 0) return;
    setSaving(true);

    await addReimbursement({
      property_id: formPropertyId || null,
      date_paid: formDate,
      paid_by_person: formPaidBy || "Personal",
      reason: formReason,
      amount_pence: formAmountPence,
      linked_document_id: null,
      linked_transaction_id: null,
      status: "unpaid",
      amount_repaid_pence: 0,
      date_repaid: null,
      notes: formNotes,
    });

    setShowForm(false);
    setFormPropertyId("");
    setFormDate(getTodayISO());
    setFormPaidBy("");
    setFormReason("");
    setFormAmountPence(0);
    setFormNotes("");
    setSaving(false);
  };

  const markRepaid = async (id: string) => {
    await updateReimbursement(id, {
      status: "repaid",
      date_repaid: getTodayISO(),
      amount_repaid_pence: reimbursements.find((r) => r.id === id)?.amount_pence || 0,
    });
  };

  return (
    <>
      <PageHeader
        title="Reimbursements"
        subtitle="Track personal payments made on behalf of the estate"
        actions={
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded text-[15px] font-medium bg-accent text-white hover:bg-accent/90 transition-colors"
          >
            <Plus size={16} />
            Add
          </button>
        }
      />

      {/* Add form modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
          <div className="bg-surface rounded-lg p-6 max-w-md w-full mx-4 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="cs-subheading">Add Reimbursement</h3>
              <button onClick={() => setShowForm(false)} className="text-text-muted hover:text-text-primary">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="cs-label block mb-1">Property</label>
                <select
                  value={formPropertyId}
                  onChange={(e) => setFormPropertyId(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                >
                  <option value="">Select property</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>{p.nickname || p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="cs-label block mb-1">Date Paid</label>
                <input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                />
              </div>
              <div>
                <label className="cs-label block mb-1">Paid By</label>
                <input
                  type="text"
                  value={formPaidBy}
                  onChange={(e) => setFormPaidBy(e.target.value)}
                  placeholder="e.g. Mum, Sarah"
                  className="w-full px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                />
              </div>
              <div>
                <label className="cs-label block mb-1">Reason</label>
                <input
                  type="text"
                  value={formReason}
                  onChange={(e) => setFormReason(e.target.value)}
                  placeholder="e.g. Plumber, locksmith, paint"
                  className="w-full px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                  required
                />
              </div>
              <div>
                <label className="cs-label block mb-1">Amount</label>
                <CurrencyInput value={formAmountPence} onChange={setFormAmountPence} />
              </div>
              <div>
                <label className="cs-label block mb-1">Notes</label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-border rounded bg-surface text-text-primary text-sm resize-none"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 rounded text-sm text-text-secondary border border-border hover:bg-surface-elevated"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || formAmountPence <= 0 || !formReason}
                  className="px-4 py-2 rounded text-sm font-medium bg-accent text-white hover:bg-accent/90 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Add Reimbursement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Outstanding */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="cs-subheading">Outstanding</h2>
          <span className="cs-amount text-text-primary">
            Total: {formatCurrency(totalOutstanding)}
          </span>
        </div>

        {outstanding.length === 0 ? (
          <div className="cs-card p-6 text-center">
            <p className="text-text-muted text-[15px]">No outstanding reimbursements.</p>
          </div>
        ) : (
          <div className="cs-card overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-surface-elevated">
                  <th className="cs-label px-4 py-3 font-medium text-xs">Date</th>
                  <th className="cs-label px-4 py-3 font-medium text-xs">Paid By</th>
                  <th className="cs-label px-4 py-3 font-medium text-xs">Property</th>
                  <th className="cs-label px-4 py-3 font-medium text-xs">Reason</th>
                  <th className="cs-label px-4 py-3 font-medium text-xs text-right">Amount</th>
                  <th className="px-4 py-3 w-28"></th>
                </tr>
              </thead>
              <tbody>
                {outstanding.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0 hover:bg-surface-elevated/50">
                    <td className="px-4 py-3 text-[14px] text-text-secondary tabular-nums">
                      {formatDateUK(r.date_paid)}
                    </td>
                    <td className="px-4 py-3 text-[14px] text-text-primary">
                      {r.paid_by_person}
                    </td>
                    <td className="px-4 py-3 text-[14px] text-text-secondary">
                      {propertyMap.get(r.property_id || "") || "-"}
                    </td>
                    <td className="px-4 py-3 text-[14px] text-text-primary">
                      {r.reason}
                    </td>
                    <td className="px-4 py-3 text-[14px] text-right tabular-nums font-medium">
                      {formatCurrency(r.amount_pence)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => markRepaid(r.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-success bg-success-light hover:bg-success/10 transition-colors"
                      >
                        <Check size={12} />
                        Mark Repaid
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Repaid */}
      {repaid.length > 0 && (
        <div>
          <h2 className="cs-subheading mb-4">Repaid</h2>
          <div className="cs-card overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-surface-elevated">
                  <th className="cs-label px-4 py-3 font-medium text-xs">Date</th>
                  <th className="cs-label px-4 py-3 font-medium text-xs">Paid By</th>
                  <th className="cs-label px-4 py-3 font-medium text-xs">Reason</th>
                  <th className="cs-label px-4 py-3 font-medium text-xs text-right">Amount</th>
                  <th className="cs-label px-4 py-3 font-medium text-xs">Repaid</th>
                </tr>
              </thead>
              <tbody>
                {repaid.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 text-[14px] text-text-muted tabular-nums">
                      {formatDateUK(r.date_paid)}
                    </td>
                    <td className="px-4 py-3 text-[14px] text-text-muted">
                      {r.paid_by_person}
                    </td>
                    <td className="px-4 py-3 text-[14px] text-text-muted">
                      {r.reason}
                    </td>
                    <td className="px-4 py-3 text-[14px] text-right tabular-nums text-text-muted">
                      {formatCurrency(r.amount_pence)}
                    </td>
                    <td className="px-4 py-3 text-[14px] text-text-muted tabular-nums">
                      {r.date_repaid ? formatDateUK(r.date_repaid) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
