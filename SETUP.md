# Clearsight — Setup Guide

## What This App Does

Estate finance tracker for managing 3 rental flats at 14 Eldon Road, London N8 9SN. Built for mum to use on her phone (Android). AI chat assistant handles receipts, bank statements, reimbursements, and surplus calculations via natural language.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4
- **State**: Zustand v5
- **Database**: Supabase (PostgreSQL)
- **AI**: Vercel AI SDK v6 + Anthropic Claude Sonnet 4.5
- **Port**: 3048 (dev)

---

## 1. Create Gmail Account for Mum

1. Go to https://accounts.google.com/signup
2. Pick something simple: `firstname.estate@gmail.com` or similar
3. Write down the password somewhere safe
4. This email is used for Supabase signup below

---

## 2. Create Supabase Project

1. Go to https://supabase.com
2. Sign up with the Gmail created above
3. Create a new project:
   - **Name**: `clearsight`
   - **Database password**: generate a strong one, save it
   - **Region**: London (eu-west-2) for lowest latency
4. Wait for the project to finish provisioning (~2 minutes)

---

## 3. Run Database Setup

1. In the Supabase dashboard, go to **SQL Editor**
2. Open the file `supabase/setup.sql` from this repo
3. Paste the entire contents into the editor
4. Click **Run**
5. It creates:
   - 7 tables: `properties`, `transactions`, `documents`, `reimbursements`, `monthly_snapshots`, `estate_settings`, `agent_memories`
   - All indexes
   - RLS policies (open — single user, no auth)
   - Seed data: 3 Eldon Road flats with tenants, agents, rent, mortgage amounts
   - Estate settings: 20% tax reserve, April financial year
   - Assistant memory seeds: payment habits, communication style

---

## 4. Get API Keys

In the Supabase dashboard:

1. Go to **Settings > API**
2. Copy:
   - **Project URL** — looks like `https://xxxxx.supabase.co`
   - **anon/public key** — starts with `eyJ...`
   - **service_role key** — starts with `eyJ...` (keep secret)

---

## 5. Configure Environment

Edit `.env.local` in the clearsight project root:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...your-anon-key...
SUPABASE_SERVICE_ROLE_KEY=eyJ...your-service-role-key...

# AI Agent (Anthropic)
ANTHROPIC_API_KEY=sk-ant-...your-key...
```

### Where to get the Anthropic key
1. Go to https://console.anthropic.com
2. Create an API key
3. Add credits ($5 minimum — this powers the chat assistant)

---

## 6. Start the App

```bash
cd ~/clearsight
npm run dev
```

App runs at http://localhost:3048

When Supabase keys are set, the app automatically switches from demo mode to live data. The yellow "Demo mode" banner disappears.

---

## 7. Deploy for Phone Access

For mum to use on her Android phone, deploy to Vercel:

```bash
cd ~/clearsight
npx vercel
```

Then in Vercel dashboard:
1. Go to the project settings
2. Add all 4 environment variables from `.env.local`
3. Redeploy

She accesses it via the Vercel URL in Chrome on her phone. Add to home screen for app-like experience.

---

## Features

### Chat Assistant
- Bottom-right floating button opens the assistant
- Upload receipts/invoices (photo or PDF) — AI extracts amount, date, supplier, category
- Upload bank statement CSVs — AI categorises and batch-imports
- Ask questions: "How much rent came in?", "What's owed back to me?"
- Records transactions, creates reimbursements, calculates safe surplus
- Learns preferences over time (stored in `agent_memories` table)
- Customisable: rename it, change personality, pick avatar colour (gear icon in chat header)
- Keyboard shortcut: Cmd+J / Ctrl+J to toggle

### Dashboard
- Overview with greeting, alerts, summary cards
- Per-property pages with transaction history
- Transactions page with filters
- Reimbursements tracker (what the estate owes mum)
- Documents page
- Export page

### Property Management
- Rename properties inline (click pencil icon, appears on hover)
- Add/delete properties from overview page
- Rename from sidebar too

---

## Database Schema

| Table | Purpose |
|-------|---------|
| `properties` | 3 flats — name, address, tenant, agent, rent, mortgage |
| `transactions` | All income/expenses, linked to properties |
| `documents` | Uploaded receipts and invoices |
| `reimbursements` | Personal payments the estate owes back |
| `monthly_snapshots` | Historical monthly summaries |
| `estate_settings` | Estate name, tax reserve %, financial year |
| `agent_memories` | Assistant preferences, name, tone, learned patterns |

All monetary amounts stored in **pence** (integer) to avoid floating-point errors.

---

## File Structure

```
clearsight/
  src/
    app/
      api/
        chat/route.ts          — AI chat endpoint (11 tools)
        parse-document/route.ts — Receipt/invoice vision extraction
      page.tsx                  — Overview dashboard
      transactions/page.tsx
      reimbursements/page.tsx
      documents/page.tsx
      export/page.tsx
      property/[id]/page.tsx
    components/
      chat/
        chat-button.tsx         — Floating avatar button
        chat-drawer.tsx         — Chat panel with file upload + settings
        chat-message.tsx        — Message renderer with avatar
        tool-result-card.tsx    — Tool result display cards
      layout/
        app-shell.tsx           — Main layout, chat state
        sidebar.tsx             — Navigation with inline rename
      property-card.tsx         — Property card with rename/delete
    lib/
      agent-data.ts             — Server-side data access (demo/Supabase)
      agent-memory.ts           — Preference storage + persona
      calculations.ts           — Surplus calculation
      categories.ts             — Category labels
      demo-data.ts              — Sample data for demo mode
      format.ts                 — Date/currency formatting
      store.ts                  — Zustand client store
      supabase/
        client.ts               — Browser Supabase client
        server.ts               — Server Supabase client
    types/index.ts              — All TypeScript interfaces
  supabase/
    setup.sql                   — One-shot database setup (paste into SQL Editor)
    migrations/
      001_initial_schema.sql    — Tables, indexes, seed data
      002_agent_memories_and_rls.sql — Agent memories + RLS policies
```

---

## Costs

| Service | Cost |
|---------|------|
| Supabase (free tier) | Free — 500MB DB, 1GB file storage |
| Anthropic API | ~$5-10/month depending on chat usage |
| Vercel (free tier) | Free — hobby plan covers this |
| **Total** | **~$5-10/month** |

---

## Future Additions (When Ready)

- **Supabase Storage**: Store uploaded receipt images/PDFs permanently (currently extracted but not stored)
- **Auth**: Add Supabase Auth so only mum can access her data
- **TrueLayer**: Auto-import bank transactions (needs production onboarding)
- **PDF Export**: Monthly summary PDF for the accountant
- **Notifications**: Email alerts when rent is late or reimbursements are overdue
