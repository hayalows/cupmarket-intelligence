import "server-only";

import { parse } from "csv-parse/sync";
import { cache } from "react";

export const SOURCE_REPOSITORY = "hayalows/cupmarket-2026";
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
  archive: { history_snapshot_count: number };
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

export type DataProvenance = {
  sourceRepository: string;
  sourceCommit: string;
  publishedAt: string;
  checkedAt: string;
  publicationStatus: string;
  modelVersion: string;
  bracketMode: string;
};

export type StageProbabilities = {
  groupFirst: number;
  round32: number;
  round16: number;
  quarterFinal: number;
  semiFinal: number;
  final: number;
  champion: number;
  runnerUp: number;
};

export type MarketTeam = {
  team: string;
  group: string;
  price: number;
  rank: number;
  elo: number;
  eliminated: boolean;
  priceChange: number;
  priceChangePercent: number;
  openingPrice: number;
  openingRank: number;
  openingElo: number;
  changeSinceOpening: number;
  rankChangeSinceOpening: number;
  eloChangeSinceOpening: number;
  probabilities: StageProbabilities;
};

export type GroupStanding = {
  group: string;
  position: number;
  team: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
};

export type KnockoutMatch = {
  logicalMatchNumber: number;
  matchId: number;
  stage: string;
  utcDate: string;
  status: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number | null;
  awayScore: number | null;
  advancingTeam: string;
  decisionMethod: string;
};

export type TournamentMatch = {
  matchId: number;
  utcDate: string;
  status: string;
  stage: string;
  group: string;
  matchday: number | null;
  homeTeam: string;
  awayTeam: string;
  winner: string;
  homeScore: number | null;
  awayScore: number | null;
};

export type LivePrediction = {
  matchId: number;
  utcDate: string;
  status: string;
  stage: string;
  homeTeam: string;
  awayTeam: string;
  expectedHomeGoals: number;
  expectedAwayGoals: number;
  homeWin: number;
  draw: number;
  awayWin: number;
  homeAdvance: number;
  awayAdvance: number;
  mostLikelyScore: string;
  adaptiveEnabled: boolean;
};

export type MatchImpact = {
  snapshotId: string;
  team: string;
  priceChange: number;
  priceChangePercent: number;
  priceAfter: number;
  championProbability: number;
  triggerMatches: string;
  relationship: string;
};

export type ReplayPoint = {
  timestamp: string;
  price: number;
  rank: number;
  elo: number;
  priceChange: number;
  priceChangePercent: number;
  championProbability: number;
  round32Probability: number;
  finalProbability: number;
  triggerMatches: string;
  snapshotType: string;
};

export type TeamComparison = {
  profile: MarketTeam;
  history: ReplayPoint[];
};

export type ComparisonData = DataProvenance & {
  teams: TeamComparison[];
  snapshots: string[];
};

export type TimelineData = DataProvenance & {
  team: MarketTeam;
  points: ReplayPoint[];
};

