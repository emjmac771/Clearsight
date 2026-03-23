"use client";

import { useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/layout/page-header";
import { MonthPicker } from "@/components/month-picker";
import { EstateSummaryCards } from "@/components/estate-summary-cards";
import { SafeSurplusCard } from "@/components/safe-surplus-card";
import { TransactionTable } from "@/components/transaction-table";
import { buildSurplusInput, calculateSafeSurplus } from "@/lib/calculations";
import Link from "next/link";
import { Plus } from "lucide-react";

export default function PropertyDetailPage() {
  const params = useParams();
  const propertyId = params.id as string;

  const properties = useStore((s) => s.properties);
  const transactions = useStore((s) => s.transactions);
  const reimbursements = useStore((s) => s.reimbursements);
  const settings = useStore((s) => s.settings);
  const selectedMonth = useStore((s) => s.selectedMonth);
  const setSelectedMonth = useStore((s) => s.setSelectedMonth);
  const loadTransactions = useStore((s) => s.loadTransactions);
  const deleteTransaction = useStore((s) => s.deleteTransaction);

  const property = properties.find((p) => p.id === propertyId);

  useEffect(() => {
    loadTransactions(selectedMonth);
  }, [selectedMonth, loadTransactions]);

  const propTransactions = useMemo(
    () => transactions.filter((t) => t.property_id === propertyId),
    [transactions, propertyId]
  );

  const propReimbursements = useMemo(
    () => reimbursements.filter((r) => r.property_id === propertyId),
    [reimbursements, propertyId]
  );

  const taxReserve = settings?.tax_reserve_percent ?? 20;

  const totalIncome = propTransactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount_pence, 0);
  const totalExpenses = propTransactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount_pence, 0);

  const surplusInput = buildSurplusInput(propTransactions, propReimbursements, taxReserve);
  const surplus = calculateSafeSurplus(surplusInput);

  if (!property) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-text-muted">Property not found.</p>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={property.nickname || property.name}
        subtitle={
          [property.address, property.tenant_name && `Tenant: ${property.tenant_name}`, property.agent_name && `Agent: ${property.agent_name}`]
            .filter(Boolean)
            .join("  |  ") || undefined
        }
        backHref="/"
        backLabel="Back to Overview"
        actions={
          <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
        }
      />

      <EstateSummaryCards
        cards={[
          { label: "Rent In", amountPence: totalIncome, variant: "success" },
          { label: "Expenses", amountPence: totalExpenses, variant: "destructive" },
          { label: "Net", amountPence: totalIncome - totalExpenses, variant: "neutral" },
          { label: "Safe Surplus", amountPence: Math.max(0, surplus.safeSurplusPence), variant: "accent" },
        ]}
      />

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <SafeSurplusCard result={surplus} />
      </div>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="cs-subheading">Transactions This Month</h2>
        <Link
          href={`/transactions/new?property=${propertyId}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded text-sm font-medium text-accent hover:bg-accent-light transition-colors"
        >
          <Plus size={16} />
          Add Transaction
        </Link>
      </div>

      <TransactionTable
        transactions={propTransactions}
        properties={properties}
        showProperty={false}
        onDelete={deleteTransaction}
      />
    </>
  );
}
