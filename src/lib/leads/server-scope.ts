import { headers } from "next/headers";

export type LeadManagerScope = {
  userId: string;
  experienceId: string;
};

/**
 * Resolves the tenant for Lead Manager data.
 *
 * - Prefer `x-whop-user-id` (set by your Whop/middleware integration later).
 * - Fall back to `LEAD_MANAGER_USER_ID` for local/dev until auth is wired.
 *
 * Experience:
 * - Header `x-lead-manager-experience-id`, or
 * - `LEAD_MANAGER_EXPERIENCE_ID`, or
 * - `"default"`.
 */
export async function getLeadManagerScope(): Promise<LeadManagerScope | null> {
  const h = await headers();
  const userId =
    h.get("x-whop-user-id")?.trim() || process.env.LEAD_MANAGER_USER_ID?.trim() || "";
  if (!userId) return null;
  const experienceId =
    h.get("x-lead-manager-experience-id")?.trim() ||
    process.env.LEAD_MANAGER_EXPERIENCE_ID?.trim() ||
    "default";
  return { userId, experienceId };
}
