import { NextResponse } from "next/server";
import { isLeadManagerSupabaseEnabled } from "@/lib/supabase/config";
import { getLeadManagerScope, type LeadManagerScope } from "@/lib/leads/server-scope";

export type ScopeResult = { ok: true; scope: LeadManagerScope } | { ok: false; response: NextResponse };

export async function leadManagerApiPrelude(): Promise<ScopeResult> {
  if (!isLeadManagerSupabaseEnabled()) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Supabase not configured" }, { status: 503 }),
    };
  }
  const scope = await getLeadManagerScope();
  if (!scope) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Missing user scope. Set LEAD_MANAGER_USER_ID (dev) or forward x-whop-user-id from your Whop middleware.",
        },
        { status: 401 },
      ),
    };
  }
  return { ok: true, scope };
}
