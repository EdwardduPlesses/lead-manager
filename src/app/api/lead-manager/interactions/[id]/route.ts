import { NextResponse } from "next/server";
import { leadManagerApiPrelude } from "@/app/api/lead-manager/prelude";
import { supabaseDeleteInteraction } from "@/lib/leads/supabase-persistence";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const pre = await leadManagerApiPrelude();
  if (!pre.ok) return pre.response;
  const { id } = await ctx.params;
  try {
    await supabaseDeleteInteraction(pre.scope, id);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
