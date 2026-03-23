"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/layout/page-header";
import { MonthPicker } from "@/components/month-picker";
import { TransactionTable } from "@/components/transaction-table";
import { formatCurrency } from "@/lib/format";
import Link from "next/link";
import { Plus } from "lucide-react";

export default function LedgerPage() {
  const properties = useStore((s) => s.properties);
  const transactions = useStore((s) => s.transactions);
  const selectedMonth = useStore((s) => s.selectedMonth);
  const setSelectedMonth = useStore((s) => s.setSelectedMonth);
  const loadTransactions = useStore((s) => s.loadTransactions);
  const deleteTransaction = useStore((s) => s.deleteTransaction);

  const [filterProperty, setFilterProperty] = useState("");
  const [filterType, setFilterType] = useState<"" | "income" | "expense">("");

  useEffect(() => {
    loadTransactions(selectedMonth);
  }, [selectedMonth, loadTransactions]);

  const filtered = useMemo(() => {
    let result = transactions;
    if (filterProperty) result = result.filter((t) => t.property_id === filterProperty);
    if (filterType) result = result.filter((t) => t.type === filterType);
    return result;
  }, [transactions, filterProperty, filterType]);

  const totalIncome = filtered
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount_pence, 0);
  const totalExpenses = filtered
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount_pence, 0);

  return (
    <>
      <PageHeader
        title="Monthly Ledger"
        actions={
          <div className="flex items-center gap-3">
            <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
            <Link
              href="/transactions/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded text-[15px] font-medium bg-accent text-white hover:bg-accent/90 transition-colors"
            >
              <Plus size={16} />
              Add
            </Link>
          </div>
        }
      />

      <div className="flex flex-wrap gap-3 mb-4">
        <select
          value={filterProperty}
          onChange={(e) => setFilterProperty(e.target.value)}
          className="px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
        >
          <option value="">All Properties</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>{p.nickname || p.name}</option>
          ))}
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as typeof filterType)}
          className="px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
        >
          <option value="">All Types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
      </div>

      <div className="flex gap-6 mb-6 text-[14px]">
        <span className="text-text-secondary">
          Income: <span className="text-success font-medium">{formatCurrency(totalIncome)}</span>
        </span>
        <span className="text-text-secondary">
          Expenses: <span className="text-destructive font-medium">{formatCurrency(totalExpenses)}</span>
        </span>
        <span className="text-text-secondary">
          Net: <span className="font-medium">{formatCurrency(totalIncome - totalExpenses)}</span>
        </span>
      </div>

      <TransactionTable
        transactions={filtered}
        properties={properties}
        onDelete={deleteTransaction}
      />
    </>
  );
}
