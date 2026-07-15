import { IntelligenceDashboard } from "@/components/intelligence-dashboard";
import type { DashboardView } from "@/components/intelligence-dashboard";
import { getTournamentOverview } from "@/lib/cupmarket";

export const revalidate = 300;

const views: DashboardView[] = ["tournament", "compare", "timeline", "data", "scenario", "model"];

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [intelligence, params] = await Promise.all([getTournamentOverview(), searchParams]);
  const requested = typeof params.view === "string" ? params.view : "tournament";
  const initialView = views.includes(requested as DashboardView) ? requested as DashboardView : "tournament";
  const initialTeams = typeof params.teams === "string" ? params.teams.split(",").map(decodeURIComponent) : undefined;
  const initialTimelineTeam = typeof params.team === "string" ? params.team : undefined;
  return <IntelligenceDashboard data={intelligence} initialView={initialView} initialTeams={initialTeams} initialTimelineTeam={initialTimelineTeam} />;
}
