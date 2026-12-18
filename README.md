# MB Quiz

Live, Kahoot-style trivia with questions from the [Open Trivia Database](https://opentdb.com).

## How a game works

1. **Host**: open the site on the big screen and press **Host a game**. You get a 6-digit code and a QR code.
2. **Players**: join from a phone or PC at `/join` (or by scanning the QR code) and pick a name.
3. **Settings** (in the lobby):
   - language: English or Danish, for every screen in the game
   - points to win, or no target
   - number of rounds, or unlimited
   - difficulty: mixed, easy, medium or hard
   - time to answer and time to vote, each of which can be unlimited
4. **Each round**:
   - Players vote between 4 random categories. A tie is settled at random.
   - A random question from that category appears on the big screen and on every device, with a countdown.
   - A player who answers sees **Answer locked**.
   - The host presses **Reveal answer**: one point per correct answer, and the live leaderboard updates.
5. **The game ends** when someone reaches the point target, or after the last round, when the most points wins. Tied players share a place. The host can also end the game at any time.
   - Without a timer, voting ends when everyone has voted or the host closes it, and answering ends when everyone has answered or the host reveals the answer.

## Architecture

Like music-berg, this is one Next.js app on Vercel with no separate backend:

- **API routes** (`src/app/api/games/...`) hold all the game logic (`src/lib/game.ts`). The server decides every phase change, and correct answers are never sent to players before the reveal.
- **Postgres** (`DATABASE_URL`, e.g. Neon from the Vercel Marketplace) stores the games. Locally, PGlite runs in memory, so no setup is needed.
- **Real time**: every screen polls the game state about once a second (`src/lib/useGame.ts`). This works across Vercel's serverless instances. Countdowns run locally, corrected for clock drift.
- **OpenTDB** is called from the server, with a session token per game so questions don't repeat.
- **Languages**: the host picks one language per game (English or Danish; the start page's choice is the default). Interface text is translated by hand in `src/lib/i18n.ts`. In a Danish game, each question and its answers are translated by the Claude API (`src/lib/translate.ts`) while the round loads, keeping the answers in order so scoring is unchanged. Without `ANTHROPIC_API_KEY`, or if a translation fails, the question is shown in English.

## Run locally

```bash
npm install
npm run dev
```

Set `OPENTDB_MOCK=1` to use offline placeholder questions. Set `ANTHROPIC_API_KEY` to translate questions in Danish games.

## Deploy

See [docs/vercel.md](docs/vercel.md).
