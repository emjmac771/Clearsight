"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { CurrencyInput } from "./currency-input";
import { getCategoriesForType } from "@/lib/categories";
import { dateToMonth, getTodayISO } from "@/lib/format";
import type { TransactionType, PaidFrom } from "@/types";

interface TransactionFormProps {
  defaultPropertyId?: string;
}

export function TransactionForm({ defaultPropertyId }: TransactionFormProps) {
  const router = useRouter();
  const properties = useStore((s) => s.properties);
  const addTransaction = useStore((s) => s.addTransaction);
  const addReimbursement = useStore((s) => s.addReimbursement);

  const [type, setType] = useState<TransactionType>("expense");
  const [propertyId, setPropertyId] = useState(defaultPropertyId || properties[0]?.id || "");
  const [date, setDate] = useState(getTodayISO());
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [amountPence, setAmountPence] = useState(0);
  const [supplier, setSupplier] = useState("");
  const [paidFrom, setPaidFrom] = useState<PaidFrom>("estate");
  const [recurring, setRecurring] = useState(false);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const categories = getCategoriesForType(type);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId || !category || amountPence <= 0) return;

    setSaving(true);
    const txn = await addTransaction({
      property_id: propertyId,
      date,
      month: dateToMonth(date),
      type,
      category,
      description,
      amount_pence: amountPence,
      paid_from: paidFrom,
      supplier,
      recurring,
      linked_document_id: null,
      notes,
    });

    if (txn && paidFrom === "personal") {
      await addReimbursement({
        property_id: propertyId,
        date_paid: date,
        paid_by_person: "Personal",
        reason: description || category,
        amount_pence: amountPence,
        linked_document_id: null,
        linked_transaction_id: txn.id,
        status: "unpaid",
        amount_repaid_pence: 0,
        date_repaid: null,
        notes: "",
      });
    }

    setSaving(false);
    router.push("/transactions");
  };

  return (
    <form onSubmit={handleSubmit} className="cs-card p-6 max-w-2xl space-y-5">
      {/* Type toggle */}
      <div>
        <label className="cs-label block mb-2">Type</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setType("income"); setCategory(""); }}
            className={`px-4 py-2.5 rounded text-[15px] font-medium transition-colors ${
              type === "income"
                ? "bg-success-light text-success border border-success/30"
                : "bg-surface-elevated text-text-secondary border border-border"
            }`}
          >
            Income
          </button>
          <button
            type="button"
            onClick={() => { setType("expense"); setCategory(""); }}
            className={`px-4 py-2.5 rounded text-[15px] font-medium transition-colors ${
              type === "expense"
                ? "bg-destructive-light text-destructive border border-destructive/30"
                : "bg-surface-elevated text-text-secondary border border-border"
            }`}
          >
            Expense
          </button>
        </div>
      </div>

      {/* Property */}
      <div>
        <label htmlFor="property" className="cs-label block mb-2">Property</label>
        <select
          id="property"
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
          className="w-full px-3 py-2.5 min-h-[44px] border border-border rounded bg-surface text-text-primary text-[15px] focus:outline-none focus:border-accent"
        >
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nickname || p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Date */}
      <div>
        <label htmlFor="date" className="cs-label block mb-2">Date</label>
        <input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full px-3 py-2.5 min-h-[44px] border border-border rounded bg-surface text-text-primary text-[15px] focus:outline-none focus:border-accent"
        />
      </div>

      {/* Category */}
      <div>
        <label htmlFor="category" className="cs-label block mb-2">Category</label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full px-3 py-2.5 min-h-[44px] border border-border rounded bg-surface text-text-primary text-[15px] focus:outline-none focus:border-accent"
        >
          <option value="">Select category</option>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Description */}
      <div>
        <label htmlFor="description" className="cs-label block mb-2">Description</label>
        <input
          id="description"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. March rent, Q1 service charge"
          className="w-full px-3 py-2.5 min-h-[44px] border border-border rounded bg-surface text-text-primary text-[15px] focus:outline-none focus:border-accent"
        />
      </div>

      {/* Amount */}
      <div>
        <label htmlFor="amount" className="cs-label block mb-2">Amount</label>
        <CurrencyInput id="amount" value={amountPence} onChange={setAmountPence} />
      </div>

      {/* Supplier */}
      <div>
        <label htmlFor="supplier" className="cs-label block mb-2">Supplier / Payer</label>
        <input
          id="supplier"
          type="text"
          value={supplier}
          onChange={(e) => setSupplier(e.target.value)}
          placeholder="e.g. Foxtons, Tenant name"
          className="w-full px-3 py-2.5 min-h-[44px] border border-border rounded bg-surface text-text-primary text-[15px] focus:outline-none focus:border-accent"
        />
      </div>

      {/* Paid From */}
      {type === "expense" && (
        <div>
          <label className="cs-label block mb-2">Paid From</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="paidFrom"
                checked={paidFrom === "estate"}
                onChange={() => setPaidFrom("estate")}
                className="accent-accent w-4 h-4"
              />
              <span className="text-[15px] text-text-primary">Estate account</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="paidFrom"
                checked={paidFrom === "personal"}
                onChange={() => setPaidFrom("personal")}
                className="accent-accent w-4 h-4"
              />
              <span className="text-[15px] text-text-primary">Personal funds</span>
            </label>
          </div>
          {paidFrom === "personal" && (
            <p className="text-sm text-warning mt-2">
              A reimbursement record will be created automatically.
            </p>
          )}
        </div>
      )}

      {/* Recurring */}
      <div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={recurring}
            onChange={(e) => setRecurring(e.target.checked)}
            className="accent-accent w-4 h-4"
          />
          <span className="text-[15px] text-text-primary">Mark as recurring</span>
        </label>
      </div>

      {/* Notes */}
      <div>
        <label htmlFor="notes" className="cs-label block mb-2">Notes</label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="w-full px-3 py-2.5 border border-border rounded bg-surface text-text-primary text-[15px] focus:outline-none focus:border-accent resize-none"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2.5 rounded text-[15px] text-text-secondary hover:text-text-primary border border-border hover:bg-surface-elevated transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || !category || amountPence <= 0}
          className="px-5 py-2.5 rounded text-[15px] font-medium bg-accent text-white hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {saving ? "Saving..." : "Save Transaction"}
        </button>
      </div>
    </form>
  );
}
