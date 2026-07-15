"use client";

import { useEffect, useState } from "react";
import { ArrowSquareOutIcon, ChartLineUpIcon, ClockCounterClockwiseIcon, DatabaseIcon, FlaskIcon, GithubLogoIcon, ShieldCheckIcon, TrophyIcon } from "@phosphor-icons/react";
import type { TournamentOverview } from "@/lib/cupmarket";
import { CompareView } from "@/components/compare-view";
import { DataExplorerView } from "@/components/data-explorer-view";
import { ModelView } from "@/components/model-view";
import { ScenarioView } from "@/components/scenario-view";
import { TimelineView } from "@/components/timeline-view";
import { TournamentView } from "@/components/tournament-view";
import { DataFooter, shortDate, statusLabel } from "@/components/dashboard-ui";

export type DashboardView = "tournament" | "compare" | "timeline" | "data" | "scenario" | "model";
const navigation = [
  { id: "tournament", label: "Tournament", icon: TrophyIcon },
  { id: "compare", label: "Compare", icon: ChartLineUpIcon },
  { id: "timeline", label: "Timeline", icon: ClockCounterClockwiseIcon },
  { id: "data", label: "Data explorer", icon: DatabaseIcon },
  { id: "scenario", label: "Scenarios", icon: FlaskIcon },
  { id: "model", label: "Model trust", icon: ShieldCheckIcon },
] as const;

export function IntelligenceDashboard({ data, initialView = "tournament", initialTeams, initialTimelineTeam }: { data: TournamentOverview; initialView?: DashboardView; initialTeams?: string[]; initialTimelineTeam?: string }) {
  const validTeams = data.market.map((team) => team.team);
  const defaults = ["Spain", "Argentina", "England", "France"].filter((team) => validTeams.includes(team));
  const [view, setView] = useState<DashboardView>(initialView);
  const [teams, setTeams] = useState((initialTeams?.filter((team) => validTeams.includes(team)).slice(0, 4).length ? initialTeams.filter((team) => validTeams.includes(team)).slice(0, 4) : defaults));
  const [timelineTeam, setTimelineTeam] = useState(validTeams.includes(initialTimelineTeam ?? "") ? initialTimelineTeam! : defaults[0] ?? validTeams[0]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("view", view);
    if (view === "compare") params.set("teams", teams.join(","));
    if (view === "timeline") params.set("team", timelineTeam);
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [view, teams, timelineTeam]);

  return <div className="app-shell">
    <aside className="sidebar"><div className="brand-lockup"><div className="brand-mark">CM</div><div><strong>CupMarket</strong><small>Tournament intelligence</small></div></div><nav aria-label="Primary navigation">{navigation.map((item) => { const Icon = item.icon; return <button key={item.id} className={`nav-item ${view === item.id ? "active" : ""}`} onClick={() => setView(item.id)}><Icon size={18} weight={view === item.id ? "fill" : "regular"} />{item.label}</button>; })}</nav><div className="sidebar-source"><DatabaseIcon size={20} weight="duotone" /><div><span>Source commit</span><strong>{data.sourceCommit.slice(0, 9)}</strong></div></div></aside>
    <main><header className="topbar"><div className="live-state"><i />{statusLabel(data.publicationStatus)} · {shortDate(data.publishedAt)}</div><a href={`https://github.com/${data.sourceRepository}`} target="_blank" rel="noreferrer"><GithubLogoIcon size={17} />Source repository<ArrowSquareOutIcon size={14} /></a></header><div className="workspace">{view === "tournament" ? <TournamentView data={data} /> : view === "compare" ? <CompareView data={data} teams={teams} onTeamsChange={setTeams} /> : view === "timeline" ? <TimelineView data={data} team={timelineTeam} onTeamChange={setTimelineTeam} /> : view === "data" ? <DataExplorerView data={data} /> : view === "scenario" ? <ScenarioView /> : <ModelView data={data} />}<DataFooter commit={data.sourceCommit} /></div></main>
  </div>;
}
