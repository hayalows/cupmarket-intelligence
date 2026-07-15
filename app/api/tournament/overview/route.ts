import { NextResponse } from "next/server";
import { getTournamentOverview } from "@/lib/cupmarket";

export const revalidate = 300;

export async function GET() {
  return NextResponse.json(await getTournamentOverview());
}
