import type {
  Property,
  Transaction,
  Document,
  Reimbursement,
  EstateSettings,
} from "@/types";

async function getServerClient() {
  const { createClient } = await import("@/lib/supabase/server");
  return createClient();
}

async function getUserId(): Promise<string> {
  const supabase = await getServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return user.id;
}

export async function getProperties(): Promise<Property[]> {
  const supabase = await getServerClient();
  const { data } = await supabase
    .from("properties")
    .select("*")
    .order("created_at", { ascending: true });
  return data || [];
}

export async function getTransactions(filters?: {
  month?: string;
  propertyId?: string;
  type?: "income" | "expense";
  category?: string;
  fromDate?: string;
  toDate?: string;
}): Promise<Transaction[]> {
  const supabase = await getServerClient();
  let query = supabase.from("transactions").select("*");
  if (filters?.month) query = query.eq("month", filters.month);
  if (filters?.propertyId)
    query = query.eq("property_id", filters.propertyId);
  if (filters?.type) query = query.eq("type", filters.type);
  if (filters?.category) query = query.eq("category", filters.category);
  if (filters?.fromDate) query = query.gte("date", filters.fromDate);
  if (filters?.toDate) query = query.lte("date", filters.toDate);
  const { data } = await query.order("date", { ascending: false });
  return data || [];
}

export async function getReimbursements(
  statusFilter?: string
): Promise<Reimbursement[]> {
  const supabase = await getServerClient();
  let query = supabase.from("reimbursements").select("*");
  if (statusFilter) query = query.eq("status", statusFilter);
  const { data } = await query.order("date_paid", { ascending: false });
  return data || [];
}

export async function getSettings(): Promise<EstateSettings | null> {
  const supabase = await getServerClient();
  const { data } = await supabase
    .from("estate_settings")
    .select("*")
    .limit(1)
    .single();
  return data;
}

export async function addTransaction(
  t: Omit<Transaction, "id" | "created_at">
): Promise<Transaction> {
  const supabase = await getServerClient();
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("transactions")
    .insert({ ...t, user_id: userId })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function addReimbursement(
  r: Omit<Reimbursement, "id" | "created_at">
): Promise<Reimbursement> {
  const supabase = await getServerClient();
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("reimbursements")
    .insert({ ...r, user_id: userId })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function addTransactionBatch(
  transactions: Omit<Transaction, "id" | "created_at">[]
): Promise<Transaction[]> {
  const supabase = await getServerClient();
  const userId = await getUserId();
  const withUser = transactions.map((t) => ({ ...t, user_id: userId }));
  const { data, error } = await supabase
    .from("transactions")
    .insert(withUser)
    .select();
  if (error) throw new Error(error.message);
  return data || [];
}

export async function addDocument(
  d: Omit<Document, "id" | "created_at" | "upload_date">
): Promise<Document> {
  const supabase = await getServerClient();
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("documents")
    .insert({ ...d, user_id: userId })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateReimbursement(
  id: string,
  updates: Partial<Reimbursement>
): Promise<Reimbursement | null> {
  const supabase = await getServerClient();
  const { data } = await supabase
    .from("reimbursements")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  return data;
}
