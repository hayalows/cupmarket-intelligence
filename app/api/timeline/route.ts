import { NextResponse } from "next/server";
import { getTimelineData } from "@/lib/cupmarket";

export async function GET(request: Request) {
  const team = new URL(request.url).searchParams.get("team") ?? "Spain";
  return NextResponse.json(await getTimelineData(team));
}
