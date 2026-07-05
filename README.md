# QuizSpark

A minimal end-to-end quiz generator + delivery app: a teacher enters a topic
and grade band, Gemini generates a 5-question multiple-choice quiz, the
teacher publishes it, and students take it and see their score with
explanations.

## Stack

- **Server:** Node.js + Express, JSON-file storage (`server/data/*.json`)
- **Client:** React + Vite
- **AI:** Google Gemini API (`@google/genai`) — chosen over Claude for its
  ongoing free tier (no credit card, no trial-credit expiry). The assignment
  brief explicitly lists Gemini as an acceptable substitute for Claude.

## Setup

Requires Node 18+.

```bash
# 1. Server
cd server
cp .env.example .env      # then paste your Gemini API key into .env
npm install
npm run dev                # http://localhost:4000

# 2. Client (separate terminal)
cd client
npm install
npm run dev                # http://localhost:5173
```

Open http://localhost:5173. The Vite dev server proxies `/api/*` to the
Express server, so no CORS config is needed in dev.

Get a free Gemini API key (no card required) at
https://aistudio.google.com/app/apikey.

## How it works

1. **Teacher view** — enter a topic + grade band → `POST /api/quizzes/generate`
   calls Gemini, validates the JSON it returns, and shows a preview.
   "Publish" persists it (`POST /api/quizzes`).
2. **Student view** — pick a published quiz, answer all 5 questions, submit.
   The server scores it server-side (the client never sees `correctIndex`
   until after submission) and returns per-question explanations.
3. **Teacher view (attempts)** — expand a published quiz to see everyone
   who's taken it, their score, and timestamp.

## No API key set up yet? Use mock mode

While you're getting a Gemini key generated, set `MOCK_MODE=true` in
`server/.env` (this is the default in `.env.example`) to develop and test
the entire app for free — it returns an instantly generated placeholder
quiz (clearly labeled `[MOCK]`) instead of calling Gemini. Flip it to
`false` (or delete the line) once you have a key and want actual
AI-generated quizzes for your real demo/submission.

## AI integration notes (Part A)

- Generation logic: `server/src/quizGenerator.js`
- The prompt asks for raw JSON matching a fixed schema (5 questions, 4
  options each, `correctIndex`, one-sentence `explanation`).
- **Reliability handling:** the raw model output isn't trusted. It's run
  through `extractJson` (strips stray ```json fences) and `validateQuiz`
  (checks question count, option count, a valid `correctIndex`, non-empty
  explanations). If validation fails, the code makes **one repair call**
  that shows the model its own broken output plus the exact validation
  error, and asks it to fix that specific problem. If that still fails, it
  regenerates from scratch once more. Total cap: 3 model calls, so a
  persistently broken response can't loop forever — it surfaces a clear
  `502` to the teacher instead.
- **Prompt iteration note:** the comment block above `buildPrompt()` in
  `quizGenerator.js` describes the kind of failure mode this design targets
  (fence-wrapped JSON, wrong question counts, grade-band mismatches).
  **Before you submit:** actually run a few generations yourself against the
  real Gemini API, note what its first raw output really looked like for
  you, and replace that comment / write your own paragraph in
  `CLAUDE_LOG.md` with what you *actually* observed and changed. Don't
  submit it verbatim — the evaluator is specifically looking for your real
  iteration, not a plausible-sounding one.

## What's done

- Full generate → preview → publish → take → score → review-attempts loop
- Validation + repair/retry around the LLM call
- Works across arbitrary topics and all 4 grade bands (schema-driven, not
  hardcoded per topic)
- Free-tier-friendly: mock mode for zero-cost development, Gemini's free
  tier for real generation

## What's not done / known limitations

- No auth — student identity is just a typed name, as the spec allows.
- No edit-after-publish flow for quizzes (would add a `PATCH /api/quizzes/:id`).
- JSON-file storage isn't safe under concurrent writes; fine for this scope,
  would move to SQLite/Postgres for anything real (see the comment at the
  top of `server/src/db.js` for the reasoning).
- No loading skeletons / optimistic UI — just basic disabled-button states.
- Minimal styling — functional, not polished.
- Gemini's free tier has rate limits (requests per minute/day) - fine for a
  demo, would need a paid tier for real classroom-scale traffic.

## Deploying (optional)

Client: `npm run build` in `client/` produces `dist/`, deployable to
Vercel/Netlify. Server: deployable as-is to Render/Railway; set
`GEMINI_API_KEY` and `GEMINI_MODEL` as environment variables there.
