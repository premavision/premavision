/* premavision.net/richard/: the blessing request form and the click counter.
 *
 * The site is static files on GitHub Pages, so this Worker is the only part that can store
 * anything or send an email. Two endpoints matter:
 *
 *   POST /blessing   a request for a video toast from Richard. Stored in D1 first, emailed
 *                    second, so a failing mailbox never loses a request.
 *   POST /e          one click on one button, or one page open. A counter, not a visitor log.
 *
 * No payment data is collected anywhere, by design: the form asks for the wish, not a card.
 *
 * Both are "simple" CORS requests (text/plain bodies), so a phone never pays for a preflight.
 */

export interface Env {
  DB: D1Database;
  ALLOWED_ORIGINS: string;
  MAIL_FROM: string;
  MAIL_FROM_NAME: string;
  REQUEST_TO: string;
  REPLY_TO: string;
  PAGE_URL: string;
  BREVO_API_KEY?: string;
  TURNSTILE_SECRET?: string;
  STATS_TOKEN?: string;
}

/* ---- small helpers --------------------------------------------------- */

const now = () => new Date().toISOString();

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/* Good enough to catch a typo; the confirmation email is the real check. */
const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 254;

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

async function sha256(input: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function allowedOrigin(env: Env, origin: string | null): string | null {
  const list = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  if (!origin) return null;
  return list.includes(origin) ? origin : null;
}

function cors(env: Env, request: Request): Record<string, string> {
  const origin = allowedOrigin(env, request.headers.get('origin'));
  if (!origin) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    vary: 'origin'
  };
}

const json = (body: unknown, init: ResponseInit = {}, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    ...init,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra, ...(init.headers as object) }
  });

/* The body arrives as text/plain so the browser skips the preflight. */
async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const text = await request.text();
    const value = JSON.parse(text);
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/* ---- mail ------------------------------------------------------------ */

interface Mail {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

/* Brevo builds an HTML part out of plain text without escaping it: "Name <a@b.c>" lost the
 * address as an unknown tag, and markup typed into the form would have been live in the email.
 * So the HTML part is ours. */
const toHtml = (text: string) =>
  `<html><body><p>${text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\r?\n/g, '<br>')}</p></body></html>`;

/* Brevo's transactional API. premavision.net is authenticated there, so mail from
 * richard@premavision.net is DKIM signed and passes DMARC. Without the key nothing is sent and
 * the lines are logged instead, which is how the Worker behaves before the first deploy. */
async function sendMail(env: Env, m: Mail): Promise<boolean> {
  if (!env.BREVO_API_KEY) {
    console.log(`[mail disabled] to=${m.to} subject=${m.subject}`);
    return false;
  }
  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: env.MAIL_FROM, name: env.MAIL_FROM_NAME },
        to: [{ email: m.to }],
        ...(m.replyTo ? { replyTo: { email: m.replyTo } } : {}),
        subject: m.subject,
        textContent: m.text,
        htmlContent: toHtml(m.text)
      })
    });
    if (!res.ok) {
      console.error('mail failed', m.to, res.status, await res.text());
      return false;
    }
    return true;
  } catch (e) {
    console.error('mail failed', m.to, (e as Error).message);
    return false;
  }
}

/* ---- spam ------------------------------------------------------------ */

/* Turnstile runs only when TURNSTILE_SECRET is set. Until then the honeypot, the timing
 * check and the per-address limit below are the whole defence, which is what the page ships
 * with: no third-party script, nothing for a visitor to solve. */
async function turnstileOk(env: Env, token: string, ip: string): Promise<boolean> {
  if (!env.TURNSTILE_SECRET) return true;
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip })
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (e) {
    console.error('turnstile failed', (e as Error).message);
    return false;
  }
}

const HOUR = 60 * 60 * 1000;
const PER_ADDRESS_PER_HOUR = 5;

async function overLimit(env: Env, ipHash: string): Promise<boolean> {
  const since = new Date(Date.now() - HOUR).toISOString();
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM blessing_requests WHERE ip_hash = ? AND created_at > ?')
    .bind(ipHash, since)
    .first<{ n: number }>();
  return (row?.n ?? 0) >= PER_ADDRESS_PER_HOUR;
}

/* ---- blessing requests ------------------------------------------------ */

const MAY_PUBLISH_LABEL = (v: number) => (v ? 'Yes, a short clip may be published' : 'No, keep it private');

