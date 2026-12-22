# Deploy MB Quiz on Vercel

1. Import the GitHub repository as a Vercel project (framework: Next.js).
2. **Storage → Connect Database → Neon (Postgres)** and connect it to the project. This sets `DATABASE_URL` (and `DATABASE_URL_UNPOOLED`).
3. Deploy. `npm run build` runs `scripts/migrate.mjs`, which creates the tables when `DATABASE_URL` is set.

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string. Without it the app falls back to in-memory PGlite, which does not work on serverless. |
| `DATABASE_URL_UNPOOLED` | Optional | Used for migrations if present. |
| `ANTHROPIC_API_KEY` | For Danish and custom games | Claude API key. Translates questions in Danish games (without it they stay in English) and writes categories and questions for custom games (without it custom games can't be created). Custom games use the web search tool, which must be allowed for your organization in the Claude Console. |
| `OPENTDB_MOCK` | No | `1` serves placeholder questions (local testing only). |

Games expire after 8 hours.

Loading an AI question can take up to about a minute, so the game routes set `maxDuration = 120`. That needs a Vercel plan that allows functions to run that long.
