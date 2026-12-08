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

## Screenshots

| Landing | Ask Verix | Talk to Verix |
|---|---|---|
| ![Landing hero with the central orb and Talk/Ask panels](public/screenshots/hero.jpg) | ![A grounded answer with citation and Evidence Inspector on /ask](public/screenshots/ask-workspace.jpg) | ![The live voice workspace before a call starts](public/screenshots/talk-workspace.jpg) |

The middle shot shows the full grounding loop: a question, the citation pulled verbatim
from the FDA label (right panel), the clinician-escalation flag, and the model's answer
with an inline citation marker.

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

> `--deployment production` matters: without it, `lk agent dev` registers the worker under
> an isolated random `dev-` deployment ID so dev traffic doesn't hit production — but that
> also means it never receives the app's named agent dispatch (`agentName: "verix"`, which
> targets production). The room connects fine either way; the agent just never joins it,
> which is exactly the `preconnect buffer timed out` / `error sending preconnect buffer`
> symptom described above.

In another terminal, run the Next.js app as usual (`npm run dev`) with the same three
`LIVEKIT_*` vars plus `NEXT_PUBLIC_LK_TOKEN_ENDPOINT=/api/livekit-token` in its own
`.env.local` — the Next.js route in `src/app/api/livekit-token/route.ts` mints the
access token (with explicit agent dispatch for `agent_name="verix"`) that the browser
uses to join the room.

Or run both from the repo root in one command once both `.env.local` files exist:

```bash
npm run dev:all   # runs `next dev` and `cd agent && lk agent dev --deployment production --yes` together
```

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

Open http://localhost:3000. This covers the landing page, `/ask`, and `/label-explorer` —
all backed by real openFDA calls. `/talk` (live voice) additionally needs the Python agent
worker running; see [Live voice (LiveKit)](#live-voice-livekit) below, or just run
`npm run dev:all` to start both the app and the agent worker together.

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

## Architecture

[![Architecture diagram of meesujit/verix](https://gitdiagram.com/meesujit/verix/diagram.png)](https://gitdiagram.com/meesujit/verix?utm_source=readme&utm_medium=picture)

Auto-generated by [GitDiagram](https://gitdiagram.com/) from the repo itself — click through for
the interactive version.

## Project structure

```
src/
  app/
    api/ask/route.ts          REST endpoint: runs the Strands agent, returns structured answer
    api/graphql/route.ts      GraphQL endpoint: raw openFDA label lookup (graphql-yoga)
    api/speak/route.ts        TTS endpoint: Gemini native audio generation -> WAV
    api/livekit-token/route.ts  mints a LiveKit access token + agent dispatch for the live voice panel
    page.tsx                  landing page composition (hero, quick-ask, core capabilities)
    ask/page.tsx               Text Agent Workspace (full agent-demo view)
    talk/page.tsx              Live Voice Workspace
    label-explorer/page.tsx    FDA Label Explorer + safety-state reference
  components/landing/
    hero.tsx                   headline, central orb, Talk/Ask panels + tethers
    wave-mesh.tsx               procedurally-animated woven sine-wave mesh (orb texture + page
                                 background) -- built as code, not a static asset, so each strand's
                                 own phase advances independently over time (rAF, no React re-render)
    nav.tsx                     scroll-aware nav: plain bar at the top, floating capsule once scrolled
    quick-ask.tsx / core-capabilities.tsx   landing-page sections
    agent-demo.tsx              text-agent conversation + evidence inspector
    live-voice-panel.tsx        LiveKit voice session UI
    label-explorer-workspace.tsx  FDA label browser + safety/guardrail states
    raw-label-explorer.tsx      raw GraphQL label viewer
    voice-orb.tsx               per-answer audio-reactive playback orb
    theme-toggle.tsx, footer.tsx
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

**Redesign pass (2026-12-05):** the landing experience was rebuilt from a new Figma file plus
a Google Stitch prototype covering a 5-screen flow (Landing, Text Agent Workspace, Live Voice
Workspace, Label Explorer & Safety States, Mobile). The old single-scroll page (hero →
architecture → live demo → stack) is now a real multi-route app:

- `/` — hero with a central animated orb and two mode panels ("Talk to Verix" / "Ask a
  question"), connected by dashed tethers, plus a quick-ask composer and a core-capabilities
  section. The old architecture/stack sections were removed, not just hidden.
- `/ask`, `/talk`, `/label-explorer` — the text agent, live voice, and label browser each got
  promoted to their own dedicated page/workspace instead of living in one long scroll.
- The hero orb's texture and the page's ambient background are both driven by
  `wave-mesh.tsx`, a from-scratch animated SVG component (not a static asset or stock
  animation): each strand is a sum of two independently-phased sine waves, advanced over real
  time via `requestAnimationFrame` writing straight to the `d` attribute, so it reads as
  water-like ripples rather than one rigid pattern sliding sideways. Respects
  `prefers-reduced-motion`.
- The nav is scroll-aware: a plain full-width bar at the top of the page, animating into a
  floating rounded "capsule" once you scroll (backdrop blur stays mounted across both states
  so the transition doesn't stutter).
- `npm run dev:all` (root `package.json`, via `concurrently`) starts the Next.js app and the
  Python LiveKit agent worker together, for anyone who doesn't want to juggle two terminals.

**Still open:**
1. A full live voice conversation through `/talk` hasn't been manually exercised end-to-end in
   this pass — the agent worker has been confirmed to start cleanly (`npm run dev:all` /
   `lk agent dev`), but actually talking to it and confirming citations + the escalation badge
   appear correctly on a real call is still worth doing before calling the voice path done.
2. Separately noticed, not fixed: asking the text demo "What are the boxed warnings for
   warfarin?" currently gets back `safetyFlag: "none"` ("Routine lookup") from the model,
   even though the citation clearly surfaces the `boxed_warning` section. Decide whether
   `SYSTEM_PROMPT` in `src/lib/agent.ts` should be tightened so a boxed-warning citation
   reliably bumps the flag to at least `"caution"`, or whether that's intentionally left to
   model judgment.
3. No dedicated mobile-viewport pass yet against the Stitch mobile screen, beyond what
   Tailwind's responsive utilities give for free.

## Not a medical product

Label data is from openFDA. This is a portfolio demo, not reviewed by the FDA, and not for
clinical use — the footer says so too.
