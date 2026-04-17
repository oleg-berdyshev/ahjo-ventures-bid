# Ahjo Ventures Bid Prototype — Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a live, deployed, working prototype of Ahjo Ventures' VC website with real AI-powered deal analysis — a bid-winning demo, not a production system.

**Architecture:** Static HTML/CSS/vanilla-JS frontend (3 pages) hosted on Vercel. One Vercel Edge Function (`/api/analyze`) that calls Anthropic Claude Haiku with forced tool-use to return structured JSON. Rate limit per IP; fallback static analysis if API fails.

**Tech Stack:** HTML, CSS, vanilla JS (no framework, no bundler), Vercel (hosting + edge functions), `@anthropic-ai/sdk`, Claude Haiku 4.5 with prompt caching.

**Spec:** [../specs/2026-04-17-ahjo-ventures-bid-prototype-design.md](../specs/2026-04-17-ahjo-ventures-bid-prototype-design.md)

**Testing philosophy:** Prototype scope — no automated tests (per spec). Each task ends with a manual verification step (browser check, curl check, or Lighthouse run) before committing.

---

## File Structure

```
ahjo-ventures-bid/
├── index.html                      # Homepage
├── founders.html                   # Submission form + AI result
├── portfolio/
│   └── relevant-digital.html       # Case study
├── styles.css                      # Shared styles, all design tokens
├── main.js                         # Shared JS (scroll reveal, form submit, result animations)
├── api/
│   └── analyze.js                  # Vercel Edge Function
├── lib/
│   ├── prompt.js                   # System prompt + few-shot examples
│   ├── tool-schema.js              # Anthropic tool-use schema
│   ├── rate-limit.js               # Per-IP sliding window
│   └── fallback-analysis.js        # Static example analysis for API outage
├── package.json                    # Declares @anthropic-ai/sdk
├── vercel.json                     # Vercel config (edge runtime)
├── .gitignore                      # node_modules, .env, .vercel
├── .env.example                    # Documents ANTHROPIC_API_KEY
└── README.md                       # Pitch, architecture, cost, local dev
```

Every file has one responsibility. `styles.css` and `main.js` are shared across all three HTML pages. The `lib/` folder isolates prompt/schema/rate-limit logic from the edge function handler for readability.

---

## Chunk 1: Project foundation

### Task 1: Initialize project scaffold

**Files:**
- Create: `package.json`
- Create: `vercel.json`
- Create: `.gitignore`
- Create: `.env.example`
- Create: `README.md` (stub)

- [ ] **Step 1: Initialize git**

```bash
cd /Users/berdyshevo/Documents/Upwork/Ahjo_Venture_Oy
git init
```

- [ ] **Step 2: Create `package.json`**

```json
{
  "name": "ahjo-ventures-bid",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "dependencies": {
    "@anthropic-ai/sdk": "^0.30.0"
  },
  "engines": {
    "node": ">=20"
  }
}
```

- [ ] **Step 3: Create `vercel.json`**

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "functions": {
    "api/analyze.js": {
      "runtime": "edge"
    }
  },
  "cleanUrls": true,
  "trailingSlash": false
}
```

- [ ] **Step 4: Create `.gitignore`**

```
node_modules/
.env
.env.local
.vercel/
.DS_Store
```

- [ ] **Step 5: Create `.env.example`**

```
ANTHROPIC_API_KEY=sk-ant-...
```

- [ ] **Step 6: Create placeholder `README.md`**

```markdown
# Ahjo Ventures — Bid Prototype

Working demo for Upwork bid. Full README at end of build.
```

- [ ] **Step 7: Install dependencies**

Run: `npm install`
Expected: `node_modules/` created, no errors.

- [ ] **Step 8: Commit**

```bash
git add package.json vercel.json .gitignore .env.example README.md
git commit -m "chore: project scaffold"
```

---

### Task 2: Shared stylesheet

**Files:**
- Create: `styles.css`

- [ ] **Step 1: Write `styles.css`**

```css
:root {
  --bg: #0a0a0a;
  --bg-elev: #111;
  --accent: #8b9bff;
  --text: rgba(255, 255, 255, 1);
  --text-70: rgba(255, 255, 255, 0.7);
  --text-50: rgba(255, 255, 255, 0.5);
  --text-30: rgba(255, 255, 255, 0.3);
  --border: rgba(255, 255, 255, 0.06);
  --border-strong: rgba(255, 255, 255, 0.15);
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-serif: 'Instrument Serif', Georgia, serif;
  --font-mono: 'SF Mono', Menlo, monospace;
  --ease: cubic-bezier(0.22, 1, 0.36, 1);
}

* { box-sizing: border-box; margin: 0; padding: 0; }

html { scroll-behavior: smooth; }

