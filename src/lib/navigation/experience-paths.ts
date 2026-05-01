"use client";

import { usePathname } from "next/navigation";

/** Whop experience segment when the app is mounted under `/experiences/[experienceId]`. */
export function useWhopExperienceIdFromPath(): string | null {
  const pathname = usePathname();
  const m = pathname.match(/^\/experiences\/([^/]+)/);
  return m?.[1] ?? null;
}

export function useLeadDetailHref(leadId: string): string {
  const exp = useWhopExperienceIdFromPath();
  if (exp) return `/experiences/${exp}/leads/${leadId}`;
  return `/leads/${leadId}`;
}

export function usePipelineHref(): string {
  const exp = useWhopExperienceIdFromPath();
  if (exp) return `/experiences/${exp}`;
  return "/";
}
