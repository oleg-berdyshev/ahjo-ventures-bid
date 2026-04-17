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

  // Bring-your-own-key: client sends their Anthropic key in a header.
  // The key is used in-memory for this request only — never stored, never logged.
  const userKey = req.headers.get('x-anthropic-key')?.trim();
  const apiKey = userKey || process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return json(
      { error: 'missing_key', message: 'No Anthropic API key provided. Enter one on the page to enable live analysis.' },
      401
    );
  }

  if (!apiKey.startsWith('sk-ant-')) {
    return json(
      { error: 'invalid_key_format', message: 'That does not look like an Anthropic API key (should start with "sk-ant-").' },
      400
    );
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
    // Redact any occurrence of the key in error messages before logging.
    const safeMsg = String(e?.message || e).replaceAll(apiKey, 'sk-ant-REDACTED');
    console.error('[analyze] Anthropic error', safeMsg);
    if (e?.status === 401) {
      return json({ error: 'invalid_key', message: 'That API key was rejected by Anthropic. Check the key and try again.' }, 401);
    }
    return json({ ...fallbackAnalysis(body), companyName: body.companyName });
  }
}
