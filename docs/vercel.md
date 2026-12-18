# Deploy MB Quiz on Vercel

1. Import the GitHub repository as a Vercel project (framework: Next.js).
2. **Storage → Connect Database → Neon (Postgres)** and connect it to the project. This sets `DATABASE_URL` (and `DATABASE_URL_UNPOOLED`).
3. Deploy. `npm run build` runs `scripts/migrate.mjs`, which creates the tables when `DATABASE_URL` is set.

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string. Without it the app falls back to in-memory PGlite, which does not work on serverless. |
| `DATABASE_URL_UNPOOLED` | Optional | Used for migrations if present. |
| `ANTHROPIC_API_KEY` | For Danish | Claude API key, used to translate questions in games set to Danish. Without it, those questions stay in English. |
| `OPENTDB_MOCK` | No | `1` serves placeholder questions (local testing only). |

Games expire after 8 hours.