body {
  background: var(--bg);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

a { color: inherit; text-decoration: none; }

/* Page background with radial glow */
.page-bg {
  background: radial-gradient(ellipse 80% 60% at 50% -10%, #1a1a2e 0%, var(--bg) 60%);
  min-height: 100vh;
}

/* Nav */
.nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 40px;
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  backdrop-filter: blur(12px);
  background: rgba(10, 10, 10, 0.7);
  z-index: 10;
}
.nav-logo { font-size: 12px; letter-spacing: 2px; color: var(--accent); }
.nav-links { display: flex; gap: 28px; font-size: 12px; color: var(--text-70); }
.nav-links a:hover { color: var(--text); }

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 11px 22px;
  border-radius: 24px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid transparent;
  transition: transform 200ms var(--ease), background 200ms var(--ease);
  text-decoration: none;
}
.btn:hover { transform: translateY(-1px); }
.btn-primary { background: var(--accent); color: #000; }
.btn-primary:hover { background: #a5b3ff; }
.btn-ghost { border-color: var(--border-strong); color: var(--text); background: transparent; }
.btn-ghost:hover { border-color: var(--accent); }

/* Typography */
.label { font-size: 10px; letter-spacing: 2px; color: var(--text-50); text-transform: uppercase; }
.label-accent { color: var(--accent); }
.gradient-text {
  background: linear-gradient(180deg, #fff 0%, var(--accent) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* Hero */
.hero { padding: 80px 40px 60px; text-align: center; }
.hero-eyebrow { margin-bottom: 24px; }
.hero-title { font-size: 56px; font-weight: 600; line-height: 1.05; margin-bottom: 20px; letter-spacing: -1px; }
.hero-sub { font-size: 15px; color: var(--text-70); max-width: 520px; margin: 0 auto 32px; }
.hero-cta { display: inline-flex; gap: 10px; }

/* Section wrapper */
.section { padding: 60px 40px; max-width: 1100px; margin: 0 auto; }
.section-label { margin-bottom: 18px; }

/* Portfolio grid */
.portfolio-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.portfolio-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 24px;
  min-height: 140px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: transform 250ms var(--ease), border-color 250ms var(--ease);
  cursor: pointer;
}
.portfolio-card:hover { transform: translateY(-3px); border-color: rgba(139, 155, 255, 0.3); }
.portfolio-card.is-placeholder { opacity: 0.45; cursor: default; }
.portfolio-card.is-placeholder:hover { transform: none; border-color: var(--border); }
.portfolio-name { font-size: 18px; font-weight: 600; }
.portfolio-meta { font-size: 11px; color: var(--text-50); margin-top: 4px; }

/* Thesis block */
.thesis-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; margin-top: 16px; }
.thesis-card { padding: 4px; }
.thesis-num { color: var(--accent); font-family: var(--font-mono); font-size: 11px; margin-bottom: 8px; }
.thesis-title { font-size: 17px; font-weight: 600; margin-bottom: 8px; }
.thesis-body { font-size: 13px; color: var(--text-70); line-height: 1.55; }

/* Forms */
.form { display: flex; flex-direction: column; gap: 12px; max-width: 540px; margin: 0 auto; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.field {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 13px 14px;
  color: var(--text);
  font-family: inherit;
  font-size: 13px;
  outline: none;
  transition: border-color 150ms var(--ease), background 150ms var(--ease);
}
.field:focus { border-color: var(--accent); background: rgba(255, 255, 255, 0.06); }
.field::placeholder { color: var(--text-30); }
textarea.field { resize: vertical; min-height: 72px; font-family: inherit; }
select.field { appearance: none; background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'><path fill='rgba(255,255,255,0.5)' d='M6 8L0 0h12z'/></svg>"); background-repeat: no-repeat; background-position: right 14px center; padding-right: 32px; }
.form-submit { width: 100%; margin-top: 4px; padding: 14px; }

/* Loading + result states */
.analyzing { text-align: center; padding: 60px 20px; }
.analyzing-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 20px var(--accent); margin-right: 10px; animation: pulse 1.2s infinite ease-in-out; }
@keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(0.85); } }

.result { max-width: 580px; margin: 0 auto; }
.result-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(139, 155, 255, 0.25);
  border-radius: 14px;
  padding: 28px;
  margin-bottom: 14px;
}
.result-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
.result-company { font-size: 20px; font-weight: 600; }
.result-meta { font-size: 11px; color: var(--text-50); margin-top: 4px; }
.result-score-wrap { text-align: right; }
.result-score { font-size: 38px; font-weight: 700; line-height: 1; }
.result-tags { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 20px; }
.result-tag { padding: 4px 10px; background: rgba(139, 155, 255, 0.15); border-radius: 12px; font-size: 10px; color: var(--text-70); }
.result-list-label { font-size: 10px; letter-spacing: 1px; color: var(--text-50); margin: 14px 0 6px; }
.result-list { font-size: 13px; color: var(--text-70); line-height: 1.55; }

.memo {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 24px;
}
.memo-label { font-size: 10px; letter-spacing: 1px; color: var(--text-50); margin-bottom: 10px; }
.memo-body { font-size: 13px; color: var(--text-70); line-height: 1.7; font-family: var(--font-serif); font-style: italic; }

.fallback-notice { font-size: 11px; color: var(--text-50); margin-top: 10px; text-align: center; }
.result-toast { margin-top: 20px; padding: 12px 16px; text-align: center; font-size: 12px; color: var(--accent); border: 1px solid rgba(139, 155, 255, 0.25); border-radius: 8px; background: rgba(139, 155, 255, 0.06); opacity: 0; transition: opacity 400ms var(--ease); }
.result-toast.is-visible { opacity: 1; }

/* Scroll reveal */
.reveal { opacity: 0; transform: translateY(14px); transition: opacity 600ms var(--ease), transform 600ms var(--ease); }
.reveal.is-visible { opacity: 1; transform: translateY(0); }

/* Footer */
.footer { padding: 40px; border-top: 1px solid var(--border); text-align: center; font-size: 11px; color: var(--text-50); }

/* Mobile */
@media (max-width: 768px) {
  .nav { padding: 16px 20px; }
  .nav-links { display: none; }
  .hero { padding: 60px 20px 40px; }
  .hero-title { font-size: 36px; letter-spacing: -0.5px; }
  .section { padding: 40px 20px; }
  .portfolio-grid { grid-template-columns: 1fr; }
  .thesis-grid { grid-template-columns: 1fr; gap: 20px; }
  .form-row { grid-template-columns: 1fr; }
}
```

- [ ] **Step 2: Commit**

```bash
git add styles.css
git commit -m "feat: shared stylesheet with design tokens"
```

---

### Task 3: Shared JavaScript

**Files:**
- Create: `main.js`

- [ ] **Step 1: Write `main.js`**

```javascript
// Scroll reveal: fade-in any element with .reveal class when it enters viewport
function initScrollReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!els.length || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );
  els.forEach((el) => io.observe(el));
}

