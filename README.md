# CupMarket Intelligence

A standalone, read-only analytics workspace for exploring CupMarket prices,
tournament probabilities, historical snapshots, match impacts, and model evidence.

## Product areas

- Tournament command center with group tables, stage navigation, and the locked knockout bracket.
- Four-team comparison workspace with price history and stage-probability ladders.
- Snapshot replay for explaining how a team moved after each model publication.
- Searchable data explorer with complete CSV and JSON downloads.
- Reproducible, seeded scenario simulation with semi-final and final winner locks.
- Model trust view separating historical validation, live evidence, and adaptive guardrails.

Views can be shared directly with query parameters, for example
`?view=compare&teams=Spain,Argentina` or `?view=timeline&team=Spain`.

## Data API

| Route | Purpose |
| --- | --- |
| `GET /api/tournament/overview` | Compact tournament, market, group, match, and model summary |
| `GET /api/tournament/bracket` | Locked knockout progression |
| `GET /api/teams` | Current team market |
| `GET /api/teams/:team` | One team and its full publication history |
| `GET /api/compare?teams=Spain,Argentina` | Up to four aligned team histories |
| `GET /api/timeline?team=Spain` | One team's replay timeline |
| `GET /api/matches` | Fixtures and published live predictions |
| `GET /api/download?dataset=teams&format=csv` | Full CSV or JSON export |
| `GET/POST /api/scenario` | Default or explicitly locked seeded simulation |

Every response is tied to a source commit. The scenario API is an exploratory
conditional Monte Carlo layer using official published probabilities; it does not
replace or write back to the official model publication.

## Architecture

- Next.js and TypeScript, optimized for Vercel.
- Official data is read from `hayalows/cupmarket-2026`.
- Every request resolves `main` to one commit SHA before loading data files, so a
  page never mixes outputs from different model publications.
- The application never writes to the official CupMarket repository or pipeline.

## Local development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Validation

```bash
pnpm lint
pnpm typecheck
pnpm build
```

## Deployment

The repository is ready for Vercel's standard Next.js deployment. No environment
variables are required for the public, read-only data source.

Football data provided by the Football-Data.org API.
