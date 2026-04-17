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

async function analyzeSubmission(formData) {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData),
  });
  if (res.status === 429) {
    const body = await res.json().catch(() => ({}));
    const err = new Error('rate_limited');
    err.retryAfter = body.retryAfter ?? 60;
    throw err;
  }
  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }
  return res.json();
}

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

  const tagsEl = $('tags');
  tagsEl.replaceChildren(
    ...(result.tags || []).map((t) => {
      const span = document.createElement('span');
      span.className = 'result-tag';
      span.textContent = t;
      return span;
    })
  );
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
      const msg = err.message === 'rate_limited'
        ? `Too many submissions. Try again in ${err.retryAfter}s.`
        : 'Something went wrong. Please try again.';
      loading.textContent = '';
      const p = document.createElement('p');
      p.style.color = 'var(--text-70)';
      p.textContent = msg;
      loading.appendChild(p);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initScrollReveal();
  initFounderForm();
});
