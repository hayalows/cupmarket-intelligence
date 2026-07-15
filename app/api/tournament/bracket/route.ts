import { NextResponse } from "next/server";
import { getTournamentOverview } from "@/lib/cupmarket";

export const revalidate = 300;

export async function GET() {
  const data = await getTournamentOverview();
  return NextResponse.json({
    sourceCommit: data.sourceCommit,
    publishedAt: data.publishedAt,
    modelVersion: data.modelVersion,
    bracketMode: data.bracketMode,
    bracket: data.bracket,
  });
}