async function blessing(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const headers = cors(env, request);
  if (!headers['access-control-allow-origin']) return json({ success: false, error: 'origin' }, { status: 403 });

  const body = await readJson(request);
  const ip = request.headers.get('cf-connecting-ip') ?? '0.0.0.0';

  // A bot that filled the hidden field, or filled the form faster than anyone reads it,
  // gets a plain success and nothing is stored. It learns nothing from the answer.
  const honeypot = str(body.website, 200);
  const elapsed = typeof body.elapsed === 'number' ? body.elapsed : 0;
  if (honeypot || elapsed < 3000) {
    console.log(`dropped: honeypot=${honeypot ? 'yes' : 'no'} elapsed=${elapsed}`);
    return json({ success: true }, {}, headers);
  }

  if (!(await turnstileOk(env, str(body.turnstileToken, 2048), ip))) {
    return json({ success: false, error: 'challenge' }, { status: 400 }, headers);
  }

  const name = str(body.name, 120);
  const email = str(body.email, 254);
  const recipient = str(body.recipient, 160);
  const occasion = str(body.occasion, 160);
  const wish = str(body.wish, 2000);
  const neededByRaw = str(body.neededBy, 10);
  const neededBy = isDate(neededByRaw) ? neededByRaw : null;
  const mayPublish = body.mayPublish === true || body.mayPublish === 'yes' ? 1 : 0;

  const missing = [
    !name && 'name',
    !looksLikeEmail(email) && 'email',
    !recipient && 'recipient',
    !occasion && 'occasion',
    !wish && 'wish'
  ].filter(Boolean);
  if (missing.length) return json({ success: false, error: 'fields', fields: missing }, { status: 400 }, headers);

  const ipHash = await sha256(`richard:${ip}`);
  if (await overLimit(env, ipHash)) {
    return json({ success: false, error: 'too_many' }, { status: 429 }, headers);
  }

  const id = crypto.randomUUID();
  const createdAt = now();
  const utm = {
    source: str(body.utmSource, 60) || null,
    medium: str(body.utmMedium, 60) || null,
    campaign: str(body.utmCampaign, 60) || null
  };
  const referrer = str(body.referrer, 300) || null;
  const country = request.headers.get('cf-ipcountry');

  await env.DB.prepare(
    `INSERT INTO blessing_requests
       (id, created_at, name, email, recipient, occasion, wish, needed_by, may_publish,
        utm_source, utm_medium, utm_campaign, referrer, country, ip_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(id, createdAt, name, email, recipient, occasion, wish, neededBy, mayPublish, utm.source, utm.medium, utm.campaign, referrer, country, ipHash)
    .run();

  // Stored. The emails can take their time without the visitor waiting on them.
  ctx.waitUntil(mailBoth(env, { id, createdAt, name, email, recipient, occasion, wish, neededBy, mayPublish, utm, referrer }));

  return json({ success: true, id }, {}, headers);
}

interface StoredRequest {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  recipient: string;
  occasion: string;
  wish: string;
  neededBy: string | null;
  mayPublish: number;
  utm: { source: string | null; medium: string | null; campaign: string | null };
  referrer: string | null;
}

async function mailBoth(env: Env, r: StoredRequest, sent = { owner: false, sender: false }) {
  const where = [r.utm.source, r.utm.medium, r.utm.campaign].filter(Boolean).join(' / ') || r.referrer || 'direct';

  const toVictoria = sent.owner || await sendMail(env, {
    to: env.REQUEST_TO,
    replyTo: r.email,
    subject: `Blessing request: ${r.recipient} (${r.occasion})`,
    text: [
      `From: ${r.name} <${r.email}>`,
      `For: ${r.recipient}`,
      `Occasion: ${r.occasion}`,
      `Needed by: ${r.neededBy ?? 'no date given'}`,
      `Publishing: ${MAY_PUBLISH_LABEL(r.mayPublish)}`,
      `Came from: ${where}`,
      '',
      'What matters about them, and what Richard should say:',
      r.wish,
      '',
      `Request ${r.id}, received ${r.createdAt}.`,
      'No payment details were collected or asked for.'
    ].join('\n')
  });

  const toSender = sent.sender || await sendMail(env, {
    to: r.email,
    replyTo: env.REPLY_TO,
    subject: 'Richard got your request',
    text: [
      `Hi ${r.name},`,
      '',
      `Richard has your request for ${r.recipient}. Victoria reads every one of these and writes back,`,
      'usually within two business days, to sort out the date and the details.',
      '',
      `Occasion: ${r.occasion}`,
      `Needed by: ${r.neededBy ?? 'no date given'}`,
      `Publishing: ${MAY_PUBLISH_LABEL(r.mayPublish)}`,
      '',
      'What you told him:',
      r.wish,
      '',
      'Nothing is owed and nothing was charged. If you need to change something, just reply to this email.',
      '',
      'Richard the Yorkie',
      env.PAGE_URL
    ].join('\n')
  });

  const at = now();
  await env.DB.prepare(
    `UPDATE blessing_requests SET
       owner_mailed_at = COALESCE(owner_mailed_at, ?),
       sender_mailed_at = COALESCE(sender_mailed_at, ?),
       mailed_at = ?,
       mail_attempts = mail_attempts + 1
     WHERE id = ?`
  )
    .bind(toVictoria ? at : null, toSender ? at : null, toVictoria && toSender ? at : null, r.id)
    .run();
}

/* ---- every ten minutes ------------------------------------------------ */

/* About a day of retries: long enough to outlast Brevo's daily limit. */
const MAX_ATTEMPTS = 150;

interface UnmailedRow {
  id: string;
  created_at: string;
  name: string;
  email: string;
  recipient: string;
  occasion: string;
  wish: string;
  needed_by: string | null;
  may_publish: number;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  referrer: string | null;
  owner_mailed_at: string | null;
  sender_mailed_at: string | null;
}

/* Send again whatever did not go out. Requests that arrived while the key was missing wait
 * here too, and go out on the first run after it is set. */
async function retryMail(env: Env) {
  if (!env.BREVO_API_KEY) return;
  // two minutes of grace, so this never races the first attempt
  const before = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT * FROM blessing_requests
      WHERE mailed_at IS NULL AND mail_attempts < ? AND created_at < ? ORDER BY created_at LIMIT 20`
  )
    .bind(MAX_ATTEMPTS, before)
    .all<UnmailedRow>();
  for (const r of results) {
    await mailBoth(
      env,
      {
        id: r.id,
        createdAt: r.created_at,
        name: r.name,
        email: r.email,
        recipient: r.recipient,
        occasion: r.occasion,
        wish: r.wish,
        neededBy: r.needed_by,
        mayPublish: r.may_publish,
        utm: { source: r.utm_source, medium: r.utm_medium, campaign: r.utm_campaign },
        referrer: r.referrer
      },
      { owner: Boolean(r.owner_mailed_at), sender: Boolean(r.sender_mailed_at) }
    );
  }
}

