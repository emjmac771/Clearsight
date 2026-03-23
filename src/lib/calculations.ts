import type { Transaction, Reimbursement } from "@/types";

export interface SafeSurplusInput {
  rentReceivedPence: number;
  mortgagePence: number;
  managementFeesPence: number;
  serviceChargePence: number;
  groundRentPence: number;
  maintenancePence: number;
  licensingPence: number;
  otherExpensesPence: number;
  unreimbursedPersonalPence: number;
  taxReservePercent: number;
}

export interface SafeSurplusBreakdownItem {
  label: string;
  amountPence: number;
  isDeduction: boolean;
}

export interface SafeSurplusResult {
  grossIncomePence: number;
  totalExpensesPence: number;
  netBeforeReservePence: number;
  taxReservePence: number;
  unreimbursedPence: number;
  safeSurplusPence: number;
  breakdown: SafeSurplusBreakdownItem[];
}

export function calculateSafeSurplus(input: SafeSurplusInput): SafeSurplusResult {
  const grossIncome = input.rentReceivedPence;

  const totalExpenses =
    input.mortgagePence +
    input.managementFeesPence +
    input.serviceChargePence +
    input.groundRentPence +
    input.maintenancePence +
    input.licensingPence +
    input.otherExpensesPence;

  const netBeforeReserve = grossIncome - totalExpenses;

  const taxReserve = Math.round(
    (grossIncome * input.taxReservePercent) / 100
  );

  const safeSurplus =
    netBeforeReserve - input.unreimbursedPersonalPence - taxReserve;

  return {
    grossIncomePence: grossIncome,
    totalExpensesPence: totalExpenses,
    netBeforeReservePence: netBeforeReserve,
    taxReservePence: taxReserve,
    unreimbursedPence: input.unreimbursedPersonalPence,
    safeSurplusPence: safeSurplus,
    breakdown: [
      { label: "Rent Received", amountPence: grossIncome, isDeduction: false },
      { label: "Mortgage", amountPence: input.mortgagePence, isDeduction: true },
      { label: "Management Fees", amountPence: input.managementFeesPence, isDeduction: true },
      { label: "Service Charge", amountPence: input.serviceChargePence, isDeduction: true },
      { label: "Ground Rent", amountPence: input.groundRentPence, isDeduction: true },
      { label: "Maintenance", amountPence: input.maintenancePence, isDeduction: true },
      { label: "Licensing", amountPence: input.licensingPence, isDeduction: true },
      { label: "Other Expenses", amountPence: input.otherExpensesPence, isDeduction: true },
      { label: "Unreimbursed Payments", amountPence: input.unreimbursedPersonalPence, isDeduction: true },
      { label: `Tax Reserve (${input.taxReservePercent}%)`, amountPence: taxReserve, isDeduction: true },
    ],
  };
}

/**
 * Aggregate transactions by category for a given month/property
 */
export function aggregateByCategory(
  transactions: Transaction[]
): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const t of transactions) {
    totals[t.category] = (totals[t.category] || 0) + t.amount_pence;
  }
  return totals;
}

/**
 * Build SafeSurplusInput from transactions and reimbursements
 */
export function buildSurplusInput(
  transactions: Transaction[],
  reimbursements: Reimbursement[],
  taxReservePercent: number
): SafeSurplusInput {
  const income = transactions.filter((t) => t.type === "income");
  const expenses = transactions.filter((t) => t.type === "expense");

  const sumCategory = (txns: Transaction[], ...cats: string[]) =>
    txns
      .filter((t) => cats.includes(t.category))
      .reduce((sum, t) => sum + t.amount_pence, 0);

  const rentReceived = sumCategory(income, "rent", "arrears_received");
  const mortgage = sumCategory(expenses, "mortgage");
  const managementFees = sumCategory(expenses, "management_fee", "letting_fee");
  const serviceCharge = sumCategory(expenses, "service_charge");
  const groundRent = sumCategory(expenses, "ground_rent");
  const maintenance = sumCategory(expenses, "maintenance", "repairs", "contractor", "materials");
  const licensing = sumCategory(expenses, "licensing");

  const knownCategories = [
    "mortgage", "management_fee", "letting_fee", "service_charge",
    "ground_rent", "maintenance", "repairs", "contractor", "materials", "licensing",
  ];
  const otherExpenses = expenses
    .filter((t) => !knownCategories.includes(t.category))
    .reduce((sum, t) => sum + t.amount_pence, 0);

  const unreimbursed = reimbursements
    .filter((r) => r.status !== "repaid")
    .reduce((sum, r) => sum + (r.amount_pence - (r.amount_repaid_pence || 0)), 0);

  return {
    rentReceivedPence: rentReceived,
    mortgagePence: mortgage,
    managementFeesPence: managementFees,
    serviceChargePence: serviceCharge,
    groundRentPence: groundRent,
    maintenancePence: maintenance,
    licensingPence: licensing,
    otherExpensesPence: otherExpenses,
    unreimbursedPersonalPence: unreimbursed,
    taxReservePercent,
  };
}
