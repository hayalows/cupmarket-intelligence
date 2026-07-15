"use client";

import { useEffect, useState } from "react";
import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TimelineData, TournamentOverview } from "@/lib/cupmarket";
import { ChartTooltip, Delta, ErrorNotice, LoadingView, PanelHeading, percent, timelineDate } from "@/components/dashboard-ui";

export function TimelineView({ data, team, onTeamChange }: { data: TournamentOverview; team: string; onTeamChange: (team: string) => void }) {
  const [timeline, setTimeline] = useState<TimelineData | null>(null);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/timeline?team=${encodeURIComponent(team)}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Timeline data is unavailable.")))
      .then((value: TimelineData) => { setTimeline(value); setIndex(Math.max(0, value.points.length - 1)); })
      .catch((reason) => { if (reason.name !== "AbortError") setError(reason.message); });
    return () => controller.abort();
  }, [team]);
  const point = timeline?.points[index];
  const previous = timeline?.points[Math.max(0, index - 1)];
  return <section className="view-stack">
    <div className="view-intro"><div><span className="section-label">Historical replay</span><h1>See how the market learned.</h1><p>Scrub through every publication snapshot and connect each movement to its tournament trigger.</p></div><label className="select-control"><span>Team</span><select value={team} onChange={(event) => onTeamChange(event.target.value)}>{data.market.map((entry) => <option key={entry.team}>{entry.team}</option>)}</select></label></div>
    {error ? <ErrorNotice message={error} /> : !timeline || !point ? <LoadingView label="Loading snapshot archive" /> : <>
      <div className="panel"><PanelHeading title={`${team} price timeline`} description={`${timeline.points.length} model publications, from opening baseline to the current market.`} icon={<ClockCounterClockwiseIcon size={22} weight="duotone" />} /><div className="chart-frame compare-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={timeline.points} margin={{ top: 14, right: 10, left: -10, bottom: 2 }}><CartesianGrid stroke="var(--grid)" vertical={false} /><XAxis dataKey="timestamp" tickFormatter={timelineDate} minTickGap={48} tickLine={false} axisLine={false} /><YAxis domain={["auto", "auto"]} tickLine={false} axisLine={false} /><Tooltip content={<ChartTooltip />} labelFormatter={(value) => timelineDate(String(value))} /><Line name="CupMarket price" dataKey="price" stroke="var(--series-1)" strokeWidth={2.5} dot={false} /><ReferenceLine x={point.timestamp} stroke="var(--ink)" strokeDasharray="3 4" /></LineChart></ResponsiveContainer></div><div className="replay-control"><input aria-label="Publication snapshot" type="range" min="0" max={timeline.points.length - 1} value={index} onChange={(event) => setIndex(Number(event.target.value))} /><div><span>Opening</span><strong>{timelineDate(point.timestamp)}</strong><span>Current</span></div></div></div>
      <div className="snapshot-grid"><article className="panel snapshot-card"><span>Price</span><strong>{point.price.toFixed(2)}</strong><small><Delta value={point.price - (previous?.price ?? point.price)} /> since prior snapshot</small></article><article className="panel snapshot-card"><span>Market rank</span><strong>#{point.rank}</strong><small>Elo {Math.round(point.elo)}</small></article><article className="panel snapshot-card"><span>Final chance</span><strong>{percent.format(point.finalProbability)}</strong><small>Champion {percent.format(point.championProbability)}</small></article></div>
      <div className="panel explanation-card"><span className="section-label">Why it moved</span><h2>{point.triggerMatches || "Official model refresh"}</h2><p>This <strong>{point.snapshotType.replaceAll("_", " ")}</strong> publication moved {team} by <Delta value={point.priceChange} />. The model simultaneously placed its final probability at {percent.format(point.finalProbability)} and title probability at {percent.format(point.championProbability)}.</p></div>
    </>}
  </section>;
}