/* The address hash is only for the hourly limit, and /privacy/ says it is kept about an hour. */
async function forgetAddresses(env: Env) {
  const since = new Date(Date.now() - HOUR).toISOString();
  await env.DB.prepare("UPDATE blessing_requests SET ip_hash = '' WHERE ip_hash <> '' AND created_at < ?").bind(since).run();
}

/* ---- click counter ---------------------------------------------------- */

const EVENT_NAMES = new Set(['view', 'click']);
const TARGETS = new Set(['page', 'blessing', 'work', 'facebook', 'instagram', 'request-sent']);

async function event(request: Request, env: Env): Promise<Response> {
  const headers = cors(env, request);
  if (!headers['access-control-allow-origin']) return new Response(null, { status: 403 });

  const body = await readJson(request);
  const name = str(body.name, 20);
  const target = str(body.target, 40);
  if (!EVENT_NAMES.has(name) || !TARGETS.has(target)) return new Response(null, { status: 204, headers });

  await env.DB.prepare(
    `INSERT INTO events (created_at, page, name, target, utm_source, utm_medium, utm_campaign, referrer, country)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      now(),
      str(body.page, 80) || '/richard/',
      name,
      target,
      str(body.utmSource, 60) || null,
      str(body.utmMedium, 60) || null,
      str(body.utmCampaign, 60) || null,
      str(body.referrer, 300) || null,
      request.headers.get('cf-ipcountry')
    )
    .run();

  return new Response(null, { status: 204, headers });
}

/* ---- stats ------------------------------------------------------------ */

/* Clicks per button and requests per source, for the last N days. Guarded by STATS_TOKEN
 * when it is set; without the secret it answers 404 so the address gives nothing away. */
async function stats(url: URL, env: Env): Promise<Response> {
  if (!env.STATS_TOKEN || url.searchParams.get('token') !== env.STATS_TOKEN) return new Response('Not found', { status: 404 });

  const days = Math.min(Math.max(Number(url.searchParams.get('days') ?? 30), 1), 365);
  const since = new Date(Date.now() - days * 24 * HOUR).toISOString();

  const clicks = await env.DB.prepare(
    `SELECT target, utm_source, COUNT(*) AS n FROM events
      WHERE name = 'click' AND created_at > ? GROUP BY target, utm_source ORDER BY n DESC`
  )
    .bind(since)
    .all();
  const views = await env.DB.prepare(
    `SELECT utm_source, COUNT(*) AS n FROM events
      WHERE name = 'view' AND created_at > ? GROUP BY utm_source ORDER BY n DESC`
  )
    .bind(since)
    .all();
  const requests = await env.DB.prepare(
    `SELECT utm_source, COUNT(*) AS n, SUM(CASE WHEN mailed_at IS NULL THEN 1 ELSE 0 END) AS unmailed
       FROM blessing_requests WHERE created_at > ? GROUP BY utm_source ORDER BY n DESC`
  )
    .bind(since)
    .all();

  return json({ days, since, views: views.results, clicks: clicks.results, requests: requests.results });
}

/* ---- router ----------------------------------------------------------- */

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env, request) });

    if (request.method === 'POST' && url.pathname === '/blessing') return blessing(request, env, ctx);
    if (request.method === 'POST' && url.pathname === '/e') return event(request, env);
    if (request.method === 'GET' && url.pathname === '/stats') return stats(url, env);
    if (request.method === 'GET' && url.pathname === '/health') return json({ ok: true, mail: Boolean(env.BREVO_API_KEY) });

    return new Response('Not found', { status: 404 });
  },

  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    await forgetAddresses(env);
    await retryMail(env);
  }
} satisfies ExportedHandler<Env>;
