import { NextResponse } from "next/server";
import { leadManagerApiPrelude } from "@/app/api/lead-manager/prelude";
import { supabaseFetchStore } from "@/lib/leads/supabase-persistence";

export async function GET() {
  const pre = await leadManagerApiPrelude();
  if (!pre.ok) return pre.response;
  try {
    const store = await supabaseFetchStore(pre.scope);
    return NextResponse.json(store);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
