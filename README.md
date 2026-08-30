# YUGA Assistant — chatbot backend + frontend

Full-stack chatbot for the YUGA renewable energy / battery marketplace, grounded in the
YUGA project spec. Node/Express backend, a JSON-file store for chat history (no native
build tools required), Google's **Gemini API on the free tier** as the model (no billing
needed), and two frontends.

## What was wrong with the version you pasted in, and what changed

1. **Invalid / wrong-format API key, called directly from the browser.**
   `AQ.Ab8RN6IX...` isn't a valid Gemini API key format (real ones look like
   `AIzaSy...`), so every request came back with `response.ok === false`, which is why
   you always hit the generic `"Sorry, YUGA AI couldn't generate a response"` branch —
   regardless of what you actually typed.
2. **The key was hardcoded in client-side JS**, meaning anyone opening dev tools (as you
   did) can read and reuse it. This needed fixing structurally, not just by swapping in a
   working key.
3. **Fix:** the browser now calls **your own server** at `POST /api/chat`. The server
   holds the real API key (`ANTHROPIC_API_KEY`, never shipped to the browser), calls
   Claude, and returns the reply. `public-v2/script.js` also now surfaces the *real*
   server-side error message (e.g. "missing API key") instead of a generic one, so future
   issues are diagnosable instead of hidden.
4. **Storage switched from `better-sqlite3` to a plain JSON file** (`server/db.js`,
   `data.json`). `better-sqlite3` needs a native C++ addon compiled at install time,
   which fails on Windows without Visual Studio's "Desktop development with C++"
   workload installed — that's the `node-gyp` / `find-visualstudio` error you'd hit
   otherwise. The JSON store needs nothing beyond Node itself and behaves the same way
   for this app's scale (sessions + message history).
5. **Fabricated platform rule removed.** Your original system prompt asserted a hard
   `"Operating Radius Limit: 5k-10k"` — that number isn't in the YUGA spec you gave me.
   The backend's knowledge base (`server/knowledgeBase.js`, topic `distance-p2p`) instead
   grounds the answer in what the spec actually says: energy delivery requires grid
   compatibility, and long-distance/cross-region trading is a *roadmap* item, not a
   current hard-coded radius.

## Project structure

```
yuga-chatbot/
├── server/
│   ├── server.js         # Express app entry point
│   ├── db.js              # JSON-file store (data.json): sessions + messages
│   ├── knowledgeBase.js    # YUGA spec, chunked + keyword-retrieved for grounding
│   └── routes/
│       └── chat.js         # POST /api/chat, GET /api/chat/history/:sessionId
├── public-v2/               # Your card-style UI (fixed) — served at "/"
│   ├── index.html
│   ├── style.css
│   └── script.js
├── public/                  # Alternate "night grid" UI — served at "/design"
│   ├── index.html
│   ├── styles.css
│   └── chat.js
├── package.json
├── .env.example
└── data.json                # created automatically on first run
```

## Setup

```bash
cd yuga-chatbot
npm install
cp .env.example .env
```

Edit `.env` and add a **free** Gemini API key from https://aistudio.google.com/apikey
(sign in with a Google account, click "Create API key" — no credit card, no billing setup):

```
GEMINI_API_KEY=your-key-here
```

Note: on the free tier Google may use your prompts to improve their models, and there are
rate limits (fine for development/testing/coursework; not meant for production traffic).

Run it:

```bash
npm start
```

Then open **http://localhost:3000** — that's your card-style UI, now working.
The alternate design is at **http://localhost:3000/design**.

## How grounding works

`server/knowledgeBase.js` holds the actual YUGA spec, split into topic chunks (P2P flow,
IoT integration, distance/grid limits, security, AI features, battery info, roadmap, etc).
On each message, `server/routes/chat.js` does simple keyword retrieval to pull the most
relevant chunks and injects them into Claude's context, so answers reflect what YUGA
actually does rather than invented specifics. If you expand the spec, add more entries to
the `KB` array — no other code needs to change.

## If you want to swap the model

The backend is model-agnostic at the routing level. `server/routes/chat.js` currently
calls Gemini directly via `fetch` (no SDK needed). To use Claude instead (paid, but
higher quality), swap in the `@anthropic-ai/sdk` and `process.env.ANTHROPIC_API_KEY` —
the frontend and knowledge base don't need to change either way.

## Notes

- Chat history is stored per-session (a random ID generated per browser tab) in
  `data.json`, so refreshing the page restores the conversation.
- There's a basic rate limit (30 requests / 5 min / IP) on `/api/chat` to avoid runaway
  API costs from one client.
- This bot cannot execute real transactions or read live account data — it explains how
  YUGA is designed to work and says so explicitly when asked to "do" something.
