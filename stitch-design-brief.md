# Verix — design brief for Stitch

Paste this whole file into Google Stitch as the project brief. It describes a real, working
product (not a concept) — the copy below is the actual content, not placeholder text.

## What this is

Verix is a portfolio piece built for a Frontend Developer application to a pharma/life-sciences
AI agent company. It's a small, working demo of a grounded drug-information
agent: every answer is backed by a real tool call to the FDA's public Drug Label API, never
answered from the model's memory. It has two ways to use it — type a question, or talk to it live
over real-time voice (LiveKit) — both calling the same grounding logic underneath.

The design goal: look like a credible, restrained product demo from a company that takes pharma AI
seriously — not a generic AI-SaaS landing page. The audience is a hiring team evaluating frontend
craft, so the design should read as intentional and specific to this product, not templated.

## Visual direction

- **Dark theme**, near-black navy background, not pure black.
- **Primary accent: cyan/teal.** Secondary accent: indigo/violet. Used sparingly — as a signal
  (links, active states, one emphasized phrase, icons), not as a wash across the page.
- Typeface: a clean geometric/humanist sans (currently Geist). No serif, no display/script face.
- Quiet technical confidence over flashy SaaS energy. Think: a lab's internal tool made
  presentable, not a marketing funnel.

### Current palette (source of truth — exact tokens, convert as needed)

| Token | Value (oklch) | Feel |
|---|---|---|
| background | `oklch(0.14 0.014 240)` | near-black navy |
| card surface | `oklch(0.19 0.02 235)` | slightly raised dark slate |
| foreground (text) | `oklch(0.96 0.01 220)` | near-white, cool tint |
| muted foreground | `oklch(0.66 0.03 220)` | secondary text |
| primary (cyan) | `oklch(0.8 0.15 195)` | bright teal/cyan |
| accent (violet) | `oklch(0.6 0.16 280)` | indigo-violet |
| border | `oklch(1 0 0 / 10%)` | hairline, 10% white |
| destructive | `oklch(0.65 0.21 25)` | warm red, used sparingly for safety escalation |

## Explicit constraints — avoid these

A prior pass on this project deliberately removed these patterns because they read as generic/
templated. Do not reintroduce them:

- **No gradient-filled text.** Emphasis comes from color, weight, or size on a word or phrase —
  never a multi-stop gradient clipped to text.
- **No "eyebrow" labels above headings** (a small pill or uppercase tag sitting above a headline
  just to look structured). If something needs saying, say it in the heading or body copy.
- **No row of identical icon-in-a-box cards** as the default way to present "three features" or
  "three steps." If steps are sequential, show the sequence through position/connection (e.g. a
  thin line linking icons left to right), not through a repeated card template with a number label.
- **No decorative glow/halo on card borders** (a soft colored gradient outline with no real depth
  behind it). If a card needs emphasis, use a real shadow with offset and blur, or a solid border
  change on hover — not a colored halo.
