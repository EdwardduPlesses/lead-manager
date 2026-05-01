import { Whop } from "@whop/sdk";

function normalizeApiKey(key: string | undefined): string | undefined {
  if (!key?.trim()) return undefined;
  const t = key.trim();
  return t.toLowerCase().startsWith("bearer ") ? t.slice(7).trim() : t;
}

/** Placeholder so `new Whop()` does not throw during build. */
const apiKeyForRuntime =
  normalizeApiKey(process.env.WHOP_API_KEY) ?? "invalid_missing_WHOP_API_KEY";

export const whopsdk = new Whop({
  apiKey: apiKeyForRuntime,
  appID: process.env.NEXT_PUBLIC_WHOP_APP_ID ?? null,
});