// Smooth number count-up (0 → n over ~800ms)
function countUp(el, target, duration = 800) {
  const start = performance.now();
  function frame(now) {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased);
    if (p < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Typewriter reveal — writes `text` into `el` char by char
function typewriter(el, text, speed = 18) {
  el.textContent = '';
  let i = 0;
  return new Promise((resolve) => {
    function tick() {
      if (i < text.length) {
        el.textContent += text[i++];
        setTimeout(tick, speed);
      } else {
        resolve();
      }
    }
    tick();
  });
}

// Analyze submission — calls /api/analyze and returns the result JSON
async function analyzeSubmission(formData) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData),
  });
  if (!res.ok && res.status !== 200) {
    throw new Error(`API error: ${res.status}`);
  }
  return res.json();
}

// Render analysis into the result DOM
async function renderAnalysis(result, container) {
  container.innerHTML = `
    <div class="result-card">
      <div class="result-header">
        <div>
          <div class="result-company" data-el="company"></div>
          <div class="result-meta" data-el="meta"></div>
        </div>
        <div class="result-score-wrap">
          <div class="label">Deal Score</div>
          <div class="result-score gradient-text" data-el="score">0</div>
        </div>
      </div>
      <div class="result-tags" data-el="tags"></div>
      <div class="result-list-label">✓ Strengths</div>
      <div class="result-list" data-el="strengths"></div>
      <div class="result-list-label">⚠ Risks</div>
      <div class="result-list" data-el="risks"></div>
    </div>
    <div class="memo">
      <div class="memo-label">Investment Memo</div>
      <div class="memo-body" data-el="memo"></div>
    </div>
    ${result.fallback ? '<div class="fallback-notice">Showing example output — live analysis temporarily unavailable</div>' : ''}
    <div class="result-toast" data-el="toast" hidden>Thanks — we'll be in touch within 5 business days.</div>
  `;

  const $ = (sel) => container.querySelector(`[data-el="${sel}"]`);
  $('company').textContent = result.companyName || 'Your Startup';
  $('meta').textContent = [result.sector, result.businessModel, result.marketSize].filter(Boolean).join(' · ');

  countUp($('score'), result.score);

  $('tags').innerHTML = (result.tags || []).map((t) => `<span class="result-tag">${t}</span>`).join('');
  $('strengths').textContent = (result.strengths || []).join(' · ');
  $('risks').textContent = (result.risks || []).join(' · ');

  await new Promise((r) => setTimeout(r, 500));
  await typewriter($('memo'), result.memo || '');

  const toast = $('toast');
  if (toast) {
    toast.hidden = false;
    toast.classList.add('is-visible');
  }
}

// Wire up founder submission form
function initFounderForm() {
  const form = document.querySelector('#founder-form');
  if (!form) return;
  const wrap = document.querySelector('#submission-wrap');
  const loading = document.querySelector('#analyzing');
  const result = document.querySelector('#result');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));

    if (!data.description || data.description.trim().length < 20) {
      alert('Please describe what you are building in at least 20 characters.');
      return;
    }

    form.querySelector('button[type="submit"]').disabled = true;
    wrap.hidden = true;
    loading.hidden = false;

    try {
      const analysis = await analyzeSubmission(data);
      loading.hidden = true;
      result.hidden = false;
      await renderAnalysis(analysis, result);
    } catch (err) {
      console.error(err);
      loading.innerHTML = '<p style="color: var(--text-70)">Something went wrong. Please try again.</p>';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initScrollReveal();
  initFounderForm();
});
```

- [ ] **Step 2: Commit**

```bash
git add main.js
git commit -m "feat: shared JS for scroll reveal, form submit, result animations"
```

---

## Chunk 2: Frontend pages

### Task 4: Homepage (`index.html`)

**Files:**
- Create: `index.html`

- [ ] **Step 1: Write `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Ahjo Ventures — Capital for contrarian founders</title>
  <meta name="description" content="Ahjo Ventures partners with founders building defensible technology companies from the Nordics to the world.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="page-bg">
    <nav class="nav">
      <a href="/" class="nav-logo">◆ AHJO VENTURES</a>
      <div class="nav-links">
        <a href="#portfolio">Portfolio</a>
        <a href="#about">About</a>
        <a href="/founders">For Founders</a>
      </div>
      <a href="/founders" class="btn btn-ghost">Submit pitch →</a>
    </nav>

    <section class="hero">
      <div class="label hero-eyebrow">HELSINKI · EARLY STAGE · NORDIC</div>
      <h1 class="hero-title gradient-text">The next generation<br>of Nordic venture.</h1>
      <p class="hero-sub">We partner with contrarian founders building defensible technology companies from Finland to the world.</p>
      <div class="hero-cta">
        <a href="/founders" class="btn btn-primary">Submit your pitch →</a>
        <a href="#portfolio" class="btn btn-ghost">See portfolio</a>
      </div>
    </section>

    <section id="about" class="section reveal">
      <div class="label label-accent section-label">◆ THESIS</div>
      <h2 style="font-size: 28px; font-weight: 600; max-width: 640px; margin-bottom: 32px;">We back technical teams solving durable problems — before they're obvious.</h2>
      <div class="thesis-grid">
        <div class="thesis-card">
          <div class="thesis-num">01</div>
          <div class="thesis-title">Technical defensibility</div>
          <p class="thesis-body">We favor founders whose edge is architectural, not tactical — systems competitors can't replicate by reading a blog post.</p>
        </div>
        <div class="thesis-card">
          <div class="thesis-num">02</div>
          <div class="thesis-title">Nordic roots, global ambition</div>
          <p class="thesis-body">Finland and the Nordics produce disproportionate technical talent. We help them reach markets everywhere.</p>
        </div>
        <div class="thesis-card">
          <div class="thesis-num">03</div>
          <div class="thesis-title">First-check conviction</div>
          <p class="thesis-body">We write the first institutional check and stay in every round that follows — aligned for the long arc.</p>
        </div>
      </div>
    </section>

    <section id="portfolio" class="section reveal">
      <div class="label label-accent section-label">◆ PORTFOLIO</div>
      <div class="portfolio-grid">
        <a href="/portfolio/relevant-digital" class="portfolio-card">
          <div class="portfolio-name">Relevant Digital</div>
          <div class="portfolio-meta">AdTech · Seed → Series A</div>
        </a>
        <div class="portfolio-card is-placeholder">
          <div class="portfolio-name">Portfolio Company</div>
          <div class="portfolio-meta">Fintech · Seed</div>
        </div>
        <div class="portfolio-card is-placeholder">
          <div class="portfolio-name">Portfolio Company</div>
          <div class="portfolio-meta">ClimateTech · Seed</div>
        </div>
        <div class="portfolio-card is-placeholder">
          <div class="portfolio-name">Portfolio Company</div>
          <div class="portfolio-meta">DevTools · Pre-seed</div>
        </div>
        <div class="portfolio-card is-placeholder">
          <div class="portfolio-name">Portfolio Company</div>
          <div class="portfolio-meta">Healthtech · Seed</div>
        </div>
        <div class="portfolio-card is-placeholder">
          <div class="portfolio-name">More coming soon</div>
          <div class="portfolio-meta">—</div>
        </div>
      </div>
    </section>

    <section class="section reveal" style="text-align: center;">
      <h2 style="font-size: 28px; font-weight: 600; margin-bottom: 12px;">Building something extraordinary?</h2>
      <p style="color: var(--text-70); margin-bottom: 24px;">Tell us what you're working on. We read every submission.</p>
      <a href="/founders" class="btn btn-primary">Submit your pitch →</a>
    </section>

    <footer class="footer">
      © 2026 Ahjo Ventures Oy · Helsinki, Finland
    </footer>
  </div>
  <script src="main.js"></script>
