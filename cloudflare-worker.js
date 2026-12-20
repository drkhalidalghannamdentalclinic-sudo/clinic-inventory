// Cloudflare Worker: keeps the Google "client secret" private and lets the clinic app renew its
// Google Drive access every hour WITHOUT asking you to sign in again.
// Secret needed (Settings > Variables and Secrets > Add, type "Secret"):  GOOGLE_CLIENT_SECRET
const GOOGLE_CLIENT_ID = '66755429991-l5l6ibo3gbkamgqep67dg4ernvqt7oom.apps.googleusercontent.com';
const ALLOWED_ORIGINS = ['https://drkhalidalghannamdentalclinic-sudo.github.io'];

const json = (obj, status, cors) => new Response(JSON.stringify(obj), { status, headers: Object.assign({ 'Content-Type': 'application/json' }, cors) });

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = ALLOWED_ORIGINS.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': allowed ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin'
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!allowed || req.method !== 'POST') return json({ error: 'forbidden' }, 403, cors);
    if (!env.GOOGLE_CLIENT_SECRET) return json({ error: 'secret_missing' }, 500, cors);

    let body;
    try { body = await req.json(); } catch (e) { return json({ error: 'bad_json' }, 400, cors); }

    const p = new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET });
    const path = new URL(req.url).pathname;
    if (path === '/exchange') {            // first connection: one-time code -> access + refresh token
      p.set('grant_type', 'authorization_code');
      p.set('code', String(body.code || ''));
      p.set('redirect_uri', 'postmessage');
    } else if (path === '/refresh') {      // every hour: refresh token -> new access token
      p.set('grant_type', 'refresh_token');
      p.set('refresh_token', String(body.refresh_token || ''));
    } else {
      return json({ error: 'not_found' }, 404, cors);
    }

    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: p
    });
    const j = await r.json().catch(() => ({}));
    return json({ access_token: j.access_token, expires_in: j.expires_in, refresh_token: j.refresh_token, error: j.error, error_description: j.error_description }, r.status, cors);
  }
};
