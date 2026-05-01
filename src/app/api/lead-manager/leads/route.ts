import { NextResponse } from "next/server";
import { leadManagerApiPrelude } from "@/app/api/lead-manager/prelude";
import type { Lead } from "@/lib/leads/types";
import { supabaseInsertLead } from "@/lib/leads/supabase-persistence";

export async function POST(req: Request) {
  const pre = await leadManagerApiPrelude();
  if (!pre.ok) return pre.response;
  try {
    const body = (await req.json()) as { lead?: Lead };
    const lead = body.lead;
    if (!lead?.id || !lead.name?.trim()) {
      return NextResponse.json({ error: "Invalid lead payload" }, { status: 400 });
    }
    const saved = await supabaseInsertLead(pre.scope, lead);
    return NextResponse.json(saved);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