</body>
</html>
```

- [ ] **Step 2: Verify in browser**

Run locally: `npx serve .` (or open `index.html` directly).
Expected: Homepage loads, nav sticky, hero gradient text visible, portfolio cards hover-lift, scroll reveals fire on thesis + portfolio sections.

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "feat: homepage with hero, thesis, portfolio grid"
```

---

### Task 5: Case study page

**Files:**
- Create: `portfolio/relevant-digital.html`

- [ ] **Step 1: Write `portfolio/relevant-digital.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Relevant Digital — Ahjo Ventures</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../styles.css">
</head>
<body>
  <div class="page-bg">
    <nav class="nav">
      <a href="/" class="nav-logo">◆ AHJO VENTURES</a>
      <div class="nav-links">
        <a href="/#portfolio">Portfolio</a>
        <a href="/#about">About</a>
        <a href="/founders">For Founders</a>
      </div>
      <a href="/founders" class="btn btn-ghost">Submit pitch →</a>
    </nav>

    <section class="section" style="padding-top: 40px;">
      <a href="/#portfolio" class="label" style="display: inline-block; margin-bottom: 16px;">← PORTFOLIO</a>
      <h1 class="hero-title gradient-text" style="font-size: 44px; text-align: left; margin-bottom: 8px;">Relevant Digital</h1>
      <p style="font-size: 16px; color: var(--text-70); margin-bottom: 36px;">Programmatic infrastructure for the modern publisher.</p>

      <div class="portfolio-grid" style="grid-template-columns: repeat(3, 1fr); margin-bottom: 40px;">
        <div class="portfolio-card is-placeholder" style="opacity: 1;">
          <div class="label">Stage</div>
          <div class="portfolio-name">Seed → Series A</div>
        </div>
        <div class="portfolio-card is-placeholder" style="opacity: 1;">
          <div class="label">Sector</div>
          <div class="portfolio-name">AdTech</div>
        </div>
        <div class="portfolio-card is-placeholder" style="opacity: 1;">
          <div class="label">HQ</div>
          <div class="portfolio-name">Helsinki, FI</div>
        </div>
      </div>

      <div class="reveal" style="max-width: 720px;">
        <div class="label label-accent">◆ THE STORY</div>
        <h2 style="font-size: 22px; font-weight: 600; margin: 12px 0 16px;">Rebuilding ad infrastructure for publishers who outgrew the legacy stack.</h2>
        <p style="color: var(--text-70); line-height: 1.75; margin-bottom: 16px;">When we met the Relevant Digital team in 2023, they had already shipped a prebid orchestration layer that was quietly running on three of the largest Nordic publishers. What caught our attention wasn't the traction — it was the architecture. They'd built the system the incumbent vendors should have built, and hadn't.</p>
        <p style="color: var(--text-70); line-height: 1.75; margin-bottom: 16px;">We led their seed round and helped structure the Series A eighteen months later. Today the platform serves programmatic demand for publishers across Europe and North America, with a team that's grown from seven to thirty-two.</p>

        <div class="label label-accent" style="margin-top: 40px;">◆ WHAT AHJO BROUGHT</div>
        <ul style="color: var(--text-70); line-height: 1.9; margin-top: 12px; padding-left: 18px;">
          <li>First institutional check (seed lead)</li>
          <li>Recruited a former Magnite VP to run GTM</li>
          <li>Introductions to 12 of the first 20 publisher customers</li>
          <li>Co-led the Series A alongside a US growth fund</li>
        </ul>
      </div>
    </section>

    <footer class="footer">
      © 2026 Ahjo Ventures Oy · Helsinki, Finland
    </footer>
  </div>
  <script src="../main.js"></script>
</body>
</html>
```

- [ ] **Step 2: Verify in browser**

