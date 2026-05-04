-- Foundra: Creator Product OS extension.
-- Keeps data scoped through lm_leads (whop user id + experience id) and service-role server access.

alter table public.lm_leads
  add column if not exists status_timestamps jsonb not null default '{}'::jsonb,
  add column if not exists status_notes jsonb not null default '{}'::jsonb,
  add column if not exists next_action_suggestion text null;

alter table public.lm_leads
  drop constraint if exists lm_leads_status_check;

update public.lm_leads
set status = case status
  when 'new' then 'lead_found'
  when 'follow_up' then 'replied'
  when 'won' then 'deal_accepted'
  when 'lost' then 'lead_found'
  else status
end;

alter table public.lm_leads
  add constraint lm_leads_status_check
  check (
    status in (
      'lead_found',
      'qualified',
      'contacted',
      'replied',
      'interested',
      'offer_sent',
      'negotiating',
      'deal_accepted',
      'in_production',
      'launched',
      'scaling'
    )
  );

create table if not exists public.products (
  id uuid primary key,
  creator_id uuid not null references public.lm_leads (id) on delete cascade,
  name text not null,
  type text not null check (type in ('PDF', 'Notion', 'Prompt Pack')),
  audience text not null default '',
  core_promise text not null default '',
  transformation text not null default '',
  pricing text not null default '',
  status text not null default 'Idea'
    check (status in ('Idea', 'Blueprint', 'Draft', 'Review', 'Final', 'Launch')),
  blueprint_json jsonb not null default '{}'::jsonb,
  content_json jsonb not null default '{}'::jsonb,
  assets_json jsonb not null default '{}'::jsonb,
  status_timestamps jsonb not null default '{}'::jsonb,
  status_notes jsonb not null default '{}'::jsonb,
  revision_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_revenue (
  id uuid primary key,
  product_id uuid not null references public.products (id) on delete cascade,
  creator_name text not null default '',
  price numeric(12, 2) not null default 0,
  units_sold integer not null default 0,
  revenue numeric(12, 2) not null default 0,
  your_cut numeric(12, 2) not null default 0,
  date date not null
);

create index if not exists products_creator_idx
  on public.products (creator_id);

create index if not exists products_status_idx
  on public.products (status);

create index if not exists product_revenue_product_idx
  on public.product_revenue (product_id);

create index if not exists product_revenue_date_idx
  on public.product_revenue (date desc);

alter table public.products enable row level security;
alter table public.product_revenue enable row level security;

-- Intentionally no policies for anon/authenticated: direct PostgREST access is denied.
-- The Supabase service role (used only on the Next.js server) bypasses RLS.
