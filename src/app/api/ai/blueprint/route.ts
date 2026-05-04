import { NextResponse } from "next/server";
import { generateBlueprint } from "@/lib/ai";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = await generateBlueprint(body);
    return NextResponse.json({ result });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
