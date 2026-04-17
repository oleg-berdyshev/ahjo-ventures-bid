# Ahjo Ventures — Bid Prototype

A working demo of the VC website + AI deal-flow system described in Ahjo Ventures' RFP.

**Live demo:** https://ahjo-ventures-bid.vercel.app _(will be updated to the real URL post-deploy)_
**What to try:** Go to `/founders`, paste your own Anthropic API key (stored only in your browser tab — never on our servers), fill out the pitch form, and see a real Claude-generated analysis in ~5 seconds. Don't have a key? Get one at [console.anthropic.com](https://console.anthropic.com) — free credits cover hundreds of demo runs.

## Bring-your-own-key

This demo uses a **BYOK** model. The visitor pastes their own Anthropic API key into the page; it lives only in the browser's `sessionStorage`, travels as a header on a single request to our Vercel Edge Function, and is immediately forwarded to Anthropic. The server never stores it, never logs it, and retains nothing after the response. Closing the tab clears the key. This architecture proves the AI integration is real without any shared billing exposure.

## What's in this prototype

1. **Homepage** (`/`) — Hero, investment thesis, portfolio grid, CTA.
2. **Case study** (`/portfolio/relevant-digital`) — Template for expandable portfolio entries.
3. **For Founders** (`/founders`) — Submission form → live AI analysis (score, tags, strengths, risks, investment memo).

## Architecture

```
Static HTML/CSS/vanilla JS  ──►  /api/analyze (Vercel Edge)
                                       │
                                       ▼
                               Anthropic Claude Haiku
                               (forced tool-use, prompt cached)
```

- No framework, no build step, no bundler. Matches the "lightweight frontend" requirement.
- One Vercel Edge Function handles AI analysis with per-IP rate limiting and a static fallback if the Anthropic API is unreachable.
- Prompt caching on the system prompt (including 3 few-shot memos) reduces per-call cost to **~$0.001**.

## Cost

At Claude Haiku 4.5 prices with prompt caching:
- ~$0.001 per submission
- $1 = ~1,000 demo submissions

## Local development

```bash
npm install
npx vercel dev
# Open http://localhost:3000/founders
# Paste your Anthropic key into the "Live AI — bring your own key" panel
```

You can optionally set `ANTHROPIC_API_KEY` in `.env.local` as a fallback (used when a request arrives without the `x-anthropic-key` header — useful for server-to-server testing). The deployed demo does NOT set this env var, so the BYOK flow is always active in production.

## What would change for production

This is a prototype for a $1,000 fixed-price bid. The production build described in the proposal adds:

- Notion CRM integration (pipeline views, passed/reviewing/invested states)
- Real email confirmation via Resend/Postmark
- Full About / Team / legal pages
- CMS for portfolio expansion
- Accessibility audit (WCAG 2.1 AA)
- Automated test coverage
- Deal scoring confidence calibration against historical outcomes