Open `portfolio/relevant-digital.html`. Click "← PORTFOLIO" — should go to `/#portfolio`. Styles inherit correctly.

- [ ] **Step 3: Commit**

```bash
git add portfolio/relevant-digital.html
git commit -m "feat: Relevant Digital case study page"
```

---

### Task 6: Founder submission page

**Files:**
- Create: `founders.html`

- [ ] **Step 1: Write `founders.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>For Founders — Ahjo Ventures</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="page-bg">
    <nav class="nav">
      <a href="/" class="nav-logo">◆ AHJO VENTURES</a>
      <div class="nav-links">
        <a href="/#portfolio">Portfolio</a>
        <a href="/#about">About</a>
        <a href="/founders">For Founders</a>
      </div>
    </nav>

    <section class="section" style="padding-top: 60px;">
      <div id="submission-wrap" style="max-width: 540px; margin: 0 auto;">
        <div class="label label-accent" style="text-align: center; margin-bottom: 16px;">◆ FOR FOUNDERS</div>
        <h1 class="gradient-text" style="font-size: 36px; font-weight: 600; text-align: center; margin-bottom: 12px; letter-spacing: -0.5px;">Tell us what you're building.</h1>
        <p style="color: var(--text-70); text-align: center; margin-bottom: 28px;">We read every submission. You'll get a real AI-generated analysis in under 10 seconds — and our team reviews everything that scores above 70.</p>

        <form id="founder-form" class="form">
          <input class="field" type="text" name="companyName" placeholder="Company name" required>
          <input class="field" type="url" name="website" placeholder="Website URL" required>
          <div class="form-row">
            <select class="field" name="stage" required>
              <option value="">Stage</option>
              <option>Pre-seed</option>
              <option>Seed</option>
              <option>Series A</option>
              <option>Later</option>
            </select>
            <select class="field" name="sector" required>
              <option value="">Sector</option>
              <option>B2B SaaS</option>
              <option>Fintech</option>
              <option>ClimateTech</option>
              <option>DevTools</option>
              <option>Consumer</option>
              <option>HealthTech</option>
              <option>AI / Infrastructure</option>
              <option>Other</option>
            </select>
          </div>
          <textarea class="field" name="description" placeholder="What are you building? (2–3 sentences)" required></textarea>
          <textarea class="field" name="traction" placeholder="Traction to date (users, revenue, partnerships…)" required></textarea>
          <input class="field" type="email" name="founderEmail" placeholder="Your email" required>
          <button type="submit" class="btn btn-primary form-submit">Submit pitch →</button>
        </form>
      </div>

      <div id="analyzing" class="analyzing" hidden>
        <div><span class="analyzing-dot"></span><span class="label">ANALYZING YOUR PITCH</span></div>
        <p style="color: var(--text-50); font-size: 12px; margin-top: 16px;">Claude Haiku is reading your submission…</p>
      </div>

      <div id="result" class="result" hidden></div>
    </section>

    <footer class="footer">
      © 2026 Ahjo Ventures Oy · Helsinki, Finland
    </footer>
  </div>
  <script src="main.js"></script>
</body>
</html>
```

- [ ] **Step 2: Verify form renders**

Open `founders.html` in browser. Form fields visible, focus styling works, submit button disabled would happen after click (we test end-to-end after API exists).

- [ ] **Step 3: Commit**

```bash
git add founders.html
git commit -m "feat: founder submission page"
```

---

## Chunk 3: AI backend

### Task 7: Tool-use schema

**Files:**
- Create: `lib/tool-schema.js`

- [ ] **Step 1: Write `lib/tool-schema.js`**

```javascript
// Anthropic tool-use schema — Claude is forced to call this tool,
// so its input is our structured JSON response.
export const analysisTool = {
  name: 'record_analysis',
  description: 'Record a structured investment analysis of a founder submission.',
  input_schema: {
    type: 'object',
    required: ['score', 'sector', 'businessModel', 'marketSize', 'tags', 'strengths', 'risks', 'founderAnalysis', 'memo'],
    properties: {
      score: { type: 'integer', minimum: 0, maximum: 100, description: 'Deal score 0-100. Weigh technical defensibility, market size, founder fit, traction.' },
      sector: { type: 'string', description: 'Canonicalized sector (e.g., "B2B SaaS", "Fintech", "ClimateTech").' },
      businessModel: { type: 'string', description: 'Business model in 2-4 words (e.g., "Subscription", "Transaction fee", "Marketplace take-rate").' },
      marketSize: { type: 'string', description: 'Rough TAM estimate with currency (e.g., "$2.4B", "$18B globally").' },
      tags: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 4, description: '2-4 short tags describing the deal (e.g., "Technical founder", "Early revenue", "Nordic B2B").' },
      strengths: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 4, description: '2-4 concise strengths (each 3-6 words).' },
      risks: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 4, description: '2-4 concise risks (each 3-6 words).' },
      founderAnalysis: { type: 'string', description: '1-2 sentence assessment of founder-market fit.' },
      memo: { type: 'string', description: 'Investment memo, 150-220 words, third person, confident-but-measured VC tone. Reference the company\'s specifics. Do NOT invent concrete numbers that were not provided.' },
    },
  },
};
```

- [ ] **Step 2: Commit**

```bash
git add lib/tool-schema.js
git commit -m "feat: Anthropic tool-use schema for structured analysis"
```

---

### Task 8: System prompt + few-shot examples

**Files:**
- Create: `lib/prompt.js`

- [ ] **Step 1: Write `lib/prompt.js`**

```javascript
// System prompt + few-shot examples.
// Marked with cache_control so the bulk (few-shots) hits prompt cache on repeat calls.

const FEW_SHOT_EXAMPLES = `
Here are three reference analyses from prior submissions — match this voice and rigor.

