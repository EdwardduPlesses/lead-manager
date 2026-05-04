import { NextResponse } from "next/server";
import { generateAssets } from "@/lib/ai";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = await generateAssets(body);
    return NextResponse.json({ result });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