export type TournamentOverview = DataProvenance & {
  summary: {
    teams: number;
    activeTeams: number;
    matchesFinished: number;
    matchesTotal: number;
    simulations: number;
    snapshots: number;
    knockoutResults: number;
  };
  market: MarketTeam[];
  groups: GroupStanding[];
  bracket: KnockoutMatch[];
  matches: TournamentMatch[];
  predictions: LivePrediction[];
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

export type DownloadDataset = "teams" | "groups" | "bracket" | "matches" | "predictions";

function numberValue(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function nullableNumber(value: string | undefined): number | null {
  if (value == null || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function booleanValue(value: string | undefined): boolean {
  return String(value).toLowerCase() === "true";
}

function probabilities(row: CsvRow): StageProbabilities {
  return {
    groupFirst: numberValue(row.prob_finish_1st_group),
    round32: numberValue(row.prob_reach_round_32),
    round16: numberValue(row.prob_reach_round_16),
    quarterFinal: numberValue(row.prob_reach_quarter_final),
    semiFinal: numberValue(row.prob_reach_semi_final),
    final: numberValue(row.prob_reach_final),
    champion: numberValue(row.prob_champion),
    runnerUp: numberValue(row.prob_runner_up),
  };
}

export const fetchSourceCommit = cache(async (): Promise<string> => {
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
});

async function fetchText(commit: string, path: string, large = false): Promise<string> {
  const response = await fetch(`${RAW_BASE}/${commit}/${path}`, {
    headers: { "User-Agent": "CupMarket-Intelligence" },
    ...(large ? { cache: "no-store" as const } : { next: { revalidate: REVALIDATE_SECONDS } }),
  });
  if (!response.ok) throw new Error(`Unable to read ${path}: ${response.status}`);
  return response.text();
}

async function fetchJson<T>(commit: string, path: string): Promise<T> {
  return JSON.parse(await fetchText(commit, path)) as T;
}

async function fetchCsv(commit: string, path: string, large = false): Promise<CsvRow[]> {
  return parse(await fetchText(commit, path, large), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
  }) as CsvRow[];
}

function mapReplay(rows: CsvRow[]): ReplayPoint[] {
  return rows
    .map((row) => ({
      timestamp: row.generated_at_utc || row.snapshot_id,
      price: numberValue(row.cupmarket_price),
      rank: numberValue(row.market_rank),
      elo: numberValue(row.live_elo),
      priceChange: numberValue(row.price_change),
      priceChangePercent: numberValue(row.price_change_percent),
      championProbability: numberValue(row.prob_champion),
      round32Probability: numberValue(row.prob_reach_round_32),
      finalProbability: numberValue(row.prob_reach_final),
      triggerMatches: row.trigger_matches || "Official model refresh",
      snapshotType: row.snapshot_type || "publication_refresh",
    }))
    .filter((point) => Boolean(point.timestamp))
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

function latestImpacts(rows: CsvRow[]): MatchImpact[] {
  const latestSnapshot = rows.map((row) => row.snapshot_id).filter(Boolean).sort().at(-1);
  if (!latestSnapshot) return [];
  return rows
    .filter((row) => row.snapshot_id === latestSnapshot)
    .map((row) => ({
      snapshotId: latestSnapshot,
      team: row.affected_team,
      priceChange: numberValue(row.price_change),
      priceChangePercent: numberValue(row.price_change_percent),
      priceAfter: numberValue(row.price_after),
      championProbability: numberValue(row.champion_probability_after),
      triggerMatches: row.trigger_matches || "Latest completed match",
      relationship: row.relationship_to_matches || "Indirect tournament effect",
    }))
    .sort((a, b) => Math.abs(b.priceChange) - Math.abs(a.priceChange))
    .slice(0, 10);
}

function provenance(commit: string, manifest: PublicationManifest): DataProvenance {
  return {
    sourceRepository: SOURCE_REPOSITORY,
    sourceCommit: commit,
    publishedAt: manifest.publication.model_generated_at_utc,
    checkedAt: manifest.publication.last_checked_at_utc,
    publicationStatus: manifest.publication.status,
    modelVersion: manifest.publication.model_version,
    bracketMode: manifest.publication.bracket_mode,
  };
}

export const getTournamentOverview = cache(async (): Promise<TournamentOverview> => {
  const commit = await fetchSourceCommit();
  const [manifest, prices, baselines, groupRows, bracketRows, matchRows, predictionRows, impacts, historical, live] =
    await Promise.all([
      fetchJson<PublicationManifest>(commit, "data/publication_manifest.json"),
      fetchCsv(commit, "data/cupmarket_prices_latest.csv"),
      fetchCsv(commit, "data/history/tournament_baseline.csv"),
      fetchCsv(commit, "data/current_group_tables.csv"),
      fetchCsv(commit, "data/knockout_progress_latest.csv"),
      fetchCsv(commit, "data/world_cup_2026_matches_latest.csv"),
      fetchCsv(commit, "data/world_cup_live_predictions_latest.csv"),
      fetchCsv(commit, "data/history/match_impacts.csv"),
      fetchJson<HistoricalEvaluation>(commit, "data/phase3_goal_model_evaluation.json"),
      fetchJson<LiveEvaluation>(commit, "data/phase4_live_evaluation.json"),
    ]);

  const baselineByTeam = new Map(baselines.map((row) => [row.team, row]));
  const market = prices
    .map((row): MarketTeam => {
      const baseline: CsvRow = baselineByTeam.get(row.team) ?? {};
      const price = numberValue(row.cupmarket_price);
      const rank = numberValue(row.market_rank);
      const elo = numberValue(row.live_elo);
      const openingPrice = numberValue(baseline.opening_price);
      const openingRank = numberValue(baseline.opening_market_rank);
      const openingElo = numberValue(baseline.opening_elo);
      return {
        team: row.team,
        group: row.group,
        price,
        rank,
        elo,
        eliminated: booleanValue(row.is_eliminated),
        priceChange: numberValue(row.price_change),
        priceChangePercent: numberValue(row.price_change_percent),
        openingPrice,
        openingRank,
        openingElo,
        changeSinceOpening: price - openingPrice,
        rankChangeSinceOpening: openingRank - rank,
        eloChangeSinceOpening: elo - openingElo,
        probabilities: probabilities(row),
      };
    })
    .sort((a, b) => a.rank - b.rank);

  if (market.length !== manifest.tournament.teams_tracked) {
    throw new Error("The CupMarket price table does not match the publication manifest.");
  }

  const groups = groupRows.map((row): GroupStanding => ({
    group: row.group,
    position: numberValue(row.position),
    team: row.team,
    played: numberValue(row.played),
    wins: numberValue(row.wins),
    draws: numberValue(row.draws),
    losses: numberValue(row.losses),
    goalsFor: numberValue(row.goals_for),
    goalsAgainst: numberValue(row.goals_against),
    goalDifference: numberValue(row.goal_difference),
    points: numberValue(row.points),
  }));

  const bracket = bracketRows.map((row): KnockoutMatch => ({
    logicalMatchNumber: numberValue(row.logical_match_number),
    matchId: numberValue(row.api_match_id),
    stage: row.stage,
    utcDate: row.utc_date,
    status: row.status,
    homeTeam: row.home_team,
    awayTeam: row.away_team,
    homeScore: nullableNumber(row.home_score),
    awayScore: nullableNumber(row.away_score),
    advancingTeam: row.advancing_team,
    decisionMethod: row.decision_method,
  }));

  const matches = matchRows.map((row): TournamentMatch => ({
    matchId: numberValue(row.match_id),
    utcDate: row.utc_date,
    status: row.status,
    stage: row.stage,
    group: row.group?.replace("GROUP_", "") || "",
    matchday: nullableNumber(row.matchday),
    homeTeam: row.home_team,
    awayTeam: row.away_team,
    winner: row.winner,
    homeScore: nullableNumber(row.home_score_full_time),
    awayScore: nullableNumber(row.away_score_full_time),
  }));

  const predictions = predictionRows.map((row): LivePrediction => ({
    matchId: numberValue(row.match_id),
    utcDate: row.utc_date,
    status: row.status,
    stage: row.stage,
    homeTeam: row.home_team,
    awayTeam: row.away_team,
    expectedHomeGoals: numberValue(row.expected_home_goals),
    expectedAwayGoals: numberValue(row.expected_away_goals),
    homeWin: numberValue(row.prob_home_win),
    draw: numberValue(row.prob_draw),
    awayWin: numberValue(row.prob_away_win),
    homeAdvance: numberValue(row.prob_home_advance),
    awayAdvance: numberValue(row.prob_away_advance),
    mostLikelyScore: row.most_likely_score,
    adaptiveEnabled: booleanValue(row.adaptive_prediction_enabled),
  }));

  return {
    ...provenance(commit, manifest),
    summary: {
      teams: manifest.tournament.teams_tracked,
      activeTeams: market.filter((team) => !team.eliminated).length,
      matchesFinished: manifest.tournament.matches_finished,
      matchesTotal: manifest.tournament.matches_total,
      simulations: manifest.tournament.number_of_simulations,
      snapshots: manifest.archive.history_snapshot_count,
      knockoutResults: manifest.tournament.actual_knockout_results_used,
    },
    market,
    groups,
    bracket,
    matches,
    predictions,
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
});

export async function getComparisonData(teamNames: string[]): Promise<ComparisonData> {
  const overview = await getTournamentOverview();
  const allowed = new Set(overview.market.map((team) => team.team));
  const selected = [...new Set(teamNames)].filter((team) => allowed.has(team)).slice(0, 4);
  if (!selected.length) selected.push(...overview.market.slice(0, 2).map((team) => team.team));
  const snapshots = await fetchCsv(overview.sourceCommit, "data/history/team_snapshots.csv", true);
  const teams = selected.map((team) => ({
    profile: overview.market.find((item) => item.team === team)!,
    history: mapReplay(snapshots.filter((row) => row.team === team)),
  }));
  const timestamps = [...new Set(teams.flatMap((team) => team.history.map((point) => point.timestamp)))].sort();
  return { ...overview, teams, snapshots: timestamps };
}

export async function getTimelineData(teamName: string): Promise<TimelineData> {
  const overview = await getTournamentOverview();
  const team = overview.market.find((item) => item.team === teamName) ?? overview.market[0];
  const snapshots = await fetchCsv(overview.sourceCommit, "data/history/team_snapshots.csv", true);
  return {
    ...overview,
    team,
    points: mapReplay(snapshots.filter((row) => row.team === team.team)),
  };
}

export async function getDownloadRows(dataset: DownloadDataset): Promise<Record<string, string | number | boolean | null>[]> {
  const overview = await getTournamentOverview();
  if (dataset === "teams") {
    return overview.market.map((team) => ({
      team: team.team,
      group: team.group,
      price: team.price,
      rank: team.rank,
      live_elo: team.elo,
      opening_price: team.openingPrice,
      change_since_opening: team.changeSinceOpening,
      prob_reach_final: team.probabilities.final,
      prob_champion: team.probabilities.champion,
      eliminated: team.eliminated,
    }));
  }
  if (dataset === "groups") return overview.groups as unknown as Record<string, string | number | boolean | null>[];
  if (dataset === "bracket") return overview.bracket as unknown as Record<string, string | number | boolean | null>[];
  if (dataset === "predictions") return overview.predictions as unknown as Record<string, string | number | boolean | null>[];
  return overview.matches as unknown as Record<string, string | number | boolean | null>[];
}
