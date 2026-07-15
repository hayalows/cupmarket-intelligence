import { NextResponse } from "next/server";
import { getComparisonData } from "@/lib/cupmarket";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const teams = searchParams.get("teams")?.split(",").map((team) => team.trim()).filter(Boolean) ?? [];
  return NextResponse.json(await getComparisonData(teams));
}
