"use client";

import { useState } from "react";
import { CalendarDotsIcon, ChartLineUpIcon, SoccerBallIcon, TrophyIcon } from "@phosphor-icons/react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { KnockoutMatch, TournamentOverview } from "@/lib/cupmarket";
import { ChartTooltip, Delta, HeroMetric, PanelHeading, compactNumber, decimal, percent, shortDate, statusLabel } from "@/components/dashboard-ui";

const STAGES = ["ALL", "GROUPS", "LAST_32", "LAST_16", "QUARTER_FINALS", "SEMI_FINALS", "FINAL"] as const;
const STAGE_LABELS: Record<string, string> = {
  ALL: "Whole tournament",
  GROUPS: "Groups",
  LAST_32: "Round of 32",
  LAST_16: "Round of 16",
  QUARTER_FINALS: "Quarter-finals",
  SEMI_FINALS: "Semi-finals",
  THIRD_PLACE: "Third place",
  FINAL: "Final",
};

function MatchCard({ match }: { match: KnockoutMatch }) {
  const finished = match.status === "FINISHED";
  return <article className={`bracket-match ${finished ? "complete" : "upcoming"}`}>
    <div className="bracket-meta"><span>Match {match.logicalMatchNumber}</span><time>{shortDate(match.utcDate)}</time></div>
    <div className={match.advancingTeam === match.homeTeam ? "winner" : ""}>
      <span>{match.homeTeam || "To be decided"}</span><strong>{match.homeScore ?? "–"}</strong>
    </div>
    <div className={match.advancingTeam === match.awayTeam ? "winner" : ""}>
      <span>{match.awayTeam || "To be decided"}</span><strong>{match.awayScore ?? "–"}</strong>
    </div>
    <small>{finished ? statusLabel(match.decisionMethod || "complete") : statusLabel(match.status)}</small>
  </article>;
}

function GroupTables({ data }: { data: TournamentOverview }) {
  const output = new Map<string, typeof data.groups>();
  for (const row of data.groups) {
    const group = output.get(row.group) ?? [];
    group.push(row);
    output.set(row.group, group);
  }
  const groups = [...output.entries()];
  return <div className="group-grid">
    {groups.map(([group, rows]) => <section className="group-card" key={group} aria-label={`Group ${group}`}>
      <header><strong>Group {group}</strong><span>Pts</span></header>
      {rows.sort((a, b) => a.position - b.position).map((row) => <div className="group-row" key={row.team}>
        <span className="rank">{row.position}</span><strong>{row.team}</strong><span>{row.goalDifference > 0 ? "+" : ""}{row.goalDifference}</span><b>{row.points}</b>
      </div>)}
    </section>)}
  </div>;
}

