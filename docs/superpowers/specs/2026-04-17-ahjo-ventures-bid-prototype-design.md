# Ahjo Ventures Oy — Bid Prototype Design

**Date:** 2026-04-17
**Purpose:** Build a working prototype to win an Upwork fixed-price ($1,000) bid for a VC website + AI deal-flow system.

## Goal

Deliver a small but complete working prototype — not the full production system — that demonstrates to Ahjo Ventures we can execute every part of their brief: premium VC-style frontend, a working founder submission flow, and genuine AI-powered deal analysis. The prototype is the differentiator in the bid: other applicants will send text proposals, we will send a live URL they can interact with.

## Out of scope for the prototype

- Full CMS / easy content editing
- Real Notion CRM integration (stubbed to local JSON)
- Email sending (simulated with a success toast)
- Authentication, admin dashboard, pipeline views
- Multi-language support
- Accessibility audit beyond basics
- Full About / Team / legal pages

These are mentioned as deliverables for the *paid engagement* after winning the bid; the prototype stops at what's needed to convince the client.

## Success criteria

1. A live public URL the user can paste into their Upwork bid.
2. The client can submit a test pitch and get a genuine Claude-generated analysis in under 10 seconds.
3. The frontend visibly matches premium VC aesthetics (dark theme, modern gradient-forward direction inspired by Linear/Vercel).
4. The whole prototype fits the client's "lightweight, no heavy frameworks" requirement.
5. Total build time under ~7 focused hours, total run cost under $2 for the full bid evaluation window.

## Strategy

