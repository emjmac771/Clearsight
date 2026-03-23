-- ============================================================
-- Migration 003: Add user_id to all tables + proper RLS
-- Paste this into Supabase SQL Editor AFTER mum has signed up.
-- ============================================================

-- 1. Add user_id column to all tables
ALTER TABLE properties ADD COLUMN user_id UUID REFERENCES auth.users(id);
ALTER TABLE transactions ADD COLUMN user_id UUID REFERENCES auth.users(id);
ALTER TABLE documents ADD COLUMN user_id UUID REFERENCES auth.users(id);
ALTER TABLE reimbursements ADD COLUMN user_id UUID REFERENCES auth.users(id);
ALTER TABLE monthly_snapshots ADD COLUMN user_id UUID REFERENCES auth.users(id);
ALTER TABLE estate_settings ADD COLUMN user_id UUID REFERENCES auth.users(id);
ALTER TABLE agent_memories ADD COLUMN user_id UUID REFERENCES auth.users(id);

-- 2. Drop the old "allow all" key constraint and policies
ALTER TABLE agent_memories DROP CONSTRAINT IF EXISTS agent_memories_key_key;

-- 3. Add composite unique constraint (key per user)
ALTER TABLE agent_memories ADD CONSTRAINT agent_memories_user_key_unique UNIQUE(user_id, key);

-- 4. Drop old open policies
DROP POLICY IF EXISTS "Allow all on properties" ON properties;
DROP POLICY IF EXISTS "Allow all on transactions" ON transactions;
DROP POLICY IF EXISTS "Allow all on documents" ON documents;
DROP POLICY IF EXISTS "Allow all on reimbursements" ON reimbursements;
DROP POLICY IF EXISTS "Allow all on monthly_snapshots" ON monthly_snapshots;
DROP POLICY IF EXISTS "Allow all on estate_settings" ON estate_settings;
DROP POLICY IF EXISTS "Allow all on agent_memories" ON agent_memories;

-- 5. Create strict RLS policies — each user only sees their own data
CREATE POLICY "Users see own properties" ON properties FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users see own transactions" ON transactions FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users see own documents" ON documents FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users see own reimbursements" ON reimbursements FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users see own snapshots" ON monthly_snapshots FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users see own settings" ON estate_settings FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users see own memories" ON agent_memories FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 6. Indexes on user_id for fast lookups
CREATE INDEX idx_properties_user ON properties(user_id);
CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_documents_user ON documents(user_id);
CREATE INDEX idx_reimbursements_user ON reimbursements(user_id);
CREATE INDEX idx_snapshots_user ON monthly_snapshots(user_id);
CREATE INDEX idx_settings_user ON estate_settings(user_id);
CREATE INDEX idx_memories_user ON agent_memories(user_id);
