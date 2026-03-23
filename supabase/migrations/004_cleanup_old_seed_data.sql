-- ============================================================
-- Migration 004: Remove old seed data (rows without user_id)
-- Run this AFTER migration 003 to clean up pre-auth data.
-- ============================================================

DELETE FROM agent_memories WHERE user_id IS NULL;
DELETE FROM monthly_snapshots WHERE user_id IS NULL;
DELETE FROM reimbursements WHERE user_id IS NULL;
DELETE FROM documents WHERE user_id IS NULL;
DELETE FROM transactions WHERE user_id IS NULL;
DELETE FROM estate_settings WHERE user_id IS NULL;
DELETE FROM properties WHERE user_id IS NULL;
