# Foundra

Foundra is an internal Creator Product OS for moving from creator discovery to revenue:

Creator -> Deal -> Product -> Build -> Launch -> Revenue

It extends the existing Creator Finder / lead manager app. The original creator database, pipeline, Supabase persistence, Whop scope handling, and prompt assistant remain in place.

## Updated Structure

- `src/components/lead-app.tsx` - main Foundra shell and top-level tabs.
- `src/components/pipeline-tab.tsx` - creator pipeline with the new workflow statuses.
- `src/components/product-engine-tab.tsx` - step-based Product Engine.
- `src/components/revenue-tab.tsx` - lightweight revenue dashboard and sale entry.
- `src/components/lead-detail-client.tsx` - creator detail with status notes, next action, and linked products.
- `src/lib/ai.ts` - central OpenRouter helper for all in-app AI generation.
- `src/lib/leads/types.ts` - creator, product, revenue, and workflow types.
- `src/lib/leads/context.tsx` - shared local/remote store for creators, products, and revenue.
- `src/lib/leads/supabase-persistence.ts` - Supabase adapter for all Foundra entities.
- `src/app/api/ai/*` - Product Engine AI endpoints.
- `src/app/api/lead-manager/products/*` - product persistence endpoints.
- `src/app/api/lead-manager/product-revenue/route.ts` - revenue persistence endpoint.
- `supabase/migrations/20260504143000_foundra_product_os.sql` - schema extension.
- `supabase/seed_foundra.sql` - optional sample data.

## Pipeline Statuses

Creators now move through:

`Lead Found`, `Qualified`, `Contacted`, `Replied`, `Interested`, `Offer Sent`, `Negotiating`, `Deal Accepted`, `In Production`, `Launched`, `Scaling`.

Each creator supports status timestamps, status notes, and a next action suggestion.

## Product Engine

The Product Engine is a five-step workflow:

1. Product Definition
2. Blueprint
3. Content
4. Assets
5. Export

Products are linked to creators and support PDF, Notion, and Prompt Pack formats. AI outputs are stored as editable JSON in `blueprint_json`, `content_json`, and `assets_json`.

## Supabase

Apply migrations:

```bash
npm run db:push
```

Optional seed data:

```bash
supabase db execute --file supabase/seed_foundra.sql
```

The new tables are:

- `products`
- `product_revenue`

The existing `lm_leads` table is extended with:

- `status_timestamps`
- `status_notes`
- `next_action_suggestion`

## OpenRouter

Foundra uses OpenRouter for all in-app AI calls. Add these environment variables:

```bash
OPENROUTER_API_KEY=
OPENROUTER_MODEL=openrouter/auto
NEXT_PUBLIC_APP_URL=https://your-vercel-domain.vercel.app
```

The central helper is `src/lib/ai.ts` and exposes:

- `generateProductIdea()`
- `generateBlueprint()`
- `generateContent()`
- `generateAssets()`
- `generateOutreach()`

## Vercel Notes

Set these in Vercel project environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `WHOP_API_KEY`
- `NEXT_PUBLIC_WHOP_APP_ID`
- `LEAD_MANAGER_EXPERIENCE_ID` if you want a fixed fallback scope
- `OPENROUTER_API_KEY`
- `OPENROUTER_MODEL`
- `NEXT_PUBLIC_APP_URL`

Deploy after pushing the Supabase migration. The app remains dark-mode only with black surfaces and gold accents.

## Safety

Foundra is assistive. Always validate generated content, creator messaging, claims, pricing, and launch assets before use. Avoid spam or misuse.
