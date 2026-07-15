import { NextResponse } from "next/server";
import { getTimelineData } from "@/lib/cupmarket";

export async function GET(_request: Request, context: { params: Promise<{ team: string }> }) {
  const { team } = await context.params;
  return NextResponse.json(await getTimelineData(decodeURIComponent(team)));
}
