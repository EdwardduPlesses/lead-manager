import { NextResponse } from "next/server";
import { leadManagerApiPrelude } from "@/app/api/lead-manager/prelude";
import type { Product } from "@/lib/leads/types";
import { supabaseDeleteProduct, supabaseUpdateProduct } from "@/lib/leads/supabase-persistence";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const pre = await leadManagerApiPrelude();
  if (!pre.ok) return pre.response;
  const { id } = await ctx.params;
  try {
    const body = (await req.json()) as { patch?: Partial<Omit<Product, "id" | "createdAt">> };
    const patch = body.patch;
    if (!patch || typeof patch !== "object") {
      return NextResponse.json({ error: "Expected { patch }" }, { status: 400 });
    }
    const product = await supabaseUpdateProduct(pre.scope, id, patch);
    return NextResponse.json({ product });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const status = message.includes("not found") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const pre = await leadManagerApiPrelude();
  if (!pre.ok) return pre.response;
  const { id } = await ctx.params;
  try {
    await supabaseDeleteProduct(pre.scope, id);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
