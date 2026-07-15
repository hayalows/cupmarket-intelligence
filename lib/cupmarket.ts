import { parse } from "csv-parse/sync";

const SOURCE_REPOSITORY = "hayalows/cupmarket-2026";
const SOURCE_API = `https://api.github.com/repos/${SOURCE_REPOSITORY}`;
const RAW_BASE = `https://raw.githubusercontent.com/${SOURCE_REPOSITORY}`;
const REVALIDATE_SECONDS = 300;

type CsvRow = Record<string, string>;

type PublicationManifest = {
  generated_at_utc: string;
  publication: {
    status: string;
    last_checked_at_utc: string;
    model_generated_at_utc: string;
    model_version: string;
    bracket_mode: string;
  };
  tournament: {
    matches_total: number;
    matches_finished: number;
    teams_tracked: number;
    actual_knockout_results_used: number;
    number_of_simulations: number;
  };
  adaptive_guardrail: {
    decision: string;
    comparison_sample_size: number;
    minimum_sample_size: number;
    message: string;
  };
  archive: {
    history_snapshot_count: number;
  };
};

type HistoricalEvaluation = {
  outcome_accuracy: number;
  outcome_log_loss: number;
  outcome_multiclass_brier: number;
  holdout_rows: number;
  final_fit_rows: number;
};

type LiveEvaluation = {
  eligible_completed_predictions: number;
  accuracy: number;
  log_loss: number;
  multiclass_brier: number;
};

export type MarketTeam = {
  team: string;
  group: string;
  price: number;
  rank: number;
  elo: number;
  championProbability: number;
  finalProbability: number;
  eliminated: boolean;
  priceChange: number;
  priceChangePercent: number;
};

export type ReplayPoint = {
  timestamp: string;
  price: number;
  rank: number;
  elo: number;
  championProbability: number;
  round32Probability: number;
};

export type MatchImpact = {
  team: string;
  priceChange: number;
  priceChangePercent: number;
  priceAfter: number;
  triggerMatches: string;
  relationship: string;
};

export type CupMarketIntelligence = {
  sourceRepository: string;
  sourceCommit: string;
  publishedAt: string;
  checkedAt: string;
  publicationStatus: string;
  modelVersion: string;
  bracketMode: string;
  summary: {
    teams: number;
    matchesFinished: number;
    matchesTotal: number;
    simulations: number;
    snapshots: number;
    knockoutResults: number;
  };
  market: MarketTeam[];
  replayByTeam: Record<string, ReplayPoint[]>;
  latestMatchImpacts: MatchImpact[];
  model: {
    historicalAccuracy: number;
    liveAccuracy: number;
    livePredictions: number;
    historicalLogLoss: number;
    liveLogLoss: number;
    brier: number;
    holdoutRows: number;
    fitRows: number;
  };
  adaptive: {
    decision: string;
    sampleSize: number;
    minimumSampleSize: number;
    message: string;
  };
};

function numberValue(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function booleanValue(value: string | undefined): boolean {
  return String(value).toLowerCase() === "true";
}

async function fetchSourceCommit(): Promise<string> {
  const response = await fetch(`${SOURCE_API}/commits/main`, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "CupMarket-Intelligence",
    },
    next: { revalidate: REVALIDATE_SECONDS },
  });

  if (!response.ok) {
    throw new Error(`Unable to resolve CupMarket source commit: ${response.status}`);
  }

  const payload = (await response.json()) as { sha?: string };
  if (!payload.sha || payload.sha.length < 7) {
    throw new Error("CupMarket source commit is missing.");
  }
  return payload.sha;
}

async function fetchText(commit: string, path: string): Promise<string> {
  const response = await fetch(`${RAW_BASE}/${commit}/${path}`, {
    headers: { "User-Agent": "CupMarket-Intelligence" },
    next: { revalidate: REVALIDATE_SECONDS },
  });
  if (!response.ok) {
    throw new Error(`Unable to read ${path}: ${response.status}`);
  }
  return response.text();
}

async function fetchJson<T>(commit: string, path: string): Promise<T> {
  return JSON.parse(await fetchText(commit, path)) as T;
}

async function fetchCsv(commit: string, path: string): Promise<CsvRow[]> {
  return parse(await fetchText(commit, path), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
  }) as CsvRow[];
}

