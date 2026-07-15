"use client";

import { useMemo, useState } from "react";
import {
  ArrowSquareOutIcon,
  ChartLineUpIcon,
  ClockCounterClockwiseIcon,
  DatabaseIcon,
  GaugeIcon,
  GithubLogoIcon,
  PulseIcon,
  ShieldCheckIcon,
  SoccerBallIcon,
  TrophyIcon,
} from "@phosphor-icons/react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import type { CupMarketIntelligence, MarketTeam } from "@/lib/cupmarket";

const compactNumber = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });

function shortDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(value));
}

function timelineDate(value: string): string {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    new Date(value),
  );
}

function statusLabel(value: string): string {
  return value.replaceAll("_", " ");
}

function HeroMetric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="hero-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

function Delta({ value }: { value: number }) {
  const className = value > 0 ? "delta positive" : value < 0 ? "delta negative" : "delta neutral";
  return <span className={className}>{value > 0 ? "+" : ""}{decimal.format(value)}</span>;
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      {label ? <strong>{label}</strong> : null}
      {payload.map((item) => (
        <span key={item.name}>
          <i style={{ backgroundColor: item.color }} />
          {item.name}: {decimal.format(item.value)}
        </span>
      ))}
    </div>
  );
}

function Leaderboard({ market }: { market: MarketTeam[] }) {
  const leaders = market.slice(0, 10).map((team) => ({ ...team, shortTeam: team.team }));
  return (
    <div className="chart-frame leaderboard-chart" aria-label="Top ten CupMarket country prices">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 340 }}>
        <BarChart data={leaders} layout="vertical" margin={{ top: 4, right: 22, bottom: 4, left: 20 }}>
          <CartesianGrid horizontal={false} stroke="var(--grid)" />
          <XAxis type="number" hide domain={[0, "dataMax + 8"]} />
          <YAxis type="category" dataKey="shortTeam" width={92} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} />
          <Tooltip cursor={{ fill: "var(--hover)" }} content={<CustomTooltip />} />
          <Bar dataKey="price" name="Market price" radius={[0, 5, 5, 0]} maxBarSize={20}>
            {leaders.map((entry, index) => <Cell key={entry.team} fill={index < 3 ? "var(--accent)" : "var(--bar-muted)"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function IntelligenceDashboard({ data }: { data: CupMarketIntelligence }) {
  const [selectedTeam, setSelectedTeam] = useState(data.market[0]?.team ?? "");
  const selectedMarket = data.market.find((team) => team.team === selectedTeam) ?? data.market[0];
  const replay = data.replayByTeam[selectedTeam] ?? [];
  const scatter = useMemo(
    () => data.market.filter((team) => !team.eliminated).map((team) => ({
      team: team.team,
      price: team.price,
      champion: team.championProbability * 100,
      final: Math.max(team.finalProbability * 100, 1),
    })),
    [data.market],
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <span className="brand-mark">CM</span>
          <div>
            <strong>CupMarket</strong>
            <small>Intelligence</small>
          </div>
        </div>

        <nav aria-label="Intelligence workspace">
          <a href="#overview" className="nav-item active"><GaugeIcon size={19} weight="duotone" />Overview</a>
          <a href="#replay" className="nav-item"><ClockCounterClockwiseIcon size={19} weight="duotone" />Country replay</a>
          <a href="#market" className="nav-item"><ChartLineUpIcon size={19} weight="duotone" />Market map</a>
          <a href="#model" className="nav-item"><ShieldCheckIcon size={19} weight="duotone" />Model evidence</a>
        </nav>

        <div className="sidebar-source">
          <DatabaseIcon size={18} weight="duotone" aria-hidden="true" />
          <div><span>Read-only source</span><strong>{data.sourceCommit.slice(0, 7)}</strong></div>
        </div>
      </aside>

      <main>
        <header className="topbar">
          <div>
            <span className="live-state"><i /> Source checked {shortDate(data.checkedAt)}</span>
          </div>
          <a href={`https://github.com/${data.sourceRepository}/commit/${data.sourceCommit}`} target="_blank" rel="noreferrer">
            <GithubLogoIcon size={18} weight="duotone" />Source commit<ArrowSquareOutIcon size={15} />
          </a>
        </header>

        <section className="workspace" id="overview">
          <div className="hero-copy">
            <span className="section-label">Tournament intelligence</span>
            <h1>See the market behind every match.</h1>
            <p>Replay country values, compare probability paths, and audit the evidence behind CupMarket.</p>
          </div>

          <div className="hero-grid">
            <HeroMetric label="Countries tracked" value={String(data.summary.teams)} detail="Complete tournament field" />
            <HeroMetric label="Matches complete" value={`${data.summary.matchesFinished}/${data.summary.matchesTotal}`} detail={`${data.summary.knockoutResults} knockout results used`} />
            <HeroMetric label="Simulation runs" value={compactNumber.format(data.summary.simulations)} detail={data.modelVersion} />
            <HeroMetric label="Market snapshots" value={String(data.summary.snapshots)} detail={`Published ${shortDate(data.publishedAt)}`} />
          </div>

          <div className="dashboard-grid">
            <section className="panel panel-wide" aria-labelledby="market-leaders-title">
              <div className="panel-heading">
                <div><h2 id="market-leaders-title">Market leaders</h2><p>Current CupMarket settlement value by country.</p></div>
                <TrophyIcon size={25} weight="duotone" aria-hidden="true" />
              </div>
              <Leaderboard market={data.market} />
            </section>

            <section className="panel market-table-panel" aria-labelledby="leader-table-title">
              <div className="panel-heading compact">
                <div><h2 id="leader-table-title">Top countries</h2><p>Latest official publication.</p></div>
              </div>
              <div className="market-table" role="table" aria-label="Top CupMarket countries">
                <div className="market-row market-header" role="row">
                  <span>Rank</span><span>Country</span><span>Price</span><span>Move</span>
                </div>
                {data.market.slice(0, 8).map((team) => (
                  <div className="market-row" role="row" key={team.team}>
                    <span className="rank">{team.rank}</span>
                    <strong>{team.team}</strong>
                    <span className="number">{decimal.format(team.price)}</span>
                    <Delta value={team.priceChange} />
                  </div>
                ))}
              </div>
            </section>

            <section className="panel panel-full replay-panel" id="replay" aria-labelledby="replay-title">
              <div className="panel-heading replay-heading">
                <div><h2 id="replay-title">Country replay</h2><p>Track price and champion probability through every saved publication.</p></div>
                <label className="team-select">
                  <span>Country</span>
                  <select value={selectedTeam} onChange={(event) => setSelectedTeam(event.target.value)}>
                    {data.market.map((team) => <option key={team.team} value={team.team}>{team.team}</option>)}
                  </select>
                </label>
              </div>

              <div className="country-summary">
                <div><span>Market price</span><strong>{decimal.format(selectedMarket?.price ?? 0)}</strong></div>
                <div><span>Market rank</span><strong>#{selectedMarket?.rank ?? 0}</strong></div>
                <div><span>Live Elo</span><strong>{decimal.format(selectedMarket?.elo ?? 0)}</strong></div>
                <div><span>Champion chance</span><strong>{percent.format(selectedMarket?.championProbability ?? 0)}</strong></div>
              </div>

              <div className="chart-frame replay-chart" aria-label={`${selectedTeam} price history`}>
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 800, height: 350 }}>
                  <AreaChart data={replay} margin={{ top: 12, right: 16, bottom: 4, left: 0 }}>
                    <defs>
                      <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--grid)" />
                    <XAxis dataKey="timestamp" tickFormatter={timelineDate} minTickGap={46} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                    <YAxis width={42} tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} domain={["dataMin - 5", "dataMax + 5"]} />
                    <Tooltip labelFormatter={(label) => shortDate(String(label))} content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="price" name="Market price" stroke="var(--accent)" strokeWidth={2.25} fill="url(#priceFill)" activeDot={{ r: 5, fill: "var(--surface)", stroke: "var(--accent)", strokeWidth: 2 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="panel panel-wide" id="market" aria-labelledby="probability-map-title">
              <div className="panel-heading">
                <div><h2 id="probability-map-title">Probability map</h2><p>Price against champion probability for active countries.</p></div>
                <SoccerBallIcon size={25} weight="duotone" aria-hidden="true" />
              </div>
              <div className="chart-frame scatter-chart" aria-label="Country price and champion probability scatter plot">
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 600, height: 350 }}>
                  <ScatterChart margin={{ top: 18, right: 20, bottom: 14, left: 4 }}>
                    <CartesianGrid stroke="var(--grid)" />
                    <XAxis type="number" dataKey="price" name="Market price" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                    <YAxis type="number" dataKey="champion" name="Champion chance %" unit="%" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                    <ZAxis type="number" dataKey="final" range={[60, 360]} />
                    <Tooltip cursor={{ strokeDasharray: "4 4" }} content={<CustomTooltip />} />
                    <Scatter data={scatter} fill="var(--accent)" fillOpacity={0.72} />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="panel impact-panel" aria-labelledby="impact-title">
              <div className="panel-heading compact">
                <div><h2 id="impact-title">Latest match impact</h2><p>Largest country moves from the most recent match-linked snapshot.</p></div>
              </div>
              <div className="impact-list">
                {data.latestMatchImpacts.map((impact) => (
                  <div className="impact-item" key={impact.team}>
                    <div><strong>{impact.team}</strong><span title={impact.triggerMatches}>{impact.relationship}</span></div>
                    <div><Delta value={impact.priceChange} /><small>{percent.format(impact.priceChangePercent / 100)}</small></div>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel panel-full model-panel" id="model" aria-labelledby="model-title">
              <div className="panel-heading">
                <div><h2 id="model-title">Model evidence</h2><p>Historical validation, live performance, and the adaptive guardrail.</p></div>
                <PulseIcon size={25} weight="duotone" aria-hidden="true" />
              </div>
              <div className="model-layout">
                <div className="model-metrics">
                  <div><span>Historical accuracy</span><strong>{percent.format(data.model.historicalAccuracy)}</strong><small>{compactNumber.format(data.model.holdoutRows)} holdout matches</small></div>
                  <div><span>Live accuracy</span><strong>{percent.format(data.model.liveAccuracy)}</strong><small>{data.model.livePredictions} eligible forecasts</small></div>
                  <div><span>Live log loss</span><strong>{decimal.format(data.model.liveLogLoss)}</strong><small>Historical: {decimal.format(data.model.historicalLogLoss)}</small></div>
                  <div><span>Live Brier score</span><strong>{decimal.format(data.model.brier)}</strong><small>{compactNumber.format(data.model.fitRows)} final fit rows</small></div>
                </div>
                <div className="guardrail">
                  <ShieldCheckIcon size={28} weight="duotone" aria-hidden="true" />
                  <span>Adaptive guardrail</span>
                  <strong>{statusLabel(data.adaptive.decision)}</strong>
                  <p>{data.adaptive.message}</p>
                  <div className="sample-readout"><span>{data.adaptive.sampleSize} qualifying comparisons</span><span>Minimum {data.adaptive.minimumSampleSize}</span></div>
                </div>
              </div>
            </section>
          </div>

          <footer>
            <div><DatabaseIcon size={18} weight="duotone" /><span>Data pinned to commit <strong>{data.sourceCommit.slice(0, 12)}</strong></span></div>
            <span>Football data provided by the Football-Data.org API</span>
          </footer>
        </section>
      </main>
    </div>
  );
}
