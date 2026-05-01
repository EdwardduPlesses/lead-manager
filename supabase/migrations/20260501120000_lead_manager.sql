-- Lead Manager persistence (Whop user id + experience id).
-- RLS enabled with no client policies: only the service role (Next.js server) should access these tables.

create table if not exists public.lm_leads (
  id uuid primary key,
  whop_user_id text not null,
  experience_id text not null,
  name text not null,
  platform text not null default '',
  handle_or_link text not null default '',
  notes text not null default '',
  status text not null
    check (status in ('new', 'contacted', 'follow_up', 'negotiating', 'won', 'lost')),
  first_contact_date date null,
  last_contacted_date date null,
  next_follow_up_date date null,
  follow_up_priority text not null
    check (follow_up_priority in ('low', 'medium', 'high')),
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lm_interactions (
  id uuid primary key,
  lead_id uuid not null references public.lm_leads (id) on delete cascade,
  occurred_at timestamptz not null,
  type text not null
    check (type in ('dm', 'call', 'comment', 'email', 'other', 'system')),
  summary text not null default ''
);

create table if not exists public.lm_planned_actions (
  id uuid primary key,
  lead_id uuid not null references public.lm_leads (id) on delete cascade,
  action_type text not null default '',
  suggested_date date null,
  priority text null,
  message_angle text null,
  notes text null,
  source text not null check (source in ('ai_import', 'manual')),
  created_at timestamptz not null default now()
);

create index if not exists lm_leads_user_exp_idx
  on public.lm_leads (whop_user_id, experience_id);

create index if not exists lm_interactions_lead_idx
  on public.lm_interactions (lead_id);

create index if not exists lm_planned_actions_lead_idx
  on public.lm_planned_actions (lead_id);

alter table public.lm_leads enable row level security;
alter table public.lm_interactions enable row level security;
alter table public.lm_planned_actions enable row level security;

-- Intentionally no policies for anon/authenticated: direct PostgREST access is denied.
-- The Supabase service role (used only on the Next.js server) bypasses RLS.
