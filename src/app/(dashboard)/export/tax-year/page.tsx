"use client";

import { useState, useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useStore } from "@/lib/store";
import { formatCurrency } from "@/lib/format";
import { getCategoryLabel } from "@/lib/categories";
import { Printer, ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { Transaction } from "@/types";

function getSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

function computeTaxYear(startMonth: number): { label: string; from: string; to: string } {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const startYear = currentMonth >= startMonth ? currentYear : currentYear - 1;
  const from = `${startYear}-${String(startMonth).padStart(2, "0")}-06`;
  const to = `${startYear + 1}-${String(startMonth).padStart(2, "0")}-05`;
  return { label: `${startYear}/${(startYear + 1).toString().slice(-2)}`, from, to };
}

export default function TaxYearReport() {
  const properties = useStore((s) => s.properties);
  const reimbursements = useStore((s) => s.reimbursements);
  const settings = useStore((s) => s.settings);

  const [taxYearOffset, setTaxYearOffset] = useState(0);
  const [txns, setTxns] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const startMonth = settings?.financial_year_start_month ?? 4;
  const baseTaxYear = computeTaxYear(startMonth);

  const taxYear = (() => {
    const [y] = baseTaxYear.label.split("/");
    const startYear = parseInt(y) + taxYearOffset;
    const from = `${startYear}-${String(startMonth).padStart(2, "0")}-06`;
    const to = `${startYear + 1}-${String(startMonth).padStart(2, "0")}-05`;
    return {
      label: `${startYear}/${(startYear + 1).toString().slice(-2)}`,
      from,
      to,
    };
  })();

  useEffect(() => {
    async function load() {
      setLoading(true);
      const supabase = getSupabase();
      const { data } = await supabase
        .from("transactions")
        .select("*")
        .gte("date", taxYear.from)
        .lte("date", taxYear.to)
        .order("date", { ascending: true });
      setTxns((data || []) as Transaction[]);
      setLoading(false);
    }
    load();
  }, [taxYear.from, taxYear.to]);

  const estateName = settings?.estate_name ?? "Estate";
  const taxReservePct = settings?.tax_reserve_percent ?? 20;

  const perProperty = properties.map((p) => {
    const propTxns = txns.filter((t) => t.property_id === p.id);
    const income = propTxns.filter((t) => t.type === "income");
    const expenses = propTxns.filter((t) => t.type === "expense");
    const incomeTotal = income.reduce((s, t) => s + t.amount_pence, 0);
    const expenseTotal = expenses.reduce((s, t) => s + t.amount_pence, 0);

    const expensesByCategory = new Map<string, number>();
    for (const t of expenses) {
      expensesByCategory.set(
        t.category,
        (expensesByCategory.get(t.category) || 0) + t.amount_pence
      );
    }
    const incomeByCategory = new Map<string, number>();
    for (const t of income) {
      incomeByCategory.set(
        t.category,
        (incomeByCategory.get(t.category) || 0) + t.amount_pence
      );
    }

    return {
      property: p,
      incomeTotal,
      expenseTotal,
      net: incomeTotal - expenseTotal,
      incomeByCategory: [...incomeByCategory.entries()].sort((a, b) => b[1] - a[1]),
      expensesByCategory: [...expensesByCategory.entries()].sort((a, b) => b[1] - a[1]),
    };
  });

  const estateIncome = perProperty.reduce((s, p) => s + p.incomeTotal, 0);
  const estateExpenses = perProperty.reduce((s, p) => s + p.expenseTotal, 0);
  const estateNet = estateIncome - estateExpenses;
  const estimatedTax = Math.round((estateNet * taxReservePct) / 100);

  const outstandingReimb = reimbursements
    .filter((r) => r.status !== "repaid")
    .reduce(
      (sum, r) => sum + (r.amount_pence - (r.amount_repaid_pence || 0)),
      0
    );

  return (
    <div className="max-w-4xl mx-auto">
      {/* Controls — hidden on print */}
      <div className="flex items-center justify-between mb-6 print:hidden">
        <Link
          href="/export"
          className="inline-flex items-center gap-1.5 text-[14px] text-text-secondary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={14} />
          Back to Export
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTaxYearOffset((o) => o - 1)}
            className="px-3 py-1.5 rounded border border-border text-[13px] text-text-secondary hover:bg-surface-elevated transition-colors"
          >
            ← Prev Year
          </button>
          <button
            onClick={() => setTaxYearOffset(0)}
            disabled={taxYearOffset === 0}
            className="px-3 py-1.5 rounded border border-border text-[13px] text-text-secondary hover:bg-surface-elevated transition-colors disabled:opacity-40"
          >
            Current
          </button>
          <button
            onClick={() => setTaxYearOffset((o) => o + 1)}
            className="px-3 py-1.5 rounded border border-border text-[13px] text-text-secondary hover:bg-surface-elevated transition-colors"
          >
            Next Year →
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-accent text-white text-[13px] font-medium hover:bg-accent/90 transition-colors"
          >
            <Printer size={14} />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* The report */}
      <div className="cs-card p-8 print:shadow-none print:border-0 print:p-0">
        {/* Header */}
        <div className="mb-8 pb-6 border-b border-border">
          <p className="text-[13px] text-text-muted uppercase tracking-wide mb-1">
            Tax Year Summary
          </p>
          <h1 className="text-2xl font-semibold text-text-primary mb-1">
            {estateName}
          </h1>
          <p className="text-text-secondary text-[15px]">
            Tax Year {taxYear.label} · 6 April {taxYear.from.slice(0, 4)} – 5 April{" "}
            {taxYear.to.slice(0, 4)}
          </p>
        </div>

        {loading ? (
          <p className="text-text-muted">Loading…</p>
        ) : (
          <>
            {/* Estate totals */}
            <section className="mb-8">
              <h2 className="text-[13px] text-text-muted uppercase tracking-wide mb-3">
                Estate Totals
              </h2>
              <div className="grid grid-cols-4 gap-4 text-[14px]">
                <div>
                  <p className="text-text-muted mb-1">Total Income</p>
                  <p className="text-xl font-semibold text-success tabular-nums">
                    {formatCurrency(estateIncome)}
                  </p>
                </div>
                <div>
                  <p className="text-text-muted mb-1">Total Expenses</p>
                  <p className="text-xl font-semibold text-destructive tabular-nums">
                    {formatCurrency(estateExpenses)}
                  </p>
                </div>
                <div>
                  <p className="text-text-muted mb-1">Net Profit</p>
                  <p className="text-xl font-semibold text-text-primary tabular-nums">
                    {formatCurrency(estateNet)}
                  </p>
                </div>
                <div>
                  <p className="text-text-muted mb-1">
                    Est. Tax Reserve ({taxReservePct}%)
                  </p>
                  <p className="text-xl font-semibold text-text-primary tabular-nums">
                    {formatCurrency(Math.max(0, estimatedTax))}
                  </p>
                </div>
              </div>
            </section>

            {/* Per property */}
            {perProperty.map(
              ({
                property,
                incomeTotal,
                expenseTotal,
                net,
                incomeByCategory,
                expensesByCategory,
              }) => (
                <section
                  key={property.id}
                  className="mb-8 pb-6 border-b border-border last:border-0 break-inside-avoid"
                >
                  <div className="flex items-baseline justify-between mb-3">
                    <h2 className="text-lg font-semibold text-text-primary">
                      {property.nickname || property.name}
                    </h2>
                    {property.address && (
                      <p className="text-[13px] text-text-muted">{property.address}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-6 text-[14px]">
                    <div>
                      <p className="text-[12px] text-text-muted uppercase tracking-wide mb-2">
                        Income
                      </p>
                      {incomeByCategory.length === 0 ? (
                        <p className="text-text-muted italic">None recorded</p>
                      ) : (
                        <table className="w-full">
                          <tbody>
                            {incomeByCategory.map(([cat, amt]) => (
                              <tr key={cat}>
                                <td className="py-1 text-text-secondary">
                                  {getCategoryLabel(cat)}
                                </td>
                                <td className="py-1 text-right tabular-nums text-success">
                                  +{formatCurrency(amt)}
                                </td>
                              </tr>
                            ))}
                            <tr className="border-t border-border">
                              <td className="pt-2 font-medium">Total</td>
                              <td className="pt-2 text-right tabular-nums font-semibold text-success">
                                +{formatCurrency(incomeTotal)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      )}
                    </div>

                    <div>
                      <p className="text-[12px] text-text-muted uppercase tracking-wide mb-2">
                        Expenses
                      </p>
                      {expensesByCategory.length === 0 ? (
                        <p className="text-text-muted italic">None recorded</p>
                      ) : (
                        <table className="w-full">
                          <tbody>
                            {expensesByCategory.map(([cat, amt]) => (
                              <tr key={cat}>
                                <td className="py-1 text-text-secondary">
                                  {getCategoryLabel(cat)}
                                </td>
                                <td className="py-1 text-right tabular-nums text-destructive">
                                  −{formatCurrency(amt)}
                                </td>
                              </tr>
                            ))}
                            <tr className="border-t border-border">
                              <td className="pt-2 font-medium">Total</td>
                              <td className="pt-2 text-right tabular-nums font-semibold text-destructive">
                                −{formatCurrency(expenseTotal)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-end mt-4 pt-3 border-t border-border">
                    <div className="text-right">
                      <p className="text-[12px] text-text-muted uppercase tracking-wide">
                        Net
                      </p>
                      <p
                        className={`text-lg font-semibold tabular-nums ${
                          net >= 0 ? "text-text-primary" : "text-destructive"
                        }`}
                      >
                        {formatCurrency(net)}
                      </p>
                    </div>
                  </div>
                </section>
              )
            )}

            {/* Reimbursements */}
            {outstandingReimb > 0 && (
              <section className="mt-6 p-4 bg-surface-elevated rounded text-[13px] text-text-secondary print:bg-transparent print:border print:border-border">
                Outstanding reimbursements owed from estate to executor:{" "}
                <span className="font-semibold text-text-primary">
                  {formatCurrency(outstandingReimb)}
                </span>
              </section>
            )}

            <p className="mt-6 text-[12px] text-text-muted">
              Generated {new Date().toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })} · Clearsight
            </p>
          </>
        )}
      </div>
    </div>
  );
}
