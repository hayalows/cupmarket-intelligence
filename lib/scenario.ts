import "server-only";

import type { MarketTeam, TournamentOverview } from "@/lib/cupmarket";

export type ScenarioRequest = {
  semiWinner?: string;
  finalWinner?: string;
  simulations?: number;
  seed?: number;
};

export type ScenarioResult = {
  engineVersion: string;
  sourceCommit: string;
  seed: number;
  simulations: number;
  fixedFinalist: string;
  semiFinalists: string[];
  assumptions: string[];
  probabilities: Array<{
    team: string;
    reachFinal: number;
    champion: number;
    officialChampion: number;
    delta: number;
  }>;
};

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function boundedSimulations(value: number | undefined): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 20_000;
  return Math.min(50_000, Math.max(1_000, Math.round(parsed)));
}

function finalWinProbability(team: MarketTeam): number {
  if (team.probabilities.final > 0) {
    return Math.min(1, Math.max(0, team.probabilities.champion / team.probabilities.final));
  }
  return 0;
}

function eloWinProbability(home: MarketTeam, away: MarketTeam): number {
  return 1 / (1 + 10 ** ((away.elo - home.elo) / 500));
}

export function runScenario(overview: TournamentOverview, request: ScenarioRequest): ScenarioResult {
  const simulations = boundedSimulations(request.simulations);
  const seed = Number.isFinite(Number(request.seed)) ? Math.trunc(Number(request.seed)) : 20260715;
  const finalMatch = overview.bracket.find((match) => match.stage === "FINAL");
  if (!finalMatch) throw new Error("The official bracket does not contain a final.");

  if (finalMatch.status === "FINISHED" && finalMatch.advancingTeam) {
    return {
      engineVersion: "official-conditional-monte-carlo-v1",
      sourceCommit: overview.sourceCommit,
      seed,
      simulations,
      fixedFinalist: finalMatch.advancingTeam,
      semiFinalists: [],
      assumptions: ["The tournament final is complete, so the official champion is fixed."],
      probabilities: overview.market
        .filter((team) => team.team === finalMatch.advancingTeam)
        .map((team) => ({ team: team.team, reachFinal: 1, champion: 1, officialChampion: 1, delta: 0 })),
    };
  }

  const unfinishedSemi = overview.bracket.find(
    (match) => match.stage === "SEMI_FINALS" && match.status !== "FINISHED",
  );
  const fixedFinalistName = finalMatch.homeTeam || finalMatch.awayTeam;
  const fixedFinalist = overview.market.find((team) => team.team === fixedFinalistName);
  if (!fixedFinalist) throw new Error("The fixed finalist is missing from the current market.");

  const semiFinalistNames = unfinishedSemi
    ? [unfinishedSemi.homeTeam, unfinishedSemi.awayTeam].filter(Boolean)
    : [finalMatch.homeTeam, finalMatch.awayTeam].filter((team) => team && team !== fixedFinalistName);
  const semiFinalists = semiFinalistNames
    .map((name) => overview.market.find((team) => team.team === name))
    .filter((team): team is MarketTeam => Boolean(team));
  if (!semiFinalists.length) throw new Error("No remaining challenger path is available.");

  const totalFinalProbability = semiFinalists.reduce((sum, team) => sum + team.probabilities.final, 0);
  const semiWeights = new Map(
    semiFinalists.map((team) => [
      team.team,
      totalFinalProbability > 0 ? team.probabilities.final / totalFinalProbability : 1 / semiFinalists.length,
    ]),
  );

  const requestedSemiWinner = request.semiWinner && request.semiWinner !== "model" ? request.semiWinner : "";
  const requestedFinalWinner = request.finalWinner && request.finalWinner !== "model" ? request.finalWinner : "";
  if (requestedSemiWinner && !semiWeights.has(requestedSemiWinner)) {
    throw new Error("The selected semi-final winner is not part of the remaining semi-final.");
  }
  const possibleFinalWinners = new Set([fixedFinalist.team, ...semiFinalists.map((team) => team.team)]);
  if (requestedFinalWinner && !possibleFinalWinners.has(requestedFinalWinner)) {
    throw new Error("The selected final winner is not on a remaining path to the final.");
  }
  if (
    requestedSemiWinner &&
    requestedFinalWinner &&
    requestedFinalWinner !== fixedFinalist.team &&
    requestedFinalWinner !== requestedSemiWinner
  ) {
    throw new Error("The selected final winner conflicts with the selected semi-final winner.");
  }

  const random = seededRandom(seed);
  const finalists = new Map<string, number>();
  const champions = new Map<string, number>();
  for (let run = 0; run < simulations; run += 1) {
    let challenger: MarketTeam;
    const forcedChallenger = requestedSemiWinner || (
      requestedFinalWinner && requestedFinalWinner !== fixedFinalist.team ? requestedFinalWinner : ""
    );
    if (forcedChallenger) {
      challenger = semiFinalists.find((team) => team.team === forcedChallenger)!;
    } else {
      const draw = random();
      let cursor = 0;
      challenger = semiFinalists.at(-1)!;
      for (const team of semiFinalists) {
        cursor += semiWeights.get(team.team) ?? 0;
        if (draw <= cursor) {
          challenger = team;
          break;
        }
      }
    }

    finalists.set(fixedFinalist.team, (finalists.get(fixedFinalist.team) ?? 0) + 1);
    finalists.set(challenger.team, (finalists.get(challenger.team) ?? 0) + 1);

    let champion: string;
    if (requestedFinalWinner) {
      champion = requestedFinalWinner;
    } else {
      const officialConditional = finalWinProbability(challenger);
      const challengerWin = officialConditional > 0
        ? officialConditional
        : 1 - eloWinProbability(fixedFinalist, challenger);
      champion = random() < challengerWin ? challenger.team : fixedFinalist.team;
    }
    champions.set(champion, (champions.get(champion) ?? 0) + 1);
  }

  const contenders = [fixedFinalist, ...semiFinalists];
  const probabilities = contenders
    .map((team) => {
      const champion = (champions.get(team.team) ?? 0) / simulations;
      return {
        team: team.team,
        reachFinal: (finalists.get(team.team) ?? 0) / simulations,
        champion,
        officialChampion: team.probabilities.champion,
        delta: champion - team.probabilities.champion,
      };
    })
    .sort((a, b) => b.champion - a.champion);

  return {
    engineVersion: "official-conditional-monte-carlo-v1",
    sourceCommit: overview.sourceCommit,
    seed,
    simulations,
    fixedFinalist: fixedFinalist.team,
    semiFinalists: semiFinalists.map((team) => team.team),
    assumptions: [
      "Remaining semi-final paths use the official published probability of reaching the final.",
      "Final outcomes use official champion probability conditional on reaching the final.",
      "When an official conditional is unavailable, the CupMarket 500-point Elo logistic fallback is used.",
      "Locked winners override the corresponding simulated match and results are reproducible from the seed.",
    ],
    probabilities,
  };
}
