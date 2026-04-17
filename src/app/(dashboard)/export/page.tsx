"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/layout/page-header";
import { generateCSV, generateReimbursementsCSV, downloadCSV } from "@/lib/export";
import { getCurrentMonth, formatMonth } from "@/lib/format";
import { createBrowserClient } from "@supabase/ssr";
import { Download, FileText, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { Transaction } from "@/types";

function getSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export default function ExportPage() {
  const properties = useStore((s) => s.properties);
  const reimbursements = useStore((s) => s.reimbursements);
  const settings = useStore((s) => s.settings);

  const [scope, setScope] = useState<"estate" | string>("estate");
  const [period, setPeriod] = useState<"tax_year" | "calendar_year" | "custom">("tax_year");
  const [fromDate, setFromDate] = useState("2025-04-06");
  const [toDate, setToDate] = useState("2026-04-05");
  const [exporting, setExporting] = useState(false);

  const taxYearStart = settings?.financial_year_start_month ?? 4;
  const now = new Date();
  const currentYear = now.getFullYear();

  const getDateRange = () => {
    if (period === "tax_year") {
      const startYear = now.getMonth() + 1 >= taxYearStart ? currentYear : currentYear - 1;
      return {
        from: `${startYear}-${String(taxYearStart).padStart(2, "0")}-06`,
        to: `${startYear + 1}-${String(taxYearStart).padStart(2, "0")}-05`,
      };
    }
    if (period === "calendar_year") {
      return { from: `${currentYear}-01-01`, to: `${currentYear}-12-31` };
    }
    return { from: fromDate, to: toDate };
  };

  const handleExport = async (type: "transactions" | "reimbursements") => {
    setExporting(true);

    if (type === "reimbursements") {
      const csv = generateReimbursementsCSV(reimbursements, properties);
      downloadCSV(csv, `clearsight-reimbursements-${getCurrentMonth()}.csv`);
      setExporting(false);
      return;
    }

    const range = getDateRange();
    const supabase = getSupabase();
    let query = supabase
      .from("transactions")
      .select("*")
      .gte("date", range.from)
      .lte("date", range.to)
      .order("date", { ascending: true });

    if (scope !== "estate") {
      query = query.eq("property_id", scope);
    }

    const { data: transactions } = await query;

    if (transactions) {
      const csv = generateCSV({
        transactions: transactions as Transaction[],
        properties,
        scope,
        format: "csv",
      });

      const scopeName = scope === "estate" ? "estate" : properties.find((p) => p.id === scope)?.nickname || "property";
      downloadCSV(csv, `clearsight-${scopeName}-${range.from}-to-${range.to}.csv`);
    }

    setExporting(false);
  };

  const handleQuickExport = async (month: string) => {
    setExporting(true);
    const supabase = getSupabase();
    const { data: transactions } = await supabase
      .from("transactions")
      .select("*")
      .eq("month", month)
      .order("date", { ascending: true });

    if (transactions) {
      const csv = generateCSV({
        transactions: transactions as Transaction[],
        properties,
        scope: "estate",
        format: "csv",
      });
      downloadCSV(csv, `clearsight-${month}.csv`);
    }
    setExporting(false);
  };

  const currentMonth = getCurrentMonth();
  const prevMonth = (() => {
    const [y, m] = currentMonth.split("-").map(Number);
    const d = new Date(y, m - 2);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  })();

  return (
    <>
      <PageHeader
        title="Export & Reports"
        subtitle="Generate accountant-ready data and documents"
      />

      {/* Tax year summary — the headline feature */}
      <Link
        href="/export/tax-year"
        className="cs-card p-6 mb-6 flex items-center gap-4 hover:border-accent/40 transition-colors block"
      >
        <div className="w-11 h-11 rounded bg-accent-light flex items-center justify-center text-accent shrink-0">
          <FileText size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-[15px] text-text-primary">
            Tax Year Summary
          </p>
          <p className="text-[13px] text-text-secondary">
            One-page printable report — income, expenses by category, net profit per property.
          </p>
        </div>
        <ArrowRight size={18} className="text-text-muted shrink-0" />
      </Link>

      {/* Custom export */}
      <div className="cs-card p-6 mb-8">
        <h2 className="cs-subheading mb-4">Generate Report</h2>

        <div className="space-y-5">
          {/* Scope */}
          <div>
            <label className="cs-label block mb-2">Scope</label>
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="scope"
                  checked={scope === "estate"}
                  onChange={() => setScope("estate")}
                  className="accent-accent w-4 h-4"
                />
                <span className="text-[15px]">Full Estate</span>
              </label>
              {properties.map((p) => (
                <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="scope"
                    checked={scope === p.id}
                    onChange={() => setScope(p.id)}
                    className="accent-accent w-4 h-4"
                  />
                  <span className="text-[15px]">{p.nickname || p.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Period */}
          <div>
            <label className="cs-label block mb-2">Period</label>
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="period"
                  checked={period === "tax_year"}
                  onChange={() => setPeriod("tax_year")}
                  className="accent-accent w-4 h-4"
                />
                <span className="text-[15px]">Tax Year (6 Apr - 5 Apr)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="period"
                  checked={period === "calendar_year"}
                  onChange={() => setPeriod("calendar_year")}
                  className="accent-accent w-4 h-4"
                />
                <span className="text-[15px]">Calendar Year {currentYear}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="period"
                  checked={period === "custom"}
                  onChange={() => setPeriod("custom")}
                  className="accent-accent w-4 h-4"
                />
                <span className="text-[15px]">Custom Range</span>
              </label>
            </div>
            {period === "custom" && (
              <div className="flex gap-3 mt-3">
                <div>
                  <label className="text-xs text-text-muted block mb-1">From</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-text-muted block mb-1">To</label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="px-3 py-2 min-h-[40px] border border-border rounded bg-surface text-text-primary text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-2">
            <button
              onClick={() => handleExport("transactions")}
              disabled={exporting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded text-[15px] font-medium bg-accent text-white hover:bg-accent/90 disabled:opacity-50 transition-colors"
            >
              <Download size={16} />
              {exporting ? "Generating..." : "Download CSV"}
            </button>
          </div>
        </div>
      </div>

      {/* Quick exports */}
      <div className="cs-card p-6">
        <h2 className="cs-subheading mb-4">Quick Exports</h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2">
            <span className="text-[15px] text-text-primary">
              This Month ({formatMonth(currentMonth)})
            </span>
            <button
              onClick={() => handleQuickExport(currentMonth)}
              disabled={exporting}
              className="px-3 py-1.5 rounded text-sm font-medium text-accent border border-accent/30 hover:bg-accent-light transition-colors disabled:opacity-50"
            >
              CSV
            </button>
          </div>
          <div className="flex items-center justify-between py-2 border-t border-border">
            <span className="text-[15px] text-text-primary">
              Last Month ({formatMonth(prevMonth)})
            </span>
            <button
              onClick={() => handleQuickExport(prevMonth)}
              disabled={exporting}
              className="px-3 py-1.5 rounded text-sm font-medium text-accent border border-accent/30 hover:bg-accent-light transition-colors disabled:opacity-50"
            >
              CSV
            </button>
          </div>
          <div className="flex items-center justify-between py-2 border-t border-border">
            <span className="text-[15px] text-text-primary">
              Unreimbursed Payments
            </span>
            <button
              onClick={() => handleExport("reimbursements")}
              disabled={exporting}
              className="px-3 py-1.5 rounded text-sm font-medium text-accent border border-accent/30 hover:bg-accent-light transition-colors disabled:opacity-50"
            >
              CSV
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
