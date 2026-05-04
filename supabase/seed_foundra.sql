-- Optional Foundra sample data for a local/dev Supabase project.
-- Replace whop_user_id and experience_id with your dev scope if needed.

insert into public.lm_leads (
  id,
  whop_user_id,
  experience_id,
  name,
  platform,
  handle_or_link,
  notes,
  status,
  follow_up_priority,
  timezone,
  status_timestamps,
  next_action_suggestion
) values (
  '11111111-1111-4111-8111-111111111111',
  'dev-user',
  'default',
  'Maya Wells',
  'TikTok',
  '@mayahealthsystems',
  'Wellness creator with a practical systems audience. Interested in a paid template product.',
  'deal_accepted',
  'high',
  'Africa/Johannesburg',
  '{"deal_accepted":"2026-05-04T10:00:00.000Z"}'::jsonb,
  'Create the first product blueprint and confirm the launch promise.'
) on conflict (id) do nothing;

insert into public.products (
  id,
  creator_id,
  name,
  type,
  audience,
  core_promise,
  transformation,
  pricing,
  status,
  blueprint_json,
  content_json,
  assets_json,
  status_timestamps
) values (
  '22222222-2222-4222-8222-222222222222',
  '11111111-1111-4111-8111-111111111111',
  'Creator Reset OS',
  'Notion',
  'Busy solo creators who need a simple weekly operating system.',
  'Plan content, offers, and execution in one calm weekly dashboard.',
  'From scattered ideas to a repeatable weekly creator workflow.',
  '$29 launch price',
  'Blueprint',
  '{"tagline":"A premium weekly operating system for creators.","modules":["Weekly command center","Content pipeline","Offer tracker"]}'::jsonb,
  '{"notion":{"pages":["Home","Weekly Plan","Content Pipeline"],"databases":["Content","Offers","Tasks"]}}'::jsonb,
  '{"thumbnailPrompt":"Black background, gold accents, premium minimal Notion dashboard mockup."}'::jsonb,
  '{"Idea":"2026-05-04T10:05:00.000Z","Blueprint":"2026-05-04T10:20:00.000Z"}'::jsonb
) on conflict (id) do nothing;

insert into public.product_revenue (
  id,
  product_id,
  creator_name,
  price,
  units_sold,
  revenue,
  your_cut,
  date
) values (
  '33333333-3333-4333-8333-333333333333',
  '22222222-2222-4222-8222-222222222222',
  'Maya Wells',
  29,
  12,
  348,
  174,
  '2026-05-04'
) on conflict (id) do nothing;
