"use client";

import Link from "next/link";
import { CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { Property, Transaction } from "@/types";

interface RentStatusWidgetProps {
  properties: Property[];
  transactions: Transaction[];
  selectedMonth: string;
}

type RentStatus =
  | { kind: "paid"; date: string; amountPence: number }
  | { kind: "partial"; receivedPence: number; expectedPence: number }
  | { kind: "overdue"; daysLate: number; expectedPence: number }
  | { kind: "upcoming"; expectedPence: number };

function computeStatus(
  property: Property,
  transactions: Transaction[],
  selectedMonth: string
): RentStatus | null {
  if (property.monthly_rent_pence <= 0) return null;

  const rentTxns = transactions.filter(
    (t) =>
      t.property_id === property.id &&
      t.type === "income" &&
      t.category === "rent" &&
      t.month === selectedMonth
  );
  const received = rentTxns.reduce((sum, t) => sum + t.amount_pence, 0);
  const expected = property.monthly_rent_pence;

  if (received >= expected) {
    const latest = rentTxns.sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    return { kind: "paid", date: latest.date, amountPence: received };
  }

  if (received > 0) {
    return { kind: "partial", receivedPence: received, expectedPence: expected };
  }

  const [year, month] = selectedMonth.split("-").map(Number);
  const now = new Date();
  const isCurrentMonth =
    now.getFullYear() === year && now.getMonth() + 1 === month;

  if (!isCurrentMonth) {
    if (
      now.getFullYear() > year ||
      (now.getFullYear() === year && now.getMonth() + 1 > month)
    ) {
      const lastDayOfMonth = new Date(year, month, 0);
      const daysLate = Math.floor(
        (now.getTime() - lastDayOfMonth.getTime()) / (1000 * 60 * 60 * 24)
      );
      return { kind: "overdue", daysLate, expectedPence: expected };
    }
    return { kind: "upcoming", expectedPence: expected };
  }

  const dayOfMonth = now.getDate();
  if (dayOfMonth > 5) {
    return { kind: "overdue", daysLate: dayOfMonth - 1, expectedPence: expected };
  }
  return { kind: "upcoming", expectedPence: expected };
}

function StatusRow({
  property,
  status,
}: {
  property: Property;
  status: RentStatus;
}) {
  const name = property.nickname || property.name;

  let icon;
  let label;
  let color;

  switch (status.kind) {
    case "paid": {
      const d = new Date(status.date);
      icon = <CheckCircle2 size={18} className="text-success" />;
      label = `Received ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · ${formatCurrency(status.amountPence)}`;
      color = "text-success";
      break;
    }
    case "partial":
      icon = <Clock size={18} className="text-warning" />;
      label = `Part-paid · ${formatCurrency(status.receivedPence)} of ${formatCurrency(status.expectedPence)}`;
      color = "text-warning";
      break;
    case "overdue":
      icon = <AlertTriangle size={18} className="text-destructive" />;
      label = `${status.daysLate} day${status.daysLate === 1 ? "" : "s"} late · ${formatCurrency(status.expectedPence)} due`;
      color = "text-destructive";
      break;
    case "upcoming":
      icon = <Clock size={18} className="text-text-muted" />;
      label = `Due this month · ${formatCurrency(status.expectedPence)}`;
      color = "text-text-secondary";
      break;
  }

  return (
    <Link
      href={`/property/${property.id}`}
      className="flex items-center justify-between py-2 px-3 rounded hover:bg-surface-elevated transition-colors"
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon}
        <span className="text-[14px] font-medium text-text-primary truncate">
          {name}
        </span>
      </div>
      <span className={`text-[13px] ${color}`}>{label}</span>
    </Link>
  );
}

export function RentStatusWidget({
  properties,
  transactions,
  selectedMonth,
}: RentStatusWidgetProps) {
  const rows = properties
    .filter((p) => p.active && p.monthly_rent_pence > 0)
    .map((p) => ({
      property: p,
      status: computeStatus(p, transactions, selectedMonth),
    }))
    .filter(
      (r): r is { property: Property; status: RentStatus } => r.status !== null
    );

  if (rows.length === 0) return null;

  return (
    <div className="cs-card p-4 mb-6">
      <h2 className="cs-label text-xs mb-2 px-1">Rent This Month</h2>
      <div className="space-y-0.5">
        {rows.map(({ property, status }) => (
          <StatusRow key={property.id} property={property} status={status} />
        ))}
      </div>
    </div>
  );
}
