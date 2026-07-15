# CupMarket Intelligence

A standalone, read-only analytics workspace for exploring CupMarket prices,
tournament probabilities, historical snapshots, match impacts, and model evidence.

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
