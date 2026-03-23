import type { Transaction, Reimbursement, Property } from "@/types";
import { formatDateUK, formatMonth, formatCurrency } from "./format";
import { getCategoryLabel } from "./categories";

interface ExportOptions {
  transactions: Transaction[];
  reimbursements?: Reimbursement[];
  properties: Property[];
  scope: "estate" | string; // "estate" or property_id
  format: "csv" | "xlsx";
}

/**
 * Generate CSV content from transactions
 */
export function generateCSV(options: ExportOptions): string {
  const { transactions, properties } = options;

  const headers = [
    "Date",
    "Month",
    "Property",
    "Type",
    "Category",
    "Description",
    "Supplier",
    "Amount (GBP)",
    "Paid From",
    "Recurring",
    "Notes",
    "Document Linked",
  ];

  const propertyMap = new Map(properties.map((p) => [p.id, p.name]));

  const rows = transactions.map((t) => [
    formatDateUK(t.date),
    formatMonth(t.month),
    propertyMap.get(t.property_id) || "",
    t.type === "income" ? "Income" : "Expense",
    getCategoryLabel(t.category),
    escapeCsvField(t.description),
    escapeCsvField(t.supplier),
    (t.amount_pence / 100).toFixed(2),
    t.paid_from === "estate" ? "Estate" : "Personal",
    t.recurring ? "Yes" : "No",
    escapeCsvField(t.notes),
    t.linked_document_id ? "Yes" : "No",
  ]);

  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\n");

  return csvContent;
}

/**
 * Generate reimbursements CSV
 */
export function generateReimbursementsCSV(
  reimbursements: Reimbursement[],
  properties: Property[]
): string {
  const headers = [
    "Date Paid",
    "Paid By",
    "Property",
    "Reason",
    "Amount (GBP)",
    "Status",
    "Amount Repaid (GBP)",
    "Date Repaid",
    "Notes",
  ];

  const propertyMap = new Map(properties.map((p) => [p.id, p.name]));

  const rows = reimbursements.map((r) => [
    formatDateUK(r.date_paid),
    escapeCsvField(r.paid_by_person),
    propertyMap.get(r.property_id || "") || "",
    escapeCsvField(r.reason),
    (r.amount_pence / 100).toFixed(2),
    r.status.replace(/_/g, " "),
    (r.amount_repaid_pence / 100).toFixed(2),
    r.date_repaid ? formatDateUK(r.date_repaid) : "",
    escapeCsvField(r.notes),
  ]);

  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
}

function escapeCsvField(value: string): string {
  if (!value) return "";
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Download a CSV string as a file
 */
export function downloadCSV(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
