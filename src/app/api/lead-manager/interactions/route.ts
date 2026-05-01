import { NextResponse } from "next/server";
import { leadManagerApiPrelude } from "@/app/api/lead-manager/prelude";
import type { Interaction } from "@/lib/leads/types";
import { supabaseInsertInteraction } from "@/lib/leads/supabase-persistence";

export async function POST(req: Request) {
  const pre = await leadManagerApiPrelude();
  if (!pre.ok) return pre.response;
  try {
    const body = (await req.json()) as { interaction?: Interaction };
    const row = body.interaction;
    if (!row?.id || !row.leadId || !row.type) {
      return NextResponse.json({ error: "Invalid interaction" }, { status: 400 });
    }
    await supabaseInsertInteraction(pre.scope, row);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