- **Winning angle:** Both the visual polish *and* the hard technical piece (AI). Breadth over depth — show we can deliver every part of the system at demo fidelity.
- **Visual direction:** Linear / Vercel modern — dark backgrounds, radial gradient accents, soft blue-purple glow (~#8b9bff), rounded edges, tech-startup confidence. Not editorial, not crypto-brutalist.
- **AI behavior:** Real Claude API calls. The client can test it. This is what separates us from "just another web designer."

## Architecture

```
┌─────────────────────────────────────────────────┐
│  Static site (Vercel)                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│  │ index    │  │ founders │  │ portfolio/   │   │
│  │ .html    │  │ .html    │  │ relevant-    │   │
│  │          │  │          │  │ digital.html │   │
│  └──────────┘  └──────────┘  └──────────────┘   │
│        shared: styles.css, main.js              │
└─────────────────────┬───────────────────────────┘
                      │ POST /api/analyze
                      ▼
        ┌─────────────────────────────┐
        │  Vercel Edge Function       │
        │  - per-IP rate limit        │
        │  - Anthropic SDK call       │
        │  - Claude Haiku             │
        │  - prompt caching on system │
        │  - JSON schema response     │
        └──────────────┬──────────────┘
                       │
                       ▼
        ┌─────────────────────────────┐
        │  Anthropic API (Claude Haiku)│
        └─────────────────────────────┘
```

### Components

**1. Frontend (3 pages)**

All pages share one `styles.css` and one `main.js`. No build step, no framework, no bundler.

- `index.html` — Homepage. Sections: nav, hero (gradient headline + subtext + two CTAs), thesis block (3 investment principles), portfolio grid, footer. Scroll-based fade-in animations via IntersectionObserver. Portfolio grid shows 6 cards: 1 real ("Relevant Digital" → links to the case study page) and 5 placeholder cards styled as "Portfolio Company" with a subtle "More coming soon" treatment so the grid feels full without promising content we don't have.
- `founders.html` — Two-state page: (state A) submission form; (state B) AI analysis result. Transitions smoothly when the form submits. Fields: company name, website, stage (dropdown), sector (dropdown), "what are you building" (textarea), "traction to date" (textarea), founder email. Client-side validation before submit.
- `portfolio/relevant-digital.html` — Single case study as proof-of-concept for expandable portfolio. Hero, metrics grid, narrative text, back-link.

**2. API function — `/api/analyze`**

Single Vercel Edge Function. Inputs: validated JSON of the form submission. Outputs: JSON analysis.

```
POST /api/analyze
{ companyName, website, stage, sector, description, traction, founderEmail }
 →
{ score: 0-100, sector: string, businessModel: string, marketSize: string,
  strengths: [string], risks: [string], founderAnalysis: string, memo: string }
```

- **Rate limit:** in-memory per-IP sliding window (e.g., 3 requests / minute). Per-instance on Vercel Edge, so the limit is soft (different edge nodes have separate counters) — acceptable for a demo; not production-grade.
- **Prompt caching:** system prompt + few-shot examples marked with `cache_control`. Most tokens (the long prompt) hit cache on repeat calls.
- **Structured output:** use Anthropic tool-use with a single `record_analysis` tool whose input_schema matches the response shape. Claude is forced to call it; we read `tool_use.input` and return it as the JSON response. Avoids parse-and-retry fragility.
- **Model:** `claude-haiku-4-5-20251001`. Cheap, fast, enough quality for realistic-looking analysis.
- **Few-shot examples:** 2–3 pre-authored investment memos in the system prompt covering different sectors (e.g., B2B SaaS, ClimateTech, ConsumerFintech) so the model learns the voice and structure.
- **Validation:** reject if any required field empty or if `description` < 20 chars.
- **Errors:** if Anthropic call fails, the edge function returns a `{fallback: true, ...}` response containing a hardcoded example analysis (generic but realistic). Frontend renders it the same way with a small "example output" notice. This guarantees the demo never breaks during client review.

**3. Submission persistence (minimal)**

For the prototype, submissions are logged to the edge function's stdout (visible in Vercel logs). No database. Adding Notion integration is explicitly a next-phase deliverable after winning the bid — mentioning this in the bid itself shows we've thought about it.

## Data flow (founder submission)

1. Founder fills form on `founders.html`, clicks Submit.
2. Client-side JS validates fields, disables the submit button, swaps the form for a "Analyzing your pitch..." loading state with animated pulse.
3. `fetch('/api/analyze', POST)` with the form JSON.
4. Edge function rate-checks by IP, then calls Claude Haiku with a structured prompt asking for JSON matching the schema above.
5. Response returned to browser.
6. Frontend animates the result in: score counts up 0→N over ~800ms, tags fade in staggered, strengths/risks slide in, memo types out character-by-character (typewriter effect) over ~3s.
7. Success toast: "Thanks — we'll be in touch within 5 business days." (Simulated email confirmation.)

## Visual system

- **Colors:** background `#0a0a0a` / `#111`, radial gradient `#1a1a2e → #0a0a0a` at top of hero sections, primary accent `#8b9bff` (soft blue-purple), text white at 100/70/50/30% opacity tiers.
- **Typography:** Inter for UI (via Google Fonts), Georgia/Instrument Serif for memo italic blocks and editorial accents, SF Mono for labels (`◆ PORTFOLIO` style).
- **Type scale:** 44px hero, 32px page titles, 18px card titles, 13–14px body, 10–11px labels with 2–3px letter-spacing.
- **Motion:** 300ms ease-out defaults, scroll fade-ins with 50ms stagger, hover lifts (`translateY(-2px)` + subtle shadow), typewriter reveal on memo.
- **Corners & borders:** 8–12px radius on cards/forms, 24px radius on CTAs, 1px borders at `rgba(255,255,255,0.06)`.
- **Responsive:** single breakpoint at 768px; mobile collapses grids to single column and reduces hero font-size.

## Testing

Prototype-level testing only:

- Manual: submit 5 different test pitches and verify AI returns a sensible, differentiated analysis each time.
- Manual: view all pages on iPhone-size viewport and verify layout doesn't break.
- Manual: rate-limit check — 4 rapid submissions from one IP should 429 the 4th.
- Manual: Lighthouse run — target 90+ on Performance and Accessibility.

No automated tests for prototype; explicitly out of scope for a bid demo.

## Deployment

1. GitHub repo (public) — user-owned.
2. Vercel project connected to the repo — automatic deploys on push.
3. `ANTHROPIC_API_KEY` stored as Vercel env var (never in repo).
4. Custom subdomain optional (e.g., `ahjo-demo.vercel.app` works fine).
5. Deliverable list to paste in bid: live URL, repo URL, optional 60-90s Loom walkthrough.

## Risks & mitigations

| Risk | Mitigation |
|---|---|
| API key abuse during bid review | Rate limit per IP + Claude Haiku (cheap) + monthly spend cap set in Anthropic console |
| Anthropic API outage during review | Graceful error fallback; memo page still shows static example if API fails |
| Client opens on a phone and layout breaks | Explicit mobile breakpoint + manual iPhone-size test before shipping |
| Client "just a web designer" skepticism | Repo is public, API is real, Loom walkthrough shows the code structure |
| AI generates a genuinely bad memo | Few-shot the prompt with 2-3 high-quality example memos in the system prompt (cached) |

## Deliverables checklist

- [ ] `index.html` with hero, thesis, portfolio grid, footer
- [ ] `founders.html` with form + AI result flow
- [ ] `portfolio/relevant-digital.html` case study
- [ ] Shared `styles.css` and `main.js`
- [ ] `/api/analyze` Vercel edge function
- [ ] System prompt with tool-use schema + `cache_control`
- [ ] Author 2–3 high-quality few-shot memo examples (different sectors)
- [ ] Per-IP rate limiting (in-memory, per-instance)
- [ ] Static fallback analysis JSON for API-outage path
- [ ] Public GitHub repo
- [ ] Deployed Vercel URL with `ANTHROPIC_API_KEY` env var + monthly spend cap
- [ ] README covering: 30-second pitch, architecture diagram, per-submission cost note, local dev instructions
- [ ] (Optional) Loom walkthrough video (60–90s)
