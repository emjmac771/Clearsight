/**
 * Format pence as GBP string: 150000 → "£1,500.00"
 */
export function formatCurrency(pence: number): string {
  const pounds = pence / 100;
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
  }).format(pounds);
}

/**
 * Format pence with sign: positive = "+£1,500.00", negative = "-£300.00"
 */
export function formatCurrencySigned(pence: number, type?: "income" | "expense"): string {
  if (type === "income") return "+" + formatCurrency(pence);
  if (type === "expense") return "-" + formatCurrency(pence);
  const prefix = pence >= 0 ? "+" : "-";
  return prefix + formatCurrency(Math.abs(pence));
}

/**
 * Format date string to UK format: "2026-03-15" → "15/03/2026"
 */
export function formatDateUK(isoDate: string): string {
  const d = new Date(isoDate + "T00:00:00");
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Format month: "2026-03" → "Mar 2026"
 */
export function formatMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-");
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
}

/**
 * Format month long: "2026-03" → "March 2026"
 */
export function formatMonthLong(yearMonth: string): string {
  const [year, month] = yearMonth.split("-");
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

/**
 * Get current month as "YYYY-MM"
 */
export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Get previous month as "YYYY-MM"
 */
export function getPreviousMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const d = new Date(year, month - 2);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Get next month as "YYYY-MM"
 */
export function getNextMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const d = new Date(year, month);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Parse GBP input to pence: "1,500.00" → 150000
 */
export function parseCurrencyToPence(input: string): number {
  const cleaned = input.replace(/[^0-9.]/g, "");
  return Math.round(parseFloat(cleaned || "0") * 100);
}

/**
 * Format pence to pounds string for input: 150000 → "1500.00"
 */
export function penceToPoundsString(pence: number): string {
  return (pence / 100).toFixed(2);
}

/**
 * Get date as YYYY-MM from a date string
 */
export function dateToMonth(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Get today's date as YYYY-MM-DD
 */
export function getTodayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
