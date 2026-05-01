import { NextResponse } from "next/server";
import { leadManagerApiPrelude } from "@/app/api/lead-manager/prelude";
import type { PlannedAction } from "@/lib/leads/types";
import { supabaseInsertPlannedActions } from "@/lib/leads/supabase-persistence";

export async function POST(req: Request) {
  const pre = await leadManagerApiPrelude();
  if (!pre.ok) return pre.response;
  try {
    const body = (await req.json()) as { actions?: PlannedAction[] };
    const actions = body.actions;
    if (!Array.isArray(actions)) {
      return NextResponse.json({ error: "Expected { actions: PlannedAction[] }" }, { status: 400 });
    }
    await supabaseInsertPlannedActions(pre.scope, actions);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
