import { NextResponse } from "next/server";
import { leadManagerApiPrelude } from "@/app/api/lead-manager/prelude";
import type { ProductRevenue } from "@/lib/leads/types";
import { supabaseInsertProductRevenue } from "@/lib/leads/supabase-persistence";

export async function POST(req: Request) {
  const pre = await leadManagerApiPrelude();
  if (!pre.ok) return pre.response;
  try {
    const body = (await req.json()) as { row?: ProductRevenue };
    const row = body.row;
    if (!row?.id || !row.productId || !row.date) {
      return NextResponse.json({ error: "Invalid revenue payload" }, { status: 400 });
    }
    const saved = await supabaseInsertProductRevenue(pre.scope, row);
    return NextResponse.json(saved);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