EXAMPLE 1 — B2B SaaS
Input:
  Company: Rippler
  Stage: Seed
  Sector: B2B SaaS
  Description: "We build real-time data-sync infrastructure for fintech apps that need to reconcile ledger state across Postgres and Kafka without custom plumbing."
  Traction: "Three design partners signed, $14k MRR, 60% WoW engagement."

Output (via record_analysis):
  score: 81
  sector: "B2B SaaS"
  businessModel: "Usage-based subscription"
  marketSize: "$4.2B (data infrastructure for financial services)"
  tags: ["Technical founders", "Early revenue", "Data infra"]
  strengths: ["Strong technical moat", "Design partners already paying", "Clear buyer persona"]
  risks: ["Competitive category (Airbyte, Hightouch)", "Sales cycle likely long for fintech"]
  founderAnalysis: "Technical team with prior infra experience — credible for the category. Need a GTM hire within 12 months."
  memo: "Rippler is building real-time ledger-sync infrastructure for fintech teams that have outgrown batch ETL but can't justify a bespoke data platform. The opportunity is real: every vertical fintech we've spoken to has a version of this pain, and the existing tools (Airbyte, Fivetran, Hightouch) weren't designed for ledger-grade consistency. Early traction — three paying design partners at $14k MRR with 60% WoW engagement — suggests pull, not push. The technical team's prior experience at infrastructure companies is the right background; the main execution risk is GTM, which will need dedicated leadership within twelve months. The market is competitive but large, and Rippler's positioning on transactional consistency is a credible wedge."

EXAMPLE 2 — ClimateTech
Input:
  Company: Sooma
  Stage: Pre-seed
  Sector: ClimateTech
  Description: "Hardware + software for commercial building HVAC optimization. Our system learns building thermal response and dynamically adjusts setpoints, cutting energy consumption 18-30%."
  Traction: "2 pilot buildings, one paid pilot ($40k), technical founder is ex-ABB."

Output:
  score: 68
  sector: "ClimateTech"
  businessModel: "Hardware + software subscription"
  marketSize: "$18B globally (commercial HVAC controls)"
  tags: ["Hardware", "Deep tech", "Pre-seed", "Commercial buildings"]
  strengths: ["Strong founder pedigree (ex-ABB)", "Real paid pilot", "Measurable energy savings"]
  risks: ["Hardware supply chain complexity", "Long commercial sales cycle", "Regulatory variance by market"]
  founderAnalysis: "Strong technical credibility from ABB tenure; commercial-scale hardware go-to-market is a different muscle and will need partnership."
  memo: "Sooma combines hardware controls with a learning layer that optimizes HVAC setpoints in commercial buildings. The 18-30% energy savings range is plausible for this category, and the paid pilot gives the thesis early validation. ClimateTech in the built environment is one of the highest-leverage CO2 categories, with regulatory tailwinds in the EU. The risks are the familiar ones for physical-digital plays: hardware supply, installation logistics, and the commercial real-estate sales cycle, which is typically six to twelve months per account. The founder's ex-ABB background is a strong signal for the technical side, but this company will live or die on channel partnerships — ideally with an HVAC service incumbent who already has the distribution and install crews."

EXAMPLE 3 — Consumer Fintech
Input:
  Company: Paivä
  Stage: Seed
  Sector: Fintech
  Description: "A day-labor payments platform for the Nordic gig economy. Workers get paid within four hours of shift end; employers get a streamlined payroll + compliance layer."
  Traction: "1,200 workers onboarded, $180k GMV in Q1, partnered with two staffing agencies."

Output:
  score: 62
  sector: "Consumer Fintech"
  businessModel: "Transaction fee + SaaS to employer"
  marketSize: "$2.1B Nordic gig-economy payroll"
  tags: ["Consumer", "Marketplace dynamics", "Regulated", "Nordic"]
  strengths: ["Two paths to revenue", "Regulatory clarity in Nordics", "Early GMV signal"]
  risks: ["Unit economics unclear", "Consumer CAC unknown", "Regulatory drift risk"]
  founderAnalysis: "Founder background not disclosed in submission — flag to follow up before first call."
  memo: "Paivä is targeting same-day pay for Nordic gig workers with a complementary SaaS layer for employers — a two-sided model that can work, but one that depends heavily on employer distribution. The early GMV ($180k in Q1) is a positive signal, and the staffing-agency partnerships suggest the team has identified the correct channel. That said, consumer fintech with regulatory exposure is capital-intensive, and we don't yet see evidence of strong unit economics. Before a first check we'd want to understand per-worker acquisition cost, the fee structure the employers accept, and what drives retention after the first successful paycheck. The regulatory clarity in the Nordics is an advantage over, say, the US market, but compliance drift across five countries adds meaningful overhead."
`;

export const systemPrompt = [
  {
    type: 'text',
    text: `You are the deal-screening analyst at Ahjo Ventures, a Nordic early-stage venture firm. You review founder submissions and produce rigorous, concise investment analyses.

Your job:
1. Read the submission and score it 0-100 based on: technical defensibility, market size, founder-market fit, traction quality, and capital efficiency.
2. Produce a structured analysis via the \`record_analysis\` tool.
3. Be measured. Do NOT invent concrete numbers (revenue, headcount, TAM specifics) that the founder did not provide. If you state a market size, frame it as a range or note it's a category estimate.
4. The memo should read like a real VC's internal note: confident, analytical, willing to identify risks, not a pitch document.

Voice: first-principles, specific, not generic. Avoid MBA filler ("synergies", "leverage", "robust"). Name real competitors and real risks when relevant.

You MUST call the \`record_analysis\` tool. Never respond with prose.`,
  },
  {
    type: 'text',
    text: FEW_SHOT_EXAMPLES,
    cache_control: { type: 'ephemeral' },
  },
];

