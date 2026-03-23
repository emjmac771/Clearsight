-- ============================================================
-- CLEARSIGHT — Full Database Setup
-- Paste this entire file into the Supabase SQL Editor and run.
-- ============================================================

-- Custom types
CREATE TYPE transaction_type AS ENUM ('income', 'expense');
CREATE TYPE paid_from AS ENUM ('estate', 'personal');
CREATE TYPE reimbursement_status AS ENUM ('unpaid', 'partially_repaid', 'repaid');

-- ============================================================
-- Tables
-- ============================================================

-- Properties
CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  nickname TEXT DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  tenant_name TEXT DEFAULT '',
  agent_name TEXT DEFAULT '',
  monthly_rent_pence INT DEFAULT 0,
  mortgage_monthly_pence INT DEFAULT 0,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Transactions
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  month TEXT NOT NULL,
  type transaction_type NOT NULL,
  category TEXT NOT NULL,
  description TEXT DEFAULT '',
  amount_pence INT NOT NULL CHECK (amount_pence >= 0),
  paid_from paid_from NOT NULL DEFAULT 'estate',
  supplier TEXT DEFAULT '',
  recurring BOOLEAN DEFAULT false,
  linked_document_id UUID,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Documents (uploaded receipts, invoices)
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  month TEXT DEFAULT '',
  category TEXT DEFAULT '',
  supplier TEXT DEFAULT '',
  description TEXT DEFAULT '',
  amount_pence INT,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT DEFAULT '',
  file_size_bytes INT,
  linked_transaction_id UUID,
  upload_date TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Reimbursements
CREATE TABLE reimbursements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE,
  date_paid DATE NOT NULL,
  paid_by_person TEXT NOT NULL,
  reason TEXT NOT NULL,
  amount_pence INT NOT NULL CHECK (amount_pence >= 0),
  linked_document_id UUID,
  linked_transaction_id UUID,
  status reimbursement_status NOT NULL DEFAULT 'unpaid',
  amount_repaid_pence INT DEFAULT 0,
  date_repaid DATE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Monthly Snapshots (for historical summaries)
CREATE TABLE monthly_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID REFERENCES properties(id) ON DELETE CASCADE NOT NULL,
  month TEXT NOT NULL,
  rent_received_pence INT DEFAULT 0,
  expenses_total_pence INT DEFAULT 0,
  mortgage_pence INT DEFAULT 0,
  service_charge_pence INT DEFAULT 0,
  ground_rent_pence INT DEFAULT 0,
  management_fee_pence INT DEFAULT 0,
  maintenance_pence INT DEFAULT 0,
  licensing_pence INT DEFAULT 0,
  other_expenses_pence INT DEFAULT 0,
  reimbursements_outstanding_pence INT DEFAULT 0,
  tax_reserve_pence INT DEFAULT 0,
  safe_surplus_pence INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(property_id, month)
);

-- Estate Settings
CREATE TABLE estate_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  estate_name TEXT DEFAULT 'Estate',
  tax_reserve_percent INT DEFAULT 20,
  default_currency TEXT DEFAULT 'GBP',
  financial_year_start_month INT DEFAULT 4,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Agent Memories (assistant personalisation + learned preferences)
CREATE TABLE agent_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- Indexes
-- ============================================================
CREATE INDEX idx_transactions_property ON transactions(property_id);
CREATE INDEX idx_transactions_month ON transactions(month);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_category ON transactions(category);
CREATE INDEX idx_transactions_date ON transactions(date);
CREATE INDEX idx_documents_property ON documents(property_id);
CREATE INDEX idx_documents_month ON documents(month);
CREATE INDEX idx_reimbursements_property ON reimbursements(property_id);
CREATE INDEX idx_reimbursements_status ON reimbursements(status);
CREATE INDEX idx_snapshots_property_month ON monthly_snapshots(property_id, month);
CREATE INDEX idx_agent_memories_key ON agent_memories(key);

-- ============================================================
-- Row Level Security
-- Open policies (single-user app, no auth required yet)
-- ============================================================
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE reimbursements ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE estate_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_memories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all on properties" ON properties FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on transactions" ON transactions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on documents" ON documents FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on reimbursements" ON reimbursements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on monthly_snapshots" ON monthly_snapshots FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on estate_settings" ON estate_settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on agent_memories" ON agent_memories FOR ALL USING (true) WITH CHECK (true);

-- ============================================================
-- Seed Data
-- ============================================================

-- 3 Eldon Road flats
INSERT INTO properties (name, address, nickname, tenant_name, agent_name, monthly_rent_pence, mortgage_monthly_pence) VALUES
  ('14 Eldon Road, Flat A', '14 Eldon Road, Flat A, London N8 9SN', 'Flat A', 'James & Sarah Mitchell', 'Foxtons', 155000, 72800),
  ('14 Eldon Road, Flat B', '14 Eldon Road, Flat B, London N8 9SN', 'Flat B', 'Dr Anika Patel', 'Foxtons', 145000, 68500),
  ('14 Eldon Road, Flat C', '14 Eldon Road, Flat C, London N8 9SN', 'Flat C', 'Marcus Cole', 'Foxtons', 135000, 65200);

-- Estate settings
INSERT INTO estate_settings (estate_name, tax_reserve_percent, financial_year_start_month)
VALUES ('Eldon Road Estate', 20, 4);

-- Assistant memory seeds
INSERT INTO agent_memories (key, value) VALUES
  ('payment_habit', 'When paying for maintenance or emergency repairs, mum usually pays from her personal card and needs reimbursement from the estate.'),
  ('communication_style', 'Mum prefers simple, clear language. Avoid financial jargon. Explain what things mean when first mentioned.');
