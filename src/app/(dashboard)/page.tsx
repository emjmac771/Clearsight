"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { MonthPicker } from "@/components/month-picker";
import { EstateSummaryCards } from "@/components/estate-summary-cards";
import { PropertyCard } from "@/components/property-card";
import { AlertBanner } from "@/components/alert-banner";
import { buildSurplusInput, calculateSafeSurplus } from "@/lib/calculations";
import { formatCurrency } from "@/lib/format";
import { Plus, X, Check } from "lucide-react";
import type { Alert } from "@/types";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function getMonthLabel(month: string): string {
  const [year, m] = month.split("-");
  const date = new Date(parseInt(year), parseInt(m) - 1, 1);
  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export default function EstateOverview() {
  const properties = useStore((s) => s.properties);
  const transactions = useStore((s) => s.transactions);
  const reimbursements = useStore((s) => s.reimbursements);
  const settings = useStore((s) => s.settings);
  const selectedMonth = useStore((s) => s.selectedMonth);
  const setSelectedMonth = useStore((s) => s.setSelectedMonth);
  const loadTransactions = useStore((s) => s.loadTransactions);
  const addProperty = useStore((s) => s.addProperty);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newNickname, setNewNickname] = useState("");
  const [newAddress, setNewAddress] = useState("");

  useEffect(() => {
    loadTransactions(selectedMonth);
  }, [selectedMonth, loadTransactions]);

  const taxReserve = settings?.tax_reserve_percent ?? 20;

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount_pence, 0);
  const totalExpenses = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount_pence, 0);

  const unpaidReimbursements = reimbursements
    .filter((r) => r.status !== "repaid")
    .reduce((sum, r) => sum + (r.amount_pence - (r.amount_repaid_pence || 0)), 0);

  const surplusInput = buildSurplusInput(transactions, reimbursements, taxReserve);
  const surplus = calculateSafeSurplus(surplusInput);

  // Alerts
  const alerts: Alert[] = [];
  for (const prop of properties) {
    const hasRent = transactions.some(
      (t) => t.property_id === prop.id && t.type === "income" && t.category === "rent"
    );
    if (!hasRent && prop.monthly_rent_pence > 0) {
      alerts.push({
        id: `no-rent-${prop.id}`,
        type: "warning",
        property_id: prop.id,
        message: `Rent not yet recorded for ${prop.nickname || prop.name} this month.`,
      });
    }
  }
  if (unpaidReimbursements > 0) {
    alerts.push({
      id: "unreimbursed",
      type: "info",
      property_id: null,
      message: `You have ${formatCurrency(unpaidReimbursements)} in personal payments waiting to be reimbursed by the estate.`,
    });
  }

  const handleAddProperty = async () => {
    const trimmedName = newNickname.trim();
    if (!trimmedName) return;
    await addProperty({
      name: newAddress.trim() || trimmedName,
      address: newAddress.trim(),
      nickname: trimmedName,
      active: true,
      tenant_name: "",
      agent_name: "",
      monthly_rent_pence: 0,
      mortgage_monthly_pence: 0,
      notes: "",
    });
    setNewNickname("");
    setNewAddress("");
    setShowAddForm(false);
  };

  return (
    <>
      {/* Greeting + month picker */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="cs-display mb-1">{getGreeting()}</h1>
          <p className="text-text-secondary text-[15px]">
            Here is your estate summary for {getMonthLabel(selectedMonth)}.
          </p>
        </div>
        <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
      </div>

      {/* Alerts — show first so nothing is missed */}
      {alerts.length > 0 && (
        <div className="mb-6">
          <AlertBanner alerts={alerts} />
        </div>
      )}

      {/* Summary cards with plain English labels */}
      <EstateSummaryCards
        cards={[
          { label: "Rent Received", amountPence: totalIncome, variant: "success" },
          { label: "Bills & Costs", amountPence: totalExpenses, variant: "destructive" },
          { label: "Owed Back to You", amountPence: unpaidReimbursements, variant: "neutral" },
          { label: "Safe to Withdraw", amountPence: Math.max(0, surplus.safeSurplusPence), variant: "accent" },
        ]}
      />

      {/* Properties header + add button */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="cs-subheading">Your Properties</h2>
        <button
          onClick={() => setShowAddForm(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-sm font-medium text-accent hover:bg-accent-light transition-colors"
        >
          <Plus size={16} />
          Add Property
        </button>
      </div>

      {/* Add property form */}
      {showAddForm && (
        <div className="cs-card p-5 mb-4">
          <p className="text-[14px] font-medium text-text-primary mb-3">
            Add a new property
          </p>
          <div className="space-y-3">
            <div>
              <label className="cs-label text-xs block mb-1">Name</label>
              <input
                value={newNickname}
                onChange={(e) => setNewNickname(e.target.value)}
                placeholder='e.g. "Flat D" or "The Cottage"'
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddProperty();
                  if (e.key === "Escape") setShowAddForm(false);
                }}
                className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-[14px] text-text-primary placeholder:text-text-muted outline-none focus:border-accent transition-colors"
              />
            </div>
            <div>
              <label className="cs-label text-xs block mb-1">
                Address <span className="text-text-muted font-normal normal-case">(optional)</span>
              </label>
              <input
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="e.g. 22 Eldon Road, London N8 9SN"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddProperty();
                  if (e.key === "Escape") setShowAddForm(false);
                }}
                className="w-full bg-surface-elevated border border-border rounded px-3 py-2 text-[14px] text-text-primary placeholder:text-text-muted outline-none focus:border-accent transition-colors"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={handleAddProperty}
                disabled={!newNickname.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-[13px] font-medium bg-accent text-white hover:bg-accent/90 disabled:opacity-40 transition-colors"
              >
                <Check size={14} />
                Add
              </button>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setNewNickname("");
                  setNewAddress("");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-[13px] text-text-secondary hover:bg-surface-elevated transition-colors"
              >
                <X size={14} />
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Property cards */}
      <div className="space-y-4 mb-8">
        {properties.length === 0 && !showAddForm && (
          <div className="cs-card p-8 text-center">
            <p className="text-text-muted text-[14px] mb-2">No properties yet.</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="text-accent text-[14px] hover:underline"
            >
              Add your first property
            </button>
          </div>
        )}
        {properties.map((property) => (
          <PropertyCard
            key={property.id}
            property={property}
            transactions={transactions}
            reimbursements={reimbursements}
            taxReservePercent={taxReserve}
          />
        ))}
      </div>
    </>
  );
}
