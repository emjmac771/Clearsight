export type TransactionType = "income" | "expense";
export type PaidFrom = "estate" | "personal";
export type ReimbursementStatus = "unpaid" | "partially_repaid" | "repaid";

export interface Property {
  id: string;
  name: string;
  address: string;
  nickname: string;
  active: boolean;
  tenant_name: string;
  agent_name: string;
  monthly_rent_pence: number;
  mortgage_monthly_pence: number;
  notes: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  property_id: string;
  date: string;
  month: string;
  type: TransactionType;
  category: string;
  description: string;
  amount_pence: number;
  paid_from: PaidFrom;
  supplier: string;
  recurring: boolean;
  linked_document_id: string | null;
  notes: string;
  created_at: string;
}

export interface Document {
  id: string;
  property_id: string | null;
  month: string;
  category: string;
  supplier: string;
  description: string;
  amount_pence: number | null;
  file_url: string;
  file_name: string;
  file_type: string;
  file_size_bytes: number | null;
  linked_transaction_id: string | null;
  upload_date: string;
  created_at: string;
}

export interface Reimbursement {
  id: string;
  property_id: string | null;
  date_paid: string;
  paid_by_person: string;
  reason: string;
  amount_pence: number;
  linked_document_id: string | null;
  linked_transaction_id: string | null;
  status: ReimbursementStatus;
  amount_repaid_pence: number;
  date_repaid: string | null;
  notes: string;
  created_at: string;
}

export interface EstateSettings {
  id: string;
  estate_name: string;
  tax_reserve_percent: number;
  default_currency: string;
  financial_year_start_month: number;
  notes: string;
  created_at: string;
}

export interface Alert {
  id: string;
  type: "warning" | "info" | "error";
  property_id: string | null;
  message: string;
}
