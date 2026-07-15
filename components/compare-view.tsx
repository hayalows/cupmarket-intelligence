"use client";

import { useEffect, useMemo, useState } from "react";
import { ChartLineUpIcon, LinkIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ComparisonData, TournamentOverview } from "@/lib/cupmarket";
import { ChartTooltip, Delta, ErrorNotice, LoadingView, PanelHeading, percent, timelineDate } from "@/components/dashboard-ui";

const colors = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];
const dashes = [undefined, "7 4", "2 4", "11 4"];

export function CompareView({ data, teams, onTeamsChange }: { data: TournamentOverview; teams: string[]; onTeamsChange: (teams: string[]) => void }) {
  const [comparison, setComparison] = useState<ComparisonData | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/compare?teams=${encodeURIComponent(teams.join(","))}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("Comparison data is unavailable.")))
      .then(setComparison)
      .catch((reason) => { if (reason.name !== "AbortError") setError(reason.message); });
    return () => controller.abort();
  }, [teams]);

  const chartData = useMemo(() => {
    const points = new Map<string, Record<string, string | number>>();
    comparison?.teams.forEach(({ profile, history }) => history.forEach((point) => {
      const row = points.get(point.timestamp) ?? { timestamp: point.timestamp };
      row[profile.team] = point.price;
      points.set(point.timestamp, row);
    }));
    return [...points.values()].sort((a, b) => new Date(String(a.timestamp)).getTime() - new Date(String(b.timestamp)).getTime());
  }, [comparison]);

  const available = data.market.filter((team) => !teams.includes(team.team));
  function addTeam(team: string) { if (team && teams.length < 4) onTeamsChange([...teams, team]); }
  function share() {
    navigator.clipboard.writeText(window.location.href).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); });
  }

  return <section className="view-stack">
    <div className="view-intro"><div><span className="section-label">Four-team workspace</span><h1>Compare tournament paths.</h1><p>Put price, rank, Elo and every advancement probability on the same scale.</p></div><button className="secondary-button" onClick={share}><LinkIcon size={17} />{copied ? "Link copied" : "Share view"}</button></div>
    <div className="selection-bar">
      <div className="team-chips">{teams.map((team) => <button key={team} className="team-chip" onClick={() => teams.length > 1 && onTeamsChange(teams.filter((value) => value !== team))}>{team}<XIcon size={13} /></button>)}</div>
      {teams.length < 4 ? <label className="add-team"><PlusIcon size={16} /><span className="sr-only">Add team</span><select value="" onChange={(event) => addTeam(event.target.value)}><option value="">Add a team</option>{available.map((team) => <option key={team.team}>{team.team}</option>)}</select></label> : null}
    </div>
    {error ? <ErrorNotice message={error} /> : !comparison ? <LoadingView label="Building comparison history" /> : <>
      <div className="panel"><PanelHeading title="Price history" description="All selected teams aligned across the complete publication archive." icon={<ChartLineUpIcon size={22} weight="duotone" />} /><div className="chart-frame compare-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData} margin={{ top: 14, right: 10, left: -10, bottom: 2 }}><CartesianGrid stroke="var(--grid)" vertical={false} /><XAxis dataKey="timestamp" tickFormatter={timelineDate} minTickGap={48} tickLine={false} axisLine={false} /><YAxis domain={["auto", "auto"]} tickLine={false} axisLine={false} /><Tooltip content={<ChartTooltip />} labelFormatter={(value) => timelineDate(String(value))} />{comparison.teams.map(({ profile }, index) => <Line key={profile.team} name={profile.team} dataKey={profile.team} type="monotone" stroke={colors[index]} strokeWidth={2.5} strokeDasharray={dashes[index]} dot={false} connectNulls />)}</LineChart></ResponsiveContainer></div></div>
      <div className="panel table-panel"><PanelHeading title="Current position" description="Live market position and movement from the opening tournament baseline." /><div className="table-scroll"><table><thead><tr><th>Team</th><th>Price</th><th>Opening</th><th>Move</th><th>Rank</th><th>Elo</th><th>Champion</th></tr></thead><tbody>{comparison.teams.map(({ profile }, index) => <tr key={profile.team}><td><span className="series-key" style={{ background: colors[index] }} />{profile.team}</td><td>{profile.price.toFixed(2)}</td><td>{profile.openingPrice.toFixed(2)}</td><td><Delta value={profile.changeSinceOpening} /></td><td>#{profile.rank}</td><td>{Math.round(profile.elo)}</td><td>{percent.format(profile.probabilities.champion)}</td></tr>)}</tbody></table></div></div>
      <div className="panel table-panel"><PanelHeading title="Stage ladder" description="Probability of each team reaching every remaining tournament milestone." /><div className="table-scroll"><table><thead><tr><th>Team</th><th>R32</th><th>R16</th><th>Quarter-final</th><th>Semi-final</th><th>Final</th><th>Champion</th></tr></thead><tbody>{comparison.teams.map(({ profile }) => <tr key={profile.team}><td>{profile.team}</td>{[profile.probabilities.round32, profile.probabilities.round16, profile.probabilities.quarterFinal, profile.probabilities.semiFinal, profile.probabilities.final, profile.probabilities.champion].map((value, index) => <td key={index}><div className="prob-cell"><span>{percent.format(value)}</span><i style={{ width: `${value * 100}%` }} /></div></td>)}</tr>)}</tbody></table></div></div>
    </>}
  </section>;
}
