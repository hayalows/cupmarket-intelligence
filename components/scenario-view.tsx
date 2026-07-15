"use client";

import { useEffect, useState } from "react";
import { ArrowClockwiseIcon, FlaskIcon, PlayIcon } from "@phosphor-icons/react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ScenarioResult } from "@/lib/scenario";
import { ChartTooltip, ErrorNotice, LoadingView, PanelHeading, percent } from "@/components/dashboard-ui";

export function ScenarioView() {
  const [result, setResult] = useState<ScenarioResult | null>(null);
  const [semiWinner, setSemiWinner] = useState("model");
  const [finalWinner, setFinalWinner] = useState("model");
  const [simulations, setSimulations] = useState(20000);
  const [seed, setSeed] = useState(2026);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  function run(body?: object) {
    setLoading(true); setError("");
    fetch("/api/scenario", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined)
      .then(async (response) => { const value = await response.json(); if (!response.ok) throw new Error(value.error || "Scenario failed."); return value; })
      .then(setResult).catch((reason) => setError(reason.message)).finally(() => setLoading(false));
  }
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/scenario", { signal: controller.signal })
      .then(async (response) => { const value = await response.json(); if (!response.ok) throw new Error(value.error || "Scenario failed."); return value; })
      .then(setResult)
      .catch((reason) => { if (reason.name !== "AbortError") setError(reason.message); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);
  const semi = result?.semiFinalists ?? [];
  const candidates = result ? [result.fixedFinalist, ...semi] : [];
  const chart = result?.probabilities.map((team) => ({ team: team.team, official: team.officialChampion * 100, scenario: team.champion * 100 })) ?? [];
  function reset() { setSemiWinner("model"); setFinalWinner("model"); setSimulations(20000); setSeed(2026); run({ semiWinner: "model", finalWinner: "model", simulations: 20000, seed: 2026 }); }
  return <section className="view-stack">
    <div className="view-intro"><div><span className="section-label">Seeded conditional Monte Carlo</span><h1>Ask what happens next.</h1><p>Lock a remaining result, rerun the tournament thousands of times, and compare the scenario with the official publication.</p></div></div>
    {error ? <ErrorNotice message={error} /> : !result ? <LoadingView label="Preparing tournament state" /> : <>
      <div className="panel scenario-controls"><PanelHeading title="Scenario controls" description="The same seed and assumptions always reproduce the same result." icon={<FlaskIcon size={22} weight="duotone" />} /><div className="control-grid"><label><span>{semi.join(" vs ")}</span><select value={semiWinner} onChange={(event) => { setSemiWinner(event.target.value); setFinalWinner("model"); }}><option value="model">Let model decide</option>{semi.map((team) => <option key={team} value={team}>{team} advances</option>)}</select></label><label><span>Final winner</span><select value={finalWinner} onChange={(event) => setFinalWinner(event.target.value)}><option value="model">Let model decide</option>{candidates.map((team) => <option key={team} value={team}>{team} wins</option>)}</select></label><label><span>Simulations</span><select value={simulations} onChange={(event) => setSimulations(Number(event.target.value))}><option value={5000}>5,000</option><option value={20000}>20,000</option><option value={50000}>50,000</option></select></label><label><span>Random seed</span><input type="number" value={seed} onChange={(event) => setSeed(Number(event.target.value))} /></label></div><div className="control-actions"><button className="primary-button" disabled={loading} onClick={() => run({ semiWinner, finalWinner, simulations, seed })}><PlayIcon size={17} weight="fill" />{loading ? "Running" : "Run scenario"}</button><button className="secondary-button" onClick={reset}><ArrowClockwiseIcon size={17} />Reset</button></div></div>
      <div className="panel"><PanelHeading title="Title probability" description={`${result.simulations.toLocaleString()} simulations with seed ${result.seed}. Official publication compared with this scenario.`} /><div className="chart-frame scenario-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart} margin={{ top: 14, right: 8, left: -15, bottom: 2 }}><CartesianGrid stroke="var(--grid)" vertical={false} /><XAxis dataKey="team" tickLine={false} axisLine={false} /><YAxis unit="%" tickLine={false} axisLine={false} /><Tooltip content={<ChartTooltip />} /><Bar name="Official" dataKey="official" fill="var(--bar-muted)" radius={[4, 4, 0, 0]} /><Bar name="Scenario" dataKey="scenario" fill="var(--accent)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div><div className="scenario-results">{result.probabilities.map((team) => <article key={team.team}><span>{team.team}</span><strong>{percent.format(team.champion)}</strong><small>{team.delta >= 0 ? "+" : ""}{percent.format(team.delta)} vs official</small></article>)}</div></div>
      <div className="panel assumption-panel"><strong>Model boundary</strong><p>{result.engineVersion}. This tool conditions the official CupMarket finalist and champion probabilities on your locks. It is a separate exploration layer, not a replacement official forecast.</p><ul>{result.assumptions.map((item) => <li key={item}>{item}</li>)}</ul></div>
    </>}
  </section>;
}