export function TournamentView({ data }: { data: TournamentOverview }) {
  const [stage, setStage] = useState<(typeof STAGES)[number]>("ALL");
  const active = data.market.filter((team) => !team.eliminated);
  const leaders = active.slice().sort((a, b) => b.probabilities.champion - a.probabilities.champion).slice(0, 8)
    .map((team) => ({ team: team.team, champion: team.probabilities.champion * 100 }));
  const nextPrediction = data.predictions.find((prediction) => prediction.status !== "FINISHED") ?? data.predictions[0];
  const movers = data.market.slice().sort((a, b) => Math.abs(b.changeSinceOpening) - Math.abs(a.changeSinceOpening)).slice(0, 8);
  const stageMatches = stage === "ALL"
    ? data.bracket
    : data.bracket.filter((match) => match.stage === stage || (stage === "FINAL" && match.stage === "THIRD_PLACE"));
  const bracketStages = [...new Set(stageMatches.map((match) => match.stage))];

  return <>
    <div className="hero-copy">
      <span className="section-label">Tournament command center</span>
      <h1>Understand the whole tournament.</h1>
      <p>Move from the group stage to the final, see who remains, and connect every probability change to the official tournament path.</p>
    </div>
    <div className="hero-grid five-up">
      <HeroMetric label="Countries tracked" value={String(data.summary.teams)} detail={`${data.summary.activeTeams} still active`} />
      <HeroMetric label="Matches complete" value={`${data.summary.matchesFinished}/${data.summary.matchesTotal}`} detail={`${data.summary.matchesTotal - data.summary.matchesFinished} remaining`} />
      <HeroMetric label="Knockout results" value={String(data.summary.knockoutResults)} detail="Official results locked" />
      <HeroMetric label="Simulation runs" value={compactNumber.format(data.summary.simulations)} detail={data.modelVersion} />
      <HeroMetric label="Snapshots" value={String(data.summary.snapshots)} detail={`Published ${shortDate(data.publishedAt)}`} />
    </div>

    <div className="dashboard-grid tournament-grid">
      <section className="panel panel-wide">
        <PanelHeading title="Championship outlook" description="Official champion probability for every active contender." icon={<TrophyIcon size={25} weight="duotone" />} />
        <div className="chart-frame contender-chart" aria-label="Active contender champion probabilities">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 760, height: 300 }}>
            <BarChart data={leaders} layout="vertical" margin={{ top: 8, right: 24, bottom: 4, left: 20 }}>
              <CartesianGrid horizontal={false} stroke="var(--grid)" />
              <XAxis type="number" domain={[0, 100]} tickFormatter={(value) => `${value}%`} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="team" width={92} tickLine={false} axisLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--hover)" }} />
              <Bar dataKey="champion" name="Champion chance %" fill="var(--accent)" radius={[0, 5, 5, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel next-match-panel">
        <PanelHeading title="Next modelled match" description="Latest pre-match forecast from the official publication." icon={<SoccerBallIcon size={25} weight="duotone" />} />
        {nextPrediction ? <div className="next-match">
          <time><CalendarDotsIcon size={17} />{shortDate(nextPrediction.utcDate)}</time>
          <div className="fixture"><strong>{nextPrediction.homeTeam}</strong><span>vs</span><strong>{nextPrediction.awayTeam}</strong></div>
          <div className="probability-split" aria-label="Advancement probability">
            <span style={{ width: `${nextPrediction.homeAdvance * 100}%` }} />
          </div>
          <div className="probability-labels"><span>{percent.format(nextPrediction.homeAdvance)} advance</span><span>{percent.format(nextPrediction.awayAdvance)} advance</span></div>
          <div className="match-details"><span>Most likely score <strong>{nextPrediction.mostLikelyScore}</strong></span><span>xG <strong>{decimal.format(nextPrediction.expectedHomeGoals)}–{decimal.format(nextPrediction.expectedAwayGoals)}</strong></span></div>
          <small>Adaptive adjustment {nextPrediction.adaptiveEnabled ? "enabled" : "not enabled"}</small>
        </div> : <p className="empty-state">No upcoming forecast is published.</p>}
      </section>

      <section className="panel panel-full bracket-panel">
        <PanelHeading title="Tournament path" description="Use the stage control to move from group standings through the locked knockout bracket." icon={<ChartLineUpIcon size={25} weight="duotone" />} />
        <div className="stage-tabs" role="tablist" aria-label="Tournament stage">
          {STAGES.map((item) => <button type="button" role="tab" aria-selected={stage === item} className={stage === item ? "active" : ""} onClick={() => setStage(item)} key={item}>{STAGE_LABELS[item]}</button>)}
        </div>
        {stage === "GROUPS" ? <GroupTables data={data} /> : <div className="bracket-scroll">
          {bracketStages.map((bracketStage) => <section className="bracket-column" key={bracketStage}>
            <header><span>{STAGE_LABELS[bracketStage] ?? statusLabel(bracketStage)}</span><strong>{stageMatches.filter((match) => match.stage === bracketStage).length}</strong></header>
            <div>{stageMatches.filter((match) => match.stage === bracketStage).map((match) => <MatchCard match={match} key={match.logicalMatchNumber} />)}</div>
          </section>)}
        </div>}
      </section>

      <section className="panel">
        <PanelHeading title="Movement since opening" description="Largest absolute CupMarket changes from the opening baseline." />
        <div className="movement-list">
          {movers.map((team) => <div className="movement-row" key={team.team}><div><strong>{team.team}</strong><span>Opened {decimal.format(team.openingPrice)} · now {decimal.format(team.price)}</span></div><Delta value={team.changeSinceOpening} /></div>)}
        </div>
      </section>

      <section className="panel">
        <PanelHeading title="Latest match impact" description="The largest changes attached to the newest match-linked snapshot." />
        <div className="movement-list">
          {data.latestMatchImpacts.map((impact) => <div className="movement-row" key={impact.team}><div><strong>{impact.team}</strong><span title={impact.triggerMatches}>{impact.triggerMatches}</span></div><Delta value={impact.priceChange} /></div>)}
        </div>
      </section>
    </div>
  </>;
}
