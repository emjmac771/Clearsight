"use client";

import { create } from "zustand";
import { createBrowserClient } from "@supabase/ssr";
import type {
  Property,
  Transaction,
  Document,
  Reimbursement,
  EstateSettings,
} from "@/types";
import { getCurrentMonth } from "@/lib/format";

function getSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

interface ClearsightStore {
  properties: Property[];
  transactions: Transaction[];
  documents: Document[];
  reimbursements: Reimbursement[];
  settings: EstateSettings | null;
  selectedMonth: string;
  isLoading: boolean;
  isDemoMode: boolean;

  loadProperties: () => Promise<void>;
  loadTransactions: (month?: string, propertyId?: string) => Promise<void>;
  loadAllTransactions: (propertyId?: string, fromDate?: string, toDate?: string) => Promise<void>;
  loadDocuments: (propertyId?: string, month?: string) => Promise<void>;
  loadReimbursements: () => Promise<void>;
  loadSettings: () => Promise<void>;
  loadAll: () => Promise<void>;

  addTransaction: (t: Omit<Transaction, "id" | "created_at">) => Promise<Transaction | null>;
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  addDocument: (d: Omit<Document, "id" | "created_at" | "upload_date">) => Promise<Document | null>;
  deleteDocument: (id: string) => Promise<void>;

  addReimbursement: (r: Omit<Reimbursement, "id" | "created_at">) => Promise<void>;
  updateReimbursement: (id: string, updates: Partial<Reimbursement>) => Promise<void>;

  addProperty: (p: Omit<Property, "id" | "created_at">) => Promise<Property | null>;
  updateProperty: (id: string, updates: Partial<Property>) => Promise<void>;
  deleteProperty: (id: string) => Promise<void>;
  updateSettings: (updates: Partial<EstateSettings>) => Promise<void>;

  setSelectedMonth: (month: string) => void;
}

export const useStore = create<ClearsightStore>((set, get) => ({
  properties: [],
  transactions: [],
  documents: [],
  reimbursements: [],
  settings: null,
  selectedMonth: getCurrentMonth(),
  isLoading: false,
  isDemoMode: false,

  setSelectedMonth: (month) => set({ selectedMonth: month }),

  loadProperties: async () => {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("properties")
      .select("*")
      .order("created_at", { ascending: true });
    if (data) set({ properties: data });
  },

  loadTransactions: async (month?: string, propertyId?: string) => {
    const supabase = getSupabase();
    let query = supabase.from("transactions").select("*");
    if (month) query = query.eq("month", month);
    if (propertyId) query = query.eq("property_id", propertyId);
    const { data } = await query.order("date", { ascending: false });
    if (data) set({ transactions: data });
  },

  loadAllTransactions: async (propertyId?: string, fromDate?: string, toDate?: string) => {
    const supabase = getSupabase();
    let query = supabase.from("transactions").select("*");
    if (propertyId) query = query.eq("property_id", propertyId);
    if (fromDate) query = query.gte("date", fromDate);
    if (toDate) query = query.lte("date", toDate);
    const { data } = await query.order("date", { ascending: false });
    if (data) set({ transactions: data });
  },

  loadDocuments: async (propertyId?: string, month?: string) => {
    const supabase = getSupabase();
    let query = supabase.from("documents").select("*");
    if (propertyId) query = query.eq("property_id", propertyId);
    if (month) query = query.eq("month", month);
    const { data } = await query.order("upload_date", { ascending: false });
    if (data) set({ documents: data });
  },

  loadReimbursements: async () => {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("reimbursements")
      .select("*")
      .order("date_paid", { ascending: false });
    if (data) set({ reimbursements: data });
  },

  loadSettings: async () => {
    const supabase = getSupabase();
    const { data } = await supabase.from("estate_settings").select("*").limit(1).single();
    if (data) set({ settings: data });
  },

  loadAll: async () => {
    set({ isLoading: true });
    const state = get();
    await Promise.all([
      state.loadProperties(),
      state.loadTransactions(state.selectedMonth),
      state.loadDocuments(),
      state.loadReimbursements(),
      state.loadSettings(),
    ]);
    set({ isLoading: false });
  },

  addTransaction: async (t) => {
    const supabase = getSupabase();
    const { data, error } = await supabase.from("transactions").insert(t).select().single();
    if (data && !error) {
      set((s) => ({ transactions: [data, ...s.transactions] }));
      return data;
    }
    return null;
  },

  updateTransaction: async (id, updates) => {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("transactions")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (data) {
      set((s) => ({
        transactions: s.transactions.map((t) => (t.id === id ? data : t)),
      }));
    }
  },

  deleteTransaction: async (id) => {
    const supabase = getSupabase();
    await supabase.from("transactions").delete().eq("id", id);
    set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) }));
  },

  addDocument: async (d) => {
    const supabase = getSupabase();
    const { data, error } = await supabase.from("documents").insert(d).select().single();
    if (data && !error) {
      set((s) => ({ documents: [data, ...s.documents] }));
      return data;
    }
    return null;
  },

  deleteDocument: async (id) => {
    const supabase = getSupabase();
    await supabase.from("documents").delete().eq("id", id);
    set((s) => ({ documents: s.documents.filter((d) => d.id !== id) }));
  },

  addReimbursement: async (r) => {
    const supabase = getSupabase();
    const { data } = await supabase.from("reimbursements").insert(r).select().single();
    if (data) {
      set((s) => ({ reimbursements: [data, ...s.reimbursements] }));
    }
  },

  updateReimbursement: async (id, updates) => {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("reimbursements")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (data) {
      set((s) => ({
        reimbursements: s.reimbursements.map((r) => (r.id === id ? data : r)),
      }));
    }
  },

  addProperty: async (p) => {
    const supabase = getSupabase();
    const { data, error } = await supabase.from("properties").insert(p).select().single();
    if (data && !error) {
      set((s) => ({ properties: [...s.properties, data] }));
      return data;
    }
    return null;
  },

  updateProperty: async (id, updates) => {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("properties")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (data) {
      set((s) => ({
        properties: s.properties.map((p) => (p.id === id ? data : p)),
      }));
    }
  },

  deleteProperty: async (id) => {
    const supabase = getSupabase();
    await supabase.from("transactions").delete().eq("property_id", id);
    await supabase.from("reimbursements").delete().eq("property_id", id);
    await supabase.from("properties").delete().eq("id", id);
    set((s) => ({
      properties: s.properties.filter((p) => p.id !== id),
      transactions: s.transactions.filter((t) => t.property_id !== id),
      reimbursements: s.reimbursements.filter((r) => r.property_id !== id),
    }));
  },

  updateSettings: async (updates) => {
    const supabase = getSupabase();
    const settings = get().settings;
    if (!settings) return;
    const { data } = await supabase
      .from("estate_settings")
      .update(updates)
      .eq("id", settings.id)
      .select()
      .single();
    if (data) set({ settings: data });
  },
}));
