-- Clearsight — Migration 002
-- Adds agent_memories table, RLS policies, and proper seed data.
-- Run this in the Supabase SQL Editor after 001_initial_schema.sql.

-- ============================================================
-- Agent Memories (assistant personalisation + learned preferences)
-- ============================================================
CREATE TABLE IF NOT EXISTS agent_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_agent_memories_key ON agent_memories(key);

-- ============================================================
-- Row Level Security — enable on all tables
-- For now, allow all operations (no auth).
-- When auth is added later, swap these for proper user-scoped policies.
-- ============================================================
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE reimbursements ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE estate_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_memories ENABLE ROW LEVEL SECURITY;

-- Open policies (single-user app, no auth required)
CREATE POLICY "Allow all on properties" ON properties FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on transactions" ON transactions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on documents" ON documents FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on reimbursements" ON reimbursements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on monthly_snapshots" ON monthly_snapshots FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on estate_settings" ON estate_settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on agent_memories" ON agent_memories FOR ALL USING (true) WITH CHECK (true);

-- ============================================================
-- Seed: Assistant defaults
-- ============================================================
INSERT INTO agent_memories (key, value) VALUES
  ('payment_habit', 'When paying for maintenance or emergency repairs, mum usually pays from her personal card and needs reimbursement from the estate.'),
  ('communication_style', 'Mum prefers simple, clear language. Avoid financial jargon. Explain what things mean when first mentioned.')
ON CONFLICT (key) DO NOTHING;