// Turn the form submission into the user-turn text
export function formatSubmission(data) {
  return `New submission:

Company: ${data.companyName}
Website: ${data.website}
Stage: ${data.stage}
Sector: ${data.sector}
Description: "${data.description}"
Traction: "${data.traction}"
Founder email: ${data.founderEmail}

Produce the analysis.`;
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/prompt.js
git commit -m "feat: system prompt with 3 few-shot memo examples + cache_control"
```

---

### Task 9: Rate limiter

**Files:**
- Create: `lib/rate-limit.js`

- [ ] **Step 1: Write `lib/rate-limit.js`**

```javascript
// In-memory per-IP sliding-window rate limit.
// Soft guarantee on Vercel Edge (per-instance). Good enough for a demo.

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 3;
const hits = new Map(); // ip -> [timestamp, ...]

export function checkRateLimit(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (arr.length >= MAX_REQUESTS) {
    const retryAfter = Math.ceil((WINDOW_MS - (now - arr[0])) / 1000);
    return { ok: false, retryAfter };
  }
  arr.push(now);
  hits.set(ip, arr);
  // Opportunistic cleanup
  if (hits.size > 1000) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
    }
  }
  return { ok: true };
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/rate-limit.js
git commit -m "feat: per-IP sliding-window rate limiter"
```

---

### Task 10: Static fallback analysis

**Files:**
- Create: `lib/fallback-analysis.js`

- [ ] **Step 1: Write `lib/fallback-analysis.js`**

```javascript
// Returned when Anthropic API is unreachable — keeps the demo from breaking
// during client bid review. UI shows a "showing example output" notice.

export function fallbackAnalysis(submission) {
  return {
    fallback: true,
    companyName: submission.companyName || 'Your Startup',
    score: 74,
    sector: submission.sector || 'B2B SaaS',
    businessModel: 'Subscription',
    marketSize: '$2.4B (category estimate)',
    tags: ['Technical founder', 'Early signal', 'Nordic', 'Defensible positioning'],
    strengths: ['Clear buyer persona', 'Credible technical approach', 'Early traction signal'],
    risks: ['Distribution strategy unclear', 'Competitive category'],
    founderAnalysis: 'The submission suggests credible founder-market fit; a first call would clarify the team background and go-to-market thinking.',
    memo: `${submission.companyName || 'Your Startup'} operates in the ${submission.sector || 'technology'} space with an approach that combines a credible technical wedge and an early market signal. The submission points to a clear buyer problem, though the go-to-market depth and capital efficiency picture would need validation on a first call. In the Nordic early-stage context, we'd expect to see sharper evidence of repeatable sales motion within six months of seed deployment, and a defined path to international distribution. The team appears positioned to execute the technical roadmap; the primary open questions are commercial, not engineering. Overall this is a submission we'd bring to a Monday partner meeting for further discussion.`,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/fallback-analysis.js
git commit -m "feat: static fallback analysis for API-outage path"
```

---

### Task 11: `/api/analyze` edge function

**Files:**
- Create: `api/analyze.js`

- [ ] **Step 1: Write `api/analyze.js`**

```javascript
import Anthropic from '@anthropic-ai/sdk';
import { analysisTool } from '../lib/tool-schema.js';
import { systemPrompt, formatSubmission } from '../lib/prompt.js';
import { checkRateLimit } from '../lib/rate-limit.js';
import { fallbackAnalysis } from '../lib/fallback-analysis.js';

export const config = { runtime: 'edge' };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function clientIp(req) {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  );
}

function validate(body) {
  const required = ['companyName', 'website', 'stage', 'sector', 'description', 'traction', 'founderEmail'];
  for (const f of required) {
    if (!body[f] || typeof body[f] !== 'string' || !body[f].trim()) {
      return `Missing or empty field: ${f}`;
    }
  }
  if (body.description.trim().length < 20) {
    return 'Description must be at least 20 characters.';
  }
  return null;
}

export default async function handler(req) {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  const ip = clientIp(req);
  const rl = checkRateLimit(ip);
  if (!rl.ok) {
    return new Response(
      JSON.stringify({ error: 'Rate limit exceeded', retryAfter: rl.retryAfter }),
      { status: 429, headers: { 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfter) } }
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const err = validate(body);
  if (err) return json({ error: err }, 400);

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.warn('[analyze] ANTHROPIC_API_KEY missing — serving fallback');
    return json({ ...fallbackAnalysis(body), companyName: body.companyName });
  }

  try {
    const anthropic = new Anthropic({ apiKey });
    const response = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      system: systemPrompt,
      tools: [analysisTool],
      tool_choice: { type: 'tool', name: 'record_analysis' },
      messages: [{ role: 'user', content: formatSubmission(body) }],
    });

    const toolUse = response.content.find((b) => b.type === 'tool_use');
    if (!toolUse) {
      console.warn('[analyze] no tool_use in response — serving fallback');
      return json({ ...fallbackAnalysis(body), companyName: body.companyName });
    }

    console.log('[analyze] ok', { company: body.companyName, score: toolUse.input?.score });
    return json({ ...toolUse.input, companyName: body.companyName });
  } catch (e) {
    console.error('[analyze] Anthropic error', e?.message || e);
    return json({ ...fallbackAnalysis(body), companyName: body.companyName });
  }
}
```

- [ ] **Step 2: Local verification with Vercel dev**

```bash
# Set env locally
cp .env.example .env.local
# Edit .env.local and set ANTHROPIC_API_KEY
npx vercel dev
```

Note: `vercel dev` normally serves on port 3000 but may pick another if it's in use. Watch the startup output for the actual URL and adjust the curl commands below accordingly. Also verify `claude-haiku-4-5-20251001` is still the current Haiku model ID at https://docs.anthropic.com/en/docs/about-claude/models before this task — swap if a newer ID has shipped.

Then in another terminal:

```bash
curl -s -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "TestCo",
    "website": "https://testco.ai",
    "stage": "Seed",
    "sector": "B2B SaaS",
    "description": "We build real-time observability for serverless data pipelines.",
    "traction": "5 design partners, $20k MRR",
    "founderEmail": "founder@testco.ai"
  }'
