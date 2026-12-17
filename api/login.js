// LEGADO: acceso provisional con dos cuentas de prueba, hasta conectar Supabase.
// Este repositorio es público: aquí no hay correos ni contraseñas, solo la huella scrypt de cada par correo + contraseña.
//   POST /api/login { email, password } -> { id, role }
import { scrypt, timingSafeEqual } from 'node:crypto';

const USERS = [
  {
    "id": "rui",
    "role": "admin",
    "salt": "82593bc3e19dfe4321562197a5d5893c",
    "hash": "fcbfc983c2bc6ed055b3d3bcfa9a3a5be0e07a29a8b92a2972c0ae0c948fe5d9"
  },
  {
    "id": "tu",
    "role": "miembro",
    "salt": "6038b13b57a3db8029c47674af0fb69a",
    "hash": "69b1066a9fc4760b1b90e7bc484d2e20083115997f3a1262db2eb235df6e5ba5"
  }
];
const MAX = 10, WINDOW = 10 * 60 * 1000;
const tries = new Map();

function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(body));
}
async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 5000) break; }
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}
const derive = (text, salt) => new Promise((ok, no) => scrypt(text, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 67108864 }, (e, k) => (e ? no(e) : ok(k))));

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
  const now = Date.now();
  const recent = (tries.get(ip) || []).filter(t => now - t < WINDOW);
  if (recent.length >= MAX) return send(res, 429, { error: 'Demasiados intentos. Espera unos minutos y vuelve a probar.' });

  const body = (await readJson(req)) || {};
  const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
  const password = String(body.password || '').slice(0, 200);
  let found = null;
  for (const u of USERS) {
    const key = await derive(email + '\n' + password, u.salt);
    if (timingSafeEqual(key, Buffer.from(u.hash, 'hex'))) found = u;
  }
  if (!found) {
    recent.push(now); tries.set(ip, recent);
    return send(res, 401, { error: 'El correo o la contraseña no coinciden.' });
  }
  tries.delete(ip);
  return send(res, 200, { id: found.id, role: found.role });
}