- **No numbered "01 / 02 / 03" kicker labels** unless the number itself is information the reader
  needs (e.g. real step order in a flow they're executing). Don't add numbering just for visual
  rhythm.
- Don't use monospace type as a "techy" costume — only for things that are actually code, data, or
  measurements (e.g. API payloads, citation text).

## Pages / sections to design

Design one scrolling marketing/demo page (desktop, 1440px, plus a mobile variant). Sections in
order:

### 1. Nav (sticky)
Logo mark + "Verix" wordmark (small pulse/waveform icon). Links: Architecture, Live demo, Stack.
Right-aligned pill button: "Try it" (scrolls to the demo).

### 2. Hero
- Headline (two lines): "Drug answers your agent can **show its work** on." — emphasize "show its
  work" in the primary cyan, rest in plain foreground color, bold weight, large size (not gradient).
- Subhead: "A small, honest take on what enterprise pharma AI copilots are actually solving: pharma
  AI that cites the real label, not its training data — and knows when to hand off to a human. Built with Strands
  Agents and a live LiveKit voice agent, grounded on the openFDA label API."
- Three small trust signals in a row, each icon + short label: "Grounded in real FDA labels" /
  "Flags when to escalate to a clinician" / "Multi-tool agent, not a prompt."
- A subtle background treatment: soft radial color glow (cyan/violet, low opacity) plus a faint
  grid pattern, faded toward the edges. Quiet, not loud.
- "Scroll to try it" hint with a small down-arrow at the bottom of the hero.

### 3. Architecture ("Three layers, same shape as the real thing")
Intro: "Pharma AI copilots pitch themselves on Voice → Context → Control. Verix
implements both a text agent and a live, real-time voice agent over LiveKit — different runtimes,
but the same grounding → reasoning → guardrails shape underneath either one."

Three steps shown as a connected horizontal flow (icon circles linked by a thin horizontal line,
not boxed cards), each with a heading and 2-3 line description:
1. **Tool-forced retrieval** (database icon) — "The agent cannot answer a drug question from
   memory. A tool call to the openFDA label API runs first, every time, and the model only sees
   what that call actually returned."
2. **Structured output, not free text** (brain icon) — "The model returns a validated object —
   answer, safety flag, and citations tied to specific label sections — so the UI never has to
   parse an essay apart."
3. **Escalation over improvisation** (shield icon) — "Personal dosing, emergency symptoms, and
   pregnancy-specific risk get flagged to see a clinician instead of an invented answer. The audit
   trail keeps every question, source, and verdict."

### 4. Live text demo
Two-column layout (roughly 2:1 width). **Important:** size each column to its own content — do
not force both columns to match height.

Left (wider) column, a card:
- Intro line with icon: "Ask about any FDA-approved drug. Every answer is grounded in the real
  label — nothing is invented."
- Row of example-question pill buttons: "What are the boxed warnings for warfarin?" / "Can I take
  ibuprofen with lisinopril?" / "What's the usual adult dose of metformin?" / "Is atorvastatin safe
  during pregnancy?"
- A text input + "Ask" button.
- Below, the answer state: the question in quotes, a small "Escalate to clinician" badge (shown
  only when relevant, warm red/amber), a small circular audio-reactive "orb" play button next to
  the spoken-style answer paragraph (constrained to a comfortable reading measure, not full width),
  then a "Cited from FDA label" block showing 2-3 citation cards (drug name badge + label section
  name + an italicized quoted excerpt), and a collapsible "View raw FDA label (via GraphQL)" row.

Right (narrow) column, a card: "Audit trail" — a scrollable log of past questions with timestamps,
each one clickable to revisit that answer. Empty state copy: "Every question you ask gets logged
here with its sources."

### 5. Live voice demo
Intro line with a "live" radio-wave icon: "Or talk to it — a live WebRTC voice session over
LiveKit, grounded the same way."

A single card: a circular audio-reactive orb/avatar for the agent (idle breathing animation when
disconnected, animated ring when connecting/thinking, waveform-reactive when speaking), a status
label ("Ready — say something" / "Listening…" / "Thinking…" / "Speaking…"), a "Start talking to
Verix" button, and once connected: a live transcript panel (alternating "You:" / "Verix:" lines)
and a live citations panel that mirrors the text demo's citation cards, appearing as the
conversation references drugs.

### 6. Stack
A grid of grouped technology badges under category headings: Frontend, State & data flow, APIs,
Agent layer, Voice (playback), Voice (live, two-way), Data source, Quality. Each category is a
label plus a wrapped row of small pill badges (e.g. "Next.js 15 (App Router)", "LiveKit Agents
(Python)", "GitHub Actions CI").

### 7. Footer
Centered, small, muted text: "Verix is a portfolio project, not a medical product. Label data from
openFDA. Not reviewed by the FDA, not for clinical use." with "openFDA" as a link.

## States to include in the design

- Text demo: idle (example questions visible), loading ("Looking up the FDA label and reasoning
  over it…" with a spinner), answered (full answer + citations), error (a red-bordered message).
- Voice demo: disconnected (idle orb + button), connecting (spinning ring), listening, thinking,
  speaking (reactive waveform), and a failed/retry state.
- Hover and focus states on all buttons, pills, and clickable audit-trail rows.

## What to deliver back

A Figma-ready design (desktop ~1440px and mobile ~390px) for the full scrolling page described
above, following the palette, constraints, and avoid-list exactly. Keep it genuinely restrained —
fewer, better-considered visual moves rather than more decoration.
