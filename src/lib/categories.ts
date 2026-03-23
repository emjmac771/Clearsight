export const INCOME_CATEGORIES = [
  { value: "rent", label: "Rent" },
  { value: "arrears_received", label: "Arrears Received" },
  { value: "deposit_transfer", label: "Deposit Transfer" },
  { value: "insurance_claim", label: "Insurance Claim" },
  { value: "sale_proceeds", label: "Sale Proceeds" },
  { value: "other_income", label: "Other Income" },
] as const;

export const EXPENSE_CATEGORIES = [
  { value: "mortgage", label: "Mortgage" },
  { value: "management_fee", label: "Management Fee" },
  { value: "letting_fee", label: "Letting Fee" },
  { value: "service_charge", label: "Service Charge" },
  { value: "ground_rent", label: "Ground Rent" },
  { value: "maintenance", label: "Maintenance" },
  { value: "repairs", label: "Repairs" },
  { value: "contractor", label: "Contractor" },
  { value: "materials", label: "Materials" },
  { value: "licensing", label: "Licensing" },
  { value: "insurance", label: "Insurance" },
  { value: "utilities", label: "Utilities" },
  { value: "council_tax", label: "Council Tax" },
  { value: "legal", label: "Legal" },
  { value: "accounting", label: "Accounting" },
  { value: "bank_charges", label: "Bank Charges" },
  { value: "other_expense", label: "Other Expense" },
] as const;

export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number]["value"];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]["value"];
export type TransactionCategory = IncomeCategory | ExpenseCategory;

export function getCategoryLabel(value: string): string {
  const cat = ALL_CATEGORIES.find((c) => c.value === value);
  return cat?.label ?? value;
}

export function getCategoriesForType(type: "income" | "expense") {
  return type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}
