"use client";

import { useMemo, useState } from "react";
import { ArrowSquareOutIcon, BracketsCurlyIcon, DownloadSimpleIcon } from "@phosphor-icons/react";
import type { DownloadDataset, TournamentOverview } from "@/lib/cupmarket";
import { PanelHeading } from "@/components/dashboard-ui";

const datasets: Array<{ id: DownloadDataset; label: string }> = [{ id: "teams", label: "Teams" }, { id: "groups", label: "Groups" }, { id: "bracket", label: "Bracket" }, { id: "matches", label: "Matches" }, { id: "predictions", label: "Predictions" }];
const endpoints = ["/api/tournament/overview", "/api/tournament/bracket", "/api/teams", "/api/compare?teams=Spain,Argentina", "/api/timeline?team=Spain", "/api/matches"];

export function DataExplorerView({ data }: { data: TournamentOverview }) {
  const [dataset, setDataset] = useState<DownloadDataset>("teams");
  const [search, setSearch] = useState("");
  const rows = useMemo(() => {
    const source: unknown[] = dataset === "teams" ? data.market : dataset === "groups" ? data.groups : dataset === "bracket" ? data.bracket : dataset === "matches" ? data.matches : data.predictions;
    return (source as Array<Record<string, unknown>>).filter((row) => JSON.stringify(row).toLowerCase().includes(search.toLowerCase()));
  }, [data, dataset, search]);
  const columns = rows.length ? Object.keys(rows[0]).filter((key) => typeof rows[0][key] !== "object").slice(0, 9) : [];
  return <section className="view-stack">
    <div className="view-intro"><div><span className="section-label">Portable tournament data</span><h1>Inspect it. Query it. Take it.</h1><p>Every view is backed by compact APIs and exportable tables, independently of the original Streamlit application.</p></div></div>
    <div className="panel explorer-panel"><PanelHeading title="Data explorer" description="Search the published tournament model and download the exact filtered dataset format you need." icon={<BracketsCurlyIcon size={22} weight="duotone" />} /><div className="explorer-toolbar"><div className="dataset-tabs">{datasets.map((item) => <button className={dataset === item.id ? "active" : ""} key={item.id} onClick={() => setDataset(item.id)}>{item.label}</button>)}</div><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this dataset" aria-label="Search dataset" /><div className="download-actions"><a className="secondary-button" href={`/api/download?dataset=${dataset}&format=csv`} download><DownloadSimpleIcon size={16} />CSV</a><a className="secondary-button" href={`/api/download?dataset=${dataset}&format=json`} download><DownloadSimpleIcon size={16} />JSON</a></div></div><div className="table-scroll explorer-table"><table><thead><tr>{columns.map((column) => <th key={column}>{column.replaceAll(/([A-Z])/g, " $1").replaceAll("_", " ")}</th>)}</tr></thead><tbody>{rows.slice(0, 75).map((row, rowIndex) => <tr key={rowIndex}>{columns.map((column) => <td key={column}>{typeof row[column] === "boolean" ? String(row[column]) : String(row[column] ?? "")}</td>)}</tr>)}</tbody></table></div><p className="table-caption">Showing {Math.min(75, rows.length)} of {rows.length} rows. Downloads include the full dataset.</p></div>
    <div className="panel"><PanelHeading title="Compact API" description="Stable JSON routes for another site, notebook, newsroom graphic or downstream model." /><div className="endpoint-grid">{endpoints.map((endpoint) => <a key={endpoint} href={endpoint} target="_blank" rel="noreferrer"><code>GET {endpoint}</code><ArrowSquareOutIcon size={16} /></a>)}</div></div>
  </section>;
}
