import { NextResponse } from "next/server";
import { getTournamentOverview } from "@/lib/cupmarket";
import { runScenario, type ScenarioRequest } from "@/lib/scenario";

export async function GET() {
  return NextResponse.json(runScenario(await getTournamentOverview(), {}));
}

export async function POST(request: Request) {
  try {
    const input = (await request.json()) as ScenarioRequest;
    return NextResponse.json(runScenario(await getTournamentOverview(), input));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to run scenario." },
      { status: 400 },
    );
  }
}
