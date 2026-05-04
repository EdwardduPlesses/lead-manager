import { NextResponse } from "next/server";
import { leadManagerApiPrelude } from "@/app/api/lead-manager/prelude";
import type { Product } from "@/lib/leads/types";
import { supabaseInsertProduct } from "@/lib/leads/supabase-persistence";

export async function POST(req: Request) {
  const pre = await leadManagerApiPrelude();
  if (!pre.ok) return pre.response;
  try {
    const body = (await req.json()) as { product?: Product };
    const product = body.product;
    if (!product?.id || !product.creatorId || !product.name?.trim()) {
      return NextResponse.json({ error: "Invalid product payload" }, { status: 400 });
    }
    const saved = await supabaseInsertProduct(pre.scope, product);
    return NextResponse.json(saved);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
