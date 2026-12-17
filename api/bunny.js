// LEGADO: puente seguro con Bunny Stream.
// La API key de Bunny vive solo aquí (variable de entorno en Vercel); el navegador nunca la ve.
// Variables: BUNNY_LIBRARY_ID, BUNNY_API_KEY, ADMIN_KEY.
//   GET  /api/bunny?action=config  -> { configured, libraryId }      (público)
//   POST /api/bunny?action=create  -> firma para subir un video por TUS (requiere x-admin-key)
//   GET  /api/bunny?action=list    -> videos de la biblioteca         (requiere x-admin-key)
import { createHash, timingSafeEqual } from 'node:crypto';

const LIB = process.env.BUNNY_LIBRARY_ID || '';
const KEY = process.env.BUNNY_API_KEY || '';
const ADMIN = process.env.ADMIN_KEY || '';
const BASE = 'https://video.bunnycdn.com/library/' + encodeURIComponent(LIB);

function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(body));
}
function isAdmin(req) {
  const got = String(req.headers['x-admin-key'] || '');
  if (!ADMIN || !got) return false;
  const a = Buffer.from(got), b = Buffer.from(ADMIN);
  return a.length === b.length && timingSafeEqual(a, b);
}
async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 1e5) break; }
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}

export default async function handler(req, res) {
  const action = new URL(req.url, 'http://x').searchParams.get('action');
  const configured = !!(LIB && KEY && ADMIN);

  if (action === 'config') return send(res, 200, { configured, libraryId: LIB });
  if (!configured) return send(res, 503, { error: 'Bunny no está configurado en el servidor' });
  if (!isAdmin(req)) return send(res, 401, { error: 'Clave de administrador incorrecta' });

  try {
    if (action === 'create' && req.method === 'POST') {
      const body = await readJson(req);
      const title = String(body.title || 'Lección LEGADO').slice(0, 200);
      const r = await fetch(BASE + '/videos', {
        method: 'POST',
        headers: { AccessKey: KEY, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (!r.ok) return send(res, 502, { error: 'Bunny respondió ' + r.status });
      const v = await r.json();
      const expire = Math.floor(Date.now() / 1000) + 6 * 3600;
      const signature = createHash('sha256').update(LIB + KEY + expire + v.guid).digest('hex');
      return send(res, 200, { videoId: v.guid, libraryId: LIB, expire, signature });
    }
    if (action === 'list' && req.method === 'GET') {
      const r = await fetch(BASE + '/videos?page=1&itemsPerPage=100&orderBy=date', { headers: { AccessKey: KEY, accept: 'application/json' } });
      if (!r.ok) return send(res, 502, { error: 'Bunny respondió ' + r.status });
      const j = await r.json();
      const items = (j.items || []).map(v => ({ guid: v.guid, title: v.title, length: v.length, status: v.status }));
      return send(res, 200, { items });
    }
    return send(res, 400, { error: 'Acción no válida' });
  } catch (e) {
    return send(res, 500, { error: 'Error del servidor' });
  }
}
