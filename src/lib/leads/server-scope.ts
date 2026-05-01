import { headers } from "next/headers";
import { whopsdk } from "@/lib/whop-sdk";

export type LeadManagerScope = {
  userId: string;
  experienceId: string;
};

/**
 * Resolves the tenant for Lead Manager data.
 *
 * User id (first match wins):
 * 1. `x-whop-user-id` (optional middleware)
 * 2. Verified Whop user from `x-whop-user-token` (same header the browser must forward on `fetch`)
 * 3. `LEAD_MANAGER_USER_ID` (local / emergency only — not for multi-user production)
 *
 * Experience id (first match):
 * 1. `x-lead-manager-experience-id` (middleware: URL `/experiences/[id]` or `lm_experience_id` cookie)
 * 2. `x-whop-experience-id` (optional)
 * 3. `LEAD_MANAGER_EXPERIENCE_ID` / `NEXT_PUBLIC_WHOP_EXPERIENCE_ID`
 * 4. `"default"`
 */
export async function getLeadManagerScope(): Promise<LeadManagerScope | null> {
  const h = await headers();
  let userId = h.get("x-whop-user-id")?.trim() || "";

  if (!userId) {
    const auth = await whopsdk.verifyUserToken(h, { dontThrow: true });
    userId = auth?.userId?.trim() || "";
  }

  if (!userId) {
    userId = process.env.LEAD_MANAGER_USER_ID?.trim() || "";
  }

  if (!userId) return null;

  const experienceId =
    h.get("x-lead-manager-experience-id")?.trim() ||
    h.get("x-whop-experience-id")?.trim() ||
    process.env.LEAD_MANAGER_EXPERIENCE_ID?.trim() ||
    process.env.NEXT_PUBLIC_WHOP_EXPERIENCE_ID?.trim() ||
    "default";

  return { userId, experienceId };
}