```

Expected: JSON with `score`, `sector`, `strengths`, `risks`, `memo`, etc. `fallback` should NOT be `true` if the API key works.

- [ ] **Step 3: Verify rate limit**

Run the same curl 4 times in rapid succession. The 4th should return `429` with `retryAfter`.

- [ ] **Step 4: Verify fallback**

Temporarily unset the API key (`unset ANTHROPIC_API_KEY` or edit `.env.local`), restart `vercel dev`, run the curl. Expected: response with `"fallback": true`.

- [ ] **Step 5: Commit**

```bash
git add api/analyze.js
git commit -m "feat: /api/analyze edge function with rate limit + fallback"
```

---

### Task 12: End-to-end browser test

- [ ] **Step 1: Start local dev**

```bash
npx vercel dev
```

- [ ] **Step 2: Open `http://localhost:3000` in browser**

Click "Submit your pitch →" in nav → lands on `/founders`.

- [ ] **Step 3: Fill the form and submit**

- Company: "Demo Co"
- Website: "https://example.com"
- Stage: Seed
- Sector: AI / Infrastructure
- Description: "We're building a new kind of vector database optimized for retrieval-augmented generation at edge latencies."
- Traction: "3 paid pilots, $25k MRR"
- Email: "founder@example.com"

Click Submit. Expected:
1. Form disappears, "Analyzing your pitch" loading state shows with pulse dot
2. Within ~3-10 seconds, result renders
3. Score counts up 0→N
4. Tags, strengths, risks fade in
5. Memo types out character by character

- [ ] **Step 4: Fix any issues found in step 3, commit fixes**

---

## Chunk 4: Ship it

### Task 13: Final README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Overwrite `README.md`**

```markdown
# Ahjo Ventures — Bid Prototype

A working demo of the VC website + AI deal-flow system described in Ahjo Ventures' RFP.

**Live demo:** https://ahjo-ventures-bid.vercel.app
**What to try:** Go to `/founders`, fill out the pitch form, and see a real Claude-generated analysis in ~5 seconds.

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
cp .env.example .env.local
# Add your ANTHROPIC_API_KEY to .env.local
npx vercel dev
# Open http://localhost:3000
```

## What would change for production

This is a prototype for a $1,000 fixed-price bid. The production build described in the proposal adds:

- Notion CRM integration (pipeline views, passed/reviewing/invested states)
- Real email confirmation via Resend/Postmark
- Full About / Team / legal pages
- CMS for portfolio expansion
- Accessibility audit (WCAG 2.1 AA)
- Automated test coverage
- Deal scoring confidence calibration against historical outcomes
```

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: final README with architecture, cost, local dev"
```

---

### Task 14: Responsive + Lighthouse check

- [ ] **Step 1: Responsive pass**

In Chrome DevTools, toggle device toolbar. Test at 375px width:
- Homepage: nav collapses (links hidden), hero font scales, portfolio grid becomes 1 column
- Founders: form fields stack, single-column layout
- Case study: metrics stack

Fix any layout breaks.

- [ ] **Step 2: Lighthouse run**

Open Chrome DevTools → Lighthouse → run against local dev server. Target: Performance ≥ 90, Accessibility ≥ 90, Best Practices ≥ 90.

Fix any critical issues (most common: missing `alt` attributes, low contrast).

- [ ] **Step 3: Commit fixes**

```bash
git add -A
git commit -m "fix: responsive + accessibility polish"
```

---

### Task 15: Deploy to Vercel

- [ ] **Step 1: Create GitHub repo**

```bash
git branch -M main
gh repo create ahjo-ventures-bid --public --source=. --push
```

- [ ] **Step 2: Deploy to Vercel**

```bash
npx vercel --prod
```

Follow prompts: link to your Vercel account, create new project, accept defaults.

- [ ] **Step 3: Set env var in Vercel**

Go to https://vercel.com/<your-account>/ahjo-ventures-bid/settings/environment-variables, add `ANTHROPIC_API_KEY` for Production. Redeploy if needed:

```bash
npx vercel --prod
```

- [ ] **Step 4: Set Anthropic monthly spend cap**

Go to https://console.anthropic.com/settings/billing and set a monthly spend limit (e.g., $5) so a rogue visitor can't run up the bill.

- [ ] **Step 5: Smoke test the live URL**

Open the Vercel production URL. Submit a pitch. Verify the AI responds with a real analysis. Open DevTools → Network tab → confirm `/api/analyze` returns 200 with a non-fallback response.

- [ ] **Step 5b: Update README with the real deployed URL**

Vercel may assign a subdomain different from `ahjo-ventures-bid.vercel.app`. Edit `README.md` and replace the Live demo URL with the actual production URL from step 2 output. Commit.

- [ ] **Step 6: Commit the deployed state**

```bash
git add -A
git commit --allow-empty -m "chore: production deploy verified"
git push
```

- [ ] **Step 7: Prepare bid deliverables**

Assemble for the Upwork bid message:
- Live URL (from step 2)
- GitHub repo URL
- Optional: 60-90s Loom video walking through the submission flow

---

## Done — what to paste in the Upwork bid

> I've built a working prototype of the system you described — premium dark-themed site, founder submission form, and real AI deal analysis powered by Claude Haiku.
>
> **Live demo:** [your Vercel URL]
> **Code:** [your GitHub URL]
>
> Try the submission flow at /founders — you'll get a genuine AI-generated investment memo in under 10 seconds. Each submission costs ~$0.001 in API calls.
>
> This is ~20% of the scope from your brief. For the full engagement, the remaining work is: Notion CRM integration, pipeline views, email confirmations, additional pages, and test coverage. Happy to walk through the architecture and timeline.
