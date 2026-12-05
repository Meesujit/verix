# Verix

A grounded drug-information agent — a small, honest take on what enterprise pharma AI
copilots (HCP med-info agents, patient-support agents) are actually solving: pharma AI
that cites the real FDA label instead of its training data, and knows when to hand off to a
human.

Built as a portfolio piece for a Frontend Developer application, using the tech stack the
role actually asks for, plus an AI-agent layer (Strands Agents) since the role explicitly
calls out "AI/LLM-powered UX patterns" and "LLM/AI integrations in products."

## What it does

Ask a question about any FDA-approved drug. The agent:

1. **Looks it up for real.** A Strands tool call hits the [openFDA Drug Label
   API](https://open.fda.gov/apis/drug/label/) — the agent cannot answer from memory.
2. **Reasons over the real label**, via Gemini (Strands' `GoogleModel`), and returns a
   Zod-validated structured object: `answer`, `safetyFlag`, `citations`.
3. **Shows its work.** Every citation is a verbatim excerpt from a named FDA label section,
   plus a GraphQL-backed "view the raw label" panel so you can compare the agent's answer
   against the unsynthesized source directly.
4. **Flags when to escalate.** Personal dosing, emergency symptoms, and pregnancy-specific
   risk get a "see a clinician" flag instead of an invented recommendation.
5. **Can read the answer aloud**, via Gemini's native TTS — a nod to the fact that enterprise
   pharma AI copilots are often voice-first products; this demo is text-first but the voice-orb
   playback closes some of that gap.
6. **Or you can just talk to it.** A separate "Talk to Verix" panel runs a real-time,
   two-way voice conversation over [LiveKit](https://livekit.io/) — you speak, a Python
   agent worker answers out loud, grounded in the same openFDA lookup, live mid-call.

## Live voice (LiveKit)

> **This needs two things running at once, in two terminals.** The Next.js app alone is
> not enough — if you click "Start talking to Verix" and get a console error like
> `preconnect buffer timed out` or `error sending preconnect buffer`, it means the
> browser connected to LiveKit fine but **no agent worker was running** to join the
> call, so your mic audio had nowhere to go. Start the worker (step below) first.

The text demo above and the live voice panel are two frontends for two different agent
implementations of the same grounding idea — not one wrapping the other:

- **Text demo**: Next.js API route → Strands Agents (TypeScript) + Gemini → openFDA.
- **Live voice**: browser mic → LiveKit Cloud (WebRTC) → a Python worker running
  [LiveKit Agents](https://docs.livekit.io/agents/) (`agent/src/agent.py`) → LiveKit
  Inference (STT/LLM/TTS) → the same openFDA Drug Label API, via a Python port of the
  client (`agent/src/openfda.py`) exposed as a native tool (`lookup_drug_label`).

The voice agent publishes structured citation data back to the browser over a LiveKit
text stream (topic `verix-citations`) as each tool call resolves, so the live panel can
render the same citation cards the text demo shows, in sync with the spoken answer.

```bash
cd agent
uv sync                 # installs the Python worker's deps
cp .env.example .env.local   # LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET
lk agent dev --deployment production --yes
```

In another terminal, run the Next.js app as usual (`npm run dev`) with the same three
`LIVEKIT_*` vars plus `NEXT_PUBLIC_LK_TOKEN_ENDPOINT=/api/livekit-token` in its own
`.env.local` — the Next.js route in `src/app/api/livekit-token/route.ts` mints the
access token (with explicit agent dispatch for `agent_name="verix"`) that the browser
uses to join the room.

Requires a free [LiveKit Cloud](https://cloud.livekit.io/) project (no card needed on
the Build plan). See `agent/README.md` for the full Python-worker setup (uv, the `lk`
CLI) and `agent/scenarios.yaml` for the agent's simulation test suite
(`lk agent simulate text --scenarios scenarios.yaml`).

## Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js 15 (App Router), React, TypeScript, Tailwind v4, shadcn/ui, Framer Motion | matches the JD directly |
| Async/state | TanStack Query + Zustand | "state management patterns" + "complex async data flows" from the JD |
| APIs | REST (`/api/ask`) and GraphQL (`/api/graphql`, graphql-yoga) | JD says "REST/GraphQL APIs" |
| Agent | [Strands Agents SDK](https://strandsagents.com/) + Google Gemini | the JD's "AI/LLM-powered UX patterns" / "LLM/AI integrations" |
| Grounding data | [openFDA Drug Label API](https://open.fda.gov/apis/drug/label/) | free, no key, real government data |
| Voice (playback) | Gemini native TTS (`gemini-2.5-flash-preview-tts`) | nods to enterprise pharma AI copilots' voice-first products |
| Voice (live, two-way) | [LiveKit Agents](https://docs.livekit.io/agents/) (Python) + LiveKit Cloud + LiveKit Inference | a real voice conversation, not just played-back text |
| Quality | Jest + React Testing Library, Cypress, GitHub Actions CI, LiveKit simulations | JD names these explicitly |
| Offline utility | `scripts/fetch_drug_index.py` (stdlib only) | JD's "basic backend knowledge, preferably in Python" |

## Running it

```bash
npm install
cp .env.example .env.local   # add your GEMINI_API_KEY — aistudio.google.com/apikey
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Var | Required | Default |
|---|---|---|
| `GEMINI_API_KEY` | yes | — |
| `GEMINI_MODEL_ID` | no | `gemini-3.1-flash-lite` (see note below) |
| `GEMINI_TTS_MODEL_ID` | no | `gemini-2.5-flash-preview-tts` |
| `LIVEKIT_URL` / `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` | only for the live voice panel | — |
| `NEXT_PUBLIC_LK_TOKEN_ENDPOINT` | only for the live voice panel | `/api/livekit-token` |

The last four are for the live voice panel only — the text demo and TTS playback work
without them. See [Live voice (LiveKit)](#live-voice-livekit) above.

**On model choice:** at the time this was built, Google's newest `gemini-3.x-flash` tier
was under broad "high demand" capacity throttling across the board, and `gemini-2.5-flash`
was rejected outright for this API key's account tier ("no longer available to new users").
`gemini-3.1-flash-lite` was the one confirmed working reliably; swap `GEMINI_MODEL_ID` to
whatever's current/available for your own key — the agent code doesn't care which Gemini
model it's pointed at.

### Quality checks

```bash
npm run lint
npm run typecheck
npm test              # Jest + React Testing Library

npm run build && npm start   # in one terminal
npm run cypress:run          # in another -- Cypress, headless (cypress:open for interactive)
```

Cypress needs the **production build** (`build && start`), not `npm run dev`: Turbopack's
dev-mode Fast Refresh client interferes with React's click handlers on a second same-URL
`cy.visit()` within one spec run (confirmed by reproducing it in isolation — the click
lands but no state update happens — and confirming it disappears against `next start`).
Real users never hit this; it's a dev-server-only artifact.

CI (`.github/workflows/ci.yml`) runs lint, typecheck, and the Jest suite on every push/PR.
Cypress isn't wired into CI (it'd need the build+start+run dance above, and isn't worth the
CI time for a portfolio project), but the smoke spec runs locally without needing a live API
key — it only asserts on the loading state, not a model response.

### Python utility

```bash
python scripts/fetch_drug_index.py --limit 50
```

Pulls the most-labeled brand names from openFDA's count-aggregation endpoint into
`data/drug-index.json`. Not used at request time — the agent always queries openFDA live —
this is an offline seed for a future autocomplete/example-question list, and the one
deliberately-Python piece of the project.

## Project structure

```
src/
  app/
    api/ask/route.ts          REST endpoint: runs the Strands agent, returns structured answer
    api/graphql/route.ts      GraphQL endpoint: raw openFDA label lookup (graphql-yoga)
    api/speak/route.ts        TTS endpoint: Gemini native audio generation -> WAV
    api/livekit-token/route.ts  mints a LiveKit access token + agent dispatch for the live voice panel
    page.tsx                  landing page composition
  components/landing/         hero, nav, architecture, agent demo, live voice panel, raw-label explorer, etc.
  lib/
    agent.ts                  Strands Agent + tool + Zod structured-output schema
    openfda.ts                 openFDA client + label-section parsing
    tts.ts                     Gemini TTS (direct REST call -- see comment in file for why)
    store.ts                   Zustand store (audit trail / chat history)
    graphql/schema.ts           GraphQL schema + resolver wrapping openfda.ts
scripts/fetch_drug_index.py   standalone Python utility (see above)
agent/                        LiveKit Agents (Python) worker for the live voice panel -- own README.md
```

## Current status / leftover work

**Design pass (2026-12-01):** a design brief for this project (`stitch-design-brief.md`,
repo root) was run through Google Stitch to get a Figma mock to react to — reviewed frame by
frame against the brief's avoid-list (no gradient text, no eyebrow labels, no uniform
icon-card rows, no decorative glow) and judged a close match. Figma file:
`https://www.figma.com/design/B1Hd3zLTVPGfYY0sneg5lh/Untitled` (frames: main page `1:2`,
clinical-escalation/tool-error detail `1:552`, live-voice detail `1:370`).

Implemented from that review:
- `src/lib/openfda.ts` — a genuine openFDA service failure (timeout/5xx across every lookup
  attempt) now throws distinguishably, instead of silently returning `found: false` the same
  as a drug that really has no label.
- `src/components/landing/agent-demo.tsx` — the text-demo error state has a clear explanation
  ("Verix refuses to answer from memory") and a **Retry** button that resubmits the same
  question.
- `src/components/landing/live-voice-panel.tsx` — added a live call-duration counter, a
  "N sections retrieved" count on the citations header, and a per-turn "Escalate to
  clinician" badge on transcript lines, computed from whether that turn's citation touched a
  `boxed_warning` / `contraindications` / `pregnancy` label section.

**Still open:**
1. The live-voice escalation-badge/citation-count path above type-checks and lints clean but
   was never exercised against a real conversation — the Python agent worker wasn't running
   locally while building it (and this shell doesn't have `uv` on PATH to start it). Run
   `cd agent && uv sync && lk agent dev --deployment production --yes` yourself, then ask a
   boxed-warning question (e.g. warfarin) over voice and confirm the badge actually appears
   on the right transcript line.
2. No detailed visual-parity pass against the Figma frames beyond the functional pieces
   above — e.g. the Figma citation cards tag each excerpt with an uppercase section label
   (`BOXED WARNING`, `INTERACTIONS`) and the audit trail look is slightly different. Current
   implementation is already avoid-list-compliant; it just hasn't been diffed line-by-line
   against the mock for smaller styling deltas.
3. Separately noticed, not fixed: asking the text demo "What are the boxed warnings for
   warfarin?" currently gets back `safetyFlag: "none"` ("Routine lookup") from the model,
   even though the citation clearly surfaces the `boxed_warning` section. Decide whether
   `SYSTEM_PROMPT` in `src/lib/agent.ts` should be tightened so a boxed-warning citation
   reliably bumps the flag to at least `"caution"`, or whether that's intentionally left to
   model judgment.

## Not a medical product

Label data is from openFDA. This is a portfolio demo, not reviewed by the FDA, and not for
clinical use — the footer says so too.
