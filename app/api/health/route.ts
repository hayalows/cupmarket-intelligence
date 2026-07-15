import { NextResponse } from "next/server";
import { getCupMarketIntelligence } from "@/lib/cupmarket";

export async function GET() {
  try {
    const data = await getCupMarketIntelligence();
    return NextResponse.json({
      status: "ok",
      sourceCommit: data.sourceCommit,
      publishedAt: data.publishedAt,
    });
  } catch {
    return NextResponse.json({ status: "unavailable" }, { status: 503 });
  }
}