function buildReplay(rows: CsvRow[]): Record<string, ReplayPoint[]> {
  const byTeam: Record<string, ReplayPoint[]> = {};
  for (const row of rows) {
    const team = row.team;
    if (!team || !row.generated_at_utc) continue;
    const point: ReplayPoint = {
      timestamp: row.generated_at_utc,
      price: numberValue(row.cupmarket_price),
      rank: numberValue(row.market_rank),
      elo: numberValue(row.live_elo),
      championProbability: numberValue(row.prob_champion),
      round32Probability: numberValue(row.prob_reach_round_32),
    };
    (byTeam[team] ??= []).push(point);
  }

  for (const points of Object.values(byTeam)) {
    points.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }
  return byTeam;
}

function latestImpacts(rows: CsvRow[]): MatchImpact[] {
  const snapshots = rows.map((row) => row.snapshot_id).filter(Boolean).sort();
  const latestSnapshot = snapshots.at(-1);
  if (!latestSnapshot) return [];

  return rows
    .filter((row) => row.snapshot_id === latestSnapshot)
    .map((row) => ({
      team: row.affected_team,
      priceChange: numberValue(row.price_change),
      priceChangePercent: numberValue(row.price_change_percent),
      priceAfter: numberValue(row.price_after),
      triggerMatches: row.trigger_matches || "Latest completed match",
      relationship: row.relationship_to_matches || "Indirect tournament effect",
    }))
    .sort((a, b) => Math.abs(b.priceChange) - Math.abs(a.priceChange))
    .slice(0, 8);
}

export async function getCupMarketIntelligence(): Promise<CupMarketIntelligence> {
  const commit = await fetchSourceCommit();
  const [manifest, prices, snapshots, impacts, historical, live] = await Promise.all([
    fetchJson<PublicationManifest>(commit, "data/publication_manifest.json"),
    fetchCsv(commit, "data/cupmarket_prices_latest.csv"),
    fetchCsv(commit, "data/history/team_snapshots.csv"),
    fetchCsv(commit, "data/history/match_impacts.csv"),
    fetchJson<HistoricalEvaluation>(commit, "data/phase3_goal_model_evaluation.json"),
    fetchJson<LiveEvaluation>(commit, "data/phase4_live_evaluation.json"),
  ]);

  const market = prices
    .map((row): MarketTeam => ({
      team: row.team,
      group: row.group,
      price: numberValue(row.cupmarket_price),
      rank: numberValue(row.market_rank),
      elo: numberValue(row.live_elo),
      championProbability: numberValue(row.prob_champion),
      finalProbability: numberValue(row.prob_reach_final),
      eliminated: booleanValue(row.is_eliminated),
      priceChange: numberValue(row.price_change),
      priceChangePercent: numberValue(row.price_change_percent),
    }))
    .sort((a, b) => a.rank - b.rank);

  if (market.length !== manifest.tournament.teams_tracked) {
    throw new Error("The CupMarket price table does not match the publication manifest.");
  }

  return {
    sourceRepository: SOURCE_REPOSITORY,
    sourceCommit: commit,
    publishedAt: manifest.publication.model_generated_at_utc,
    checkedAt: manifest.publication.last_checked_at_utc,
    publicationStatus: manifest.publication.status,
    modelVersion: manifest.publication.model_version,
    bracketMode: manifest.publication.bracket_mode,
    summary: {
      teams: manifest.tournament.teams_tracked,
      matchesFinished: manifest.tournament.matches_finished,
      matchesTotal: manifest.tournament.matches_total,
      simulations: manifest.tournament.number_of_simulations,
      snapshots: manifest.archive.history_snapshot_count,
      knockoutResults: manifest.tournament.actual_knockout_results_used,
    },
    market,
    replayByTeam: buildReplay(snapshots),
    latestMatchImpacts: latestImpacts(impacts),
    model: {
      historicalAccuracy: historical.outcome_accuracy,
      liveAccuracy: live.accuracy,
      livePredictions: live.eligible_completed_predictions,
      historicalLogLoss: historical.outcome_log_loss,
      liveLogLoss: live.log_loss,
      brier: live.multiclass_brier,
      holdoutRows: historical.holdout_rows,
      fitRows: historical.final_fit_rows,
    },
    adaptive: {
      decision: manifest.adaptive_guardrail.decision,
      sampleSize: manifest.adaptive_guardrail.comparison_sample_size,
      minimumSampleSize: manifest.adaptive_guardrail.minimum_sample_size,
      message: manifest.adaptive_guardrail.message,
    },
  };
}
