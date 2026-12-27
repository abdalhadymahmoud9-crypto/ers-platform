/* bug platform API — Cloudflare Worker + D1
   Accounts, sessions, activation codes, progress, notes, settings, lesson edits.
   No plaintext passwords ever stored: PBKDF2-SHA256 (210k) + per-user salt. */

const ALLOWED = {
  '+201099058532': { role: 'admin', name: 'عبدالهادي' },
  '+201204558556': { role: 'teacher', name: 'رحمة سامح' }
};
const ALLOWED_ORIGINS = [
  'https://e-rs.web.app',
  'https://ers-academy.pages.dev',
  'https://bugacademy.pages.dev',
  'https://bug-1vi.pages.dev',
  'http://localhost:8000',
  'http://127.0.0.1:8000'
];
function allowedOrigin(origin) {
  if (ALLOWED_ORIGINS.indexOf(origin) > -1) return origin;
  if (/^https:\/\/[a-z0-9-]+\.(bugacademy|ers-academy)\.pages\.dev$/.test(origin || '')) return origin;
  if (origin === 'https://e-rs.web.app') return origin;
  return ALLOWED_ORIGINS[0];
}
const SCHEMA_SQL = "-- bug platform — D1 schema\nPRAGMA foreign_keys = ON;\n\nCREATE TABLE IF NOT EXISTS users (\n  id          TEXT PRIMARY KEY,\n  phone       TEXT NOT NULL UNIQUE,          -- E.164, e.g. +201554336448\n  name        TEXT NOT NULL DEFAULT '',\n  role        TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin','teacher','student')),\n  pw_hash     TEXT,                           -- PBKDF2-SHA256, base64\n  pw_salt     TEXT,\n  pw_iter     INTEGER,\n  email       TEXT,\n  google_sub  TEXT,\n  profile     TEXT,\n  profile_complete INTEGER NOT NULL DEFAULT 0,\n  created_at  TEXT NOT NULL,\n  last_login  TEXT\n);\n\nCREATE TABLE IF NOT EXISTS sessions (\n  token_hash  TEXT PRIMARY KEY,               -- sha256(token)\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  created_at  TEXT NOT NULL,\n  expires_at  TEXT NOT NULL,\n  ua          TEXT\n);\nCREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);\n\nCREATE TABLE IF NOT EXISTS login_attempts (\n  id          INTEGER PRIMARY KEY AUTOINCREMENT,\n  phone       TEXT NOT NULL,\n  ip          TEXT NOT NULL DEFAULT '',\n  ok          INTEGER NOT NULL DEFAULT 0,\n  ts          TEXT NOT NULL\n);\nCREATE INDEX IF NOT EXISTS idx_attempts_phone_ts ON login_attempts(phone, ts);\n\nCREATE TABLE IF NOT EXISTS codes (\n  code        TEXT PRIMARY KEY,\n  type        TEXT NOT NULL DEFAULT 'عادي',\n  days        INTEGER NOT NULL DEFAULT 0,\n  note        TEXT NOT NULL DEFAULT '',\n  used        INTEGER NOT NULL DEFAULT 0,\n  used_by     TEXT,\n  used_at     TEXT,\n  created_at  TEXT NOT NULL,\n  created_by  TEXT\n);\n\nCREATE TABLE IF NOT EXISTS activations (\n  id          INTEGER PRIMARY KEY AUTOINCREMENT,\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  code        TEXT NOT NULL,\n  type        TEXT NOT NULL,\n  days        INTEGER NOT NULL DEFAULT 0,\n  activated_at TEXT NOT NULL,\n  expires_at  TEXT\n);\n\nCREATE TABLE IF NOT EXISTS progress (\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  lesson_key  TEXT NOT NULL,\n  done_at     TEXT NOT NULL,\n  PRIMARY KEY (user_id, lesson_key)\n);\n\nCREATE TABLE IF NOT EXISTS notes (\n  id          TEXT PRIMARY KEY,\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  title       TEXT NOT NULL DEFAULT '',\n  tag         TEXT NOT NULL DEFAULT '',\n  body        TEXT NOT NULL DEFAULT '',\n  created_at  TEXT NOT NULL\n);\nCREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);\n\nCREATE TABLE IF NOT EXISTS settings (\n  key         TEXT PRIMARY KEY,\n  value       TEXT NOT NULL\n);\n\nCREATE TABLE IF NOT EXISTS lesson_edits (\n  course_id   TEXT NOT NULL,\n  lesson_id   TEXT NOT NULL,\n  title       TEXT,\n  dur         TEXT,\n  description TEXT,\n  updated_at  TEXT NOT NULL,\n  updated_by  TEXT,\n  PRIMARY KEY (course_id, lesson_id)\n);\n\nINSERT OR IGNORE INTO settings(key, value) VALUES\n  ('site_name', 'E.RS'),\n  ('support_email', 'hello@ers.academy'),\n  ('support_phone', '+201554336448'),\n  ('notify_on_publish', '1');\n";
const SESSION_DAYS = 30;
const MAX_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MIN = 15;
const ITER = 100000;   /* Cloudflare Workers caps PBKDF2 at 100k iterations */


/* ---------- Google Sign-In ---------- */
function b64urlToBytes(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  const bin = atob(s + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function b64urlJson(str) {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(str)));
}
async function googleClientId(env) {
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'google_client_id'").first();
  return row ? row.value : '';
}
async function verifyGoogleIdToken(idToken, clientId) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('bad token');
  const header = b64urlJson(parts[0]);
  const payload = b64urlJson(parts[1]);
  if (header.alg !== 'RS256') throw new Error('bad alg');
  const res = await fetch('https://www.googleapis.com/oauth2/v3/certs');
  const jwks = await res.json();
  const jwk = (jwks.keys || []).filter((k) => k.kid === header.kid)[0];
  if (!jwk) throw new Error('no key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!ok) throw new Error('bad signature');
  if (payload.aud !== clientId) throw new Error('bad audience');
  if (payload.iss !== 'accounts.google.com' && payload.iss !== 'https://accounts.google.com') throw new Error('bad issuer');
  if (!payload.exp || payload.exp * 1000 < Date.now()) throw new Error('expired');
  if (!payload.email_verified) throw new Error('email not verified');
  return payload;
}

/* ---------- helpers ---------- */
const enc = new TextEncoder();

function cors(origin) {
  const ok = allowedOrigin(origin);
  return {
    'Access-Control-Allow-Origin': ok,
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
function json(data, status = 200, origin = '') {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(origin) }
  });
}
function nowISO() { return new Date().toISOString(); }
function b64(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))); }
function unB64(s) { return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); }
function randHex(n = 32) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}
async function sha256(s) {
  return b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));
}
async function pbkdf2(password, saltB64, iter = ITER) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: unB64(saltB64), iterations: iter, hash: 'SHA-256' }, key, 256);
  return b64(bits);
}
function normPhone(raw) {
  let p = String(raw || '').replace(/[^\d+]/g, '');
  if (p.startsWith('00')) p = '+' + p.slice(2);
  if (p.startsWith('0') && p.length === 11) p = '+20' + p.slice(1);
  if (!p.startsWith('+') && p.length === 12 && p.startsWith('20')) p = '+' + p;
  return p;
}
function validPhone(p) { return /^\+[1-9]\d{9,14}$/.test(p); }

/* constant-time-ish compare */
function safeEq(a, b) {
  const x = String(a), y = String(b);
  if (x.length !== y.length) return false;
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}

async function body(req) {
  try { return await req.json(); } catch { return {}; }
}

/* ---------- auth ---------- */
async function currentUser(env, req) {
  const h = req.headers.get('Authorization') || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  const th = await sha256(m[1]);
  const row = await env.DB.prepare(
    `SELECT s.token_hash, s.expires_at, u.id, u.phone, u.name, u.role,
            u.email, u.google_sub, u.profile, u.profile_complete, u.delete_requested_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`
  ).bind(th).first();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(th).run();
    return null;
  }
  return {
    id: row.id, phone: row.phone, name: row.name, role: row.role, tokenHash: th,
    profile: row.profile || '', profile_complete: !!row.profile_complete,
    email: row.email || '', google_sub: row.google_sub || '',
    delete_requested_at: row.delete_requested_at || ''
  };
}

/* السنة الدراسية من بروفايل الطالب — بتحدد الكورسات والرسايل اللي تخصه */
function gradeOf(user) {
  try {
    const p = user && user.profile ? (typeof user.profile === 'string' ? JSON.parse(user.profile) : user.profile) : null;
    return (p && p.year) ? String(p.year) : '';
  } catch (e) { return ''; }
}

async function recentFails(env, phone) {
  const since = new Date(Date.now() - ATTEMPT_WINDOW_MIN * 60000).toISOString();
  const r = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM login_attempts WHERE phone = ? AND ok = 0 AND ts > ?'
  ).bind(phone, since).first();
  return r ? r.n : 0;
}
async function logAttempt(env, phone, ip, ok) {
  await env.DB.prepare('INSERT INTO login_attempts(phone, ip, ok, ts) VALUES (?,?,?,?)')
    .bind(phone, ip || '', ok ? 1 : 0, nowISO()).run();
  // keep the table small
  await env.DB.prepare("DELETE FROM login_attempts WHERE ts < ?")
    .bind(new Date(Date.now() - 7 * 86400000).toISOString()).run();
}
async function issueSession(env, userId, ua) {
  const token = randHex(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await env.DB.prepare('INSERT INTO sessions(token_hash, user_id, created_at, expires_at, ua) VALUES (?,?,?,?,?)')
    .bind(await sha256(token), userId, nowISO(), expires, (ua || '').slice(0, 200)).run();
  return { token, expires };
}

/* ---------- routes ---------- */
async function handle(req, env) {
  const origin = req.headers.get('Origin') || '';
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const ip = req.headers.get('CF-Connecting-IP') || '';
  const method = req.method;

  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });


  /* one-time schema bootstrap: runs only while the tables don't exist yet */
  if (path === '/bootstrap' && method === 'POST') {
    try {
      const probe = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").first();
      if (probe) return json({ ok: true, already: true }, 200, origin);
    } catch (e) {
      // no database or empty: fall through
    }
    const sql = SCHEMA_SQL;
    if (typeof env.DB.exec === 'function') {
      await env.DB.exec(sql);
    } else {
      for (const stmt of sql.split(';').map((x) => x.trim()).filter(Boolean)) {
        await env.DB.prepare(stmt).run();
      }
    }
    const t = await env.DB.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table'").first();
    return json({ ok: true, tables: t ? t.n : 0 }, 200, origin);
  }

  /* public config the site needs before login (Google client id) */
  if (path === '/config' && method === 'GET') {
    return json({ googleClientId: await googleClientId(env) }, 200, origin);
  }

  if (path === '/' || path === '/health') {
    const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first();
    return json({ ok: true, service: 'bug-api', users: c ? c.n : 0 }, 200, origin);
  }

  /* who can log in + whether a password is set (used by the login screen) */
  if (path === '/auth/status' && method === 'POST') {
    const { phone } = await body(req);
    const p = normPhone(phone);
    const allowed = !!ALLOWED[p];
    const u = await env.DB.prepare('SELECT pw_hash, name, role FROM users WHERE phone = ?').bind(p).first();
    return json({ allowed, hasPassword: !!(u && u.pw_hash), role: u ? u.role : (ALLOWED[p] ? ALLOWED[p].role : null), name: u ? u.name : (ALLOWED[p] ? ALLOWED[p].name : '') }, 200, origin);
  }

  /* first login: set the password for an allowlisted number */
  if (path === '/auth/set-password' && method === 'POST') {
    const { phone, password, name } = await body(req);
    const p = normPhone(phone);
    if (!ALLOWED[p]) return json({ error: 'الرقم ده مش مسموح له بالدخول' }, 403, origin);
    if (!password || String(password).length < 8) return json({ error: 'الباسورد لازم ٨ حروف على الأقل' }, 400, origin);
    const fails = await recentFails(env, p);
    if (fails >= MAX_ATTEMPTS) return json({ error: 'محاولات كتير — استنى ربع ساعة' }, 429, origin);
    const existing = await env.DB.prepare('SELECT id, pw_hash FROM users WHERE phone = ?').bind(p).first();
    if (existing && existing.pw_hash) return json({ error: 'الرقم ده عليه باسورد بالفعل — سجّل دخول' }, 409, origin);
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await pbkdf2(password, salt);
    let userId = existing ? existing.id : 'u_' + randHex(8);
    if (existing) {
      await env.DB.prepare('UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ?, name = COALESCE(NULLIF(?, \'\'), name) WHERE id = ?')
        .bind(hash, salt, ITER, name || '', userId).run();
    } else {
      await env.DB.prepare('INSERT INTO users(id, phone, name, role, pw_hash, pw_salt, pw_iter, created_at) VALUES (?,?,?,?,?,?,?,?)')
        .bind(userId, p, name || ALLOWED[p].name, ALLOWED[p].role, hash, salt, ITER, nowISO()).run();
    }
    await logAttempt(env, p, ip, 1);
    const s = await issueSession(env, userId, req.headers.get('User-Agent'));
    return json({ ok: true, ...s, user: { id: userId, phone: p, name: name || ALLOWED[p].name, role: ALLOWED[p].role } }, 200, origin);
  }

  if (path === '/auth/login' && method === 'POST') {
    const { phone, password } = await body(req);
    const p = normPhone(phone);
    if (!validPhone(p)) return json({ error: 'رقم التليفون مش صح' }, 400, origin);
    const fails = await recentFails(env, p);
    if (fails >= MAX_ATTEMPTS) return json({ error: 'محاولات دخول كتير — استنى ربع ساعة وجرب تاني', retryAfterMin: ATTEMPT_WINDOW_MIN }, 429, origin);
    const u = await env.DB.prepare('SELECT id, phone, name, role, pw_hash, pw_salt, pw_iter FROM users WHERE phone = ?').bind(p).first();
    const generic = { error: 'الرقم أو الباسورد غلط' };
    if (!u || !u.pw_hash) {
      await logAttempt(env, p, ip, 0);
      return json(generic, 401, origin);
    }
    const hash = await pbkdf2(password || '', u.pw_salt, u.pw_iter || ITER);
    if (!safeEq(hash, u.pw_hash)) {
      await logAttempt(env, p, ip, 0);
      const left = Math.max(0, MAX_ATTEMPTS - (fails + 1));
      return json({ ...generic, attemptsLeft: left }, 401, origin);
    }
    await logAttempt(env, p, ip, 1);
    await env.DB.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(nowISO(), u.id).run();
    const s = await issueSession(env, u.id, req.headers.get('User-Agent'));
    return json({ ok: true, ...s, user: { id: u.id, phone: u.phone, name: u.name, role: u.role } }, 200, origin);
  }

  /* student signup: open registration with phone + password */
  if (path === '/auth/signup' && method === 'POST') {
    const b = await body(req);
    const p = normPhone(b.phone);
    const pass = String(b.password || '');
    const name = String(b.name || '').trim();
    if (!validPhone(p)) return json({ error: 'رقم التليفون مش صح' }, 400, origin);
    if (pass.length < 8) return json({ error: 'الباسورد لازم ٨ حروف على الأقل' }, 400, origin);
    if (name.length < 2) return json({ error: 'اكتب اسمك' }, 400, origin);
    const fails = await recentFails(env, p);
    if (fails >= MAX_ATTEMPTS) return json({ error: 'محاولات كتير — استنى ربع ساعة' }, 429, origin);
    const exists = await env.DB.prepare('SELECT id, pw_hash FROM users WHERE phone = ?').bind(p).first();
    if (exists && exists.pw_hash) return json({ error: 'الرقم ده معمول له حساب قبل كده — سجّل دخول' }, 409, origin);
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await pbkdf2(pass, salt);
    const userId = exists ? exists.id : 'u_' + randHex(8);
    if (exists) {
      await env.DB.prepare('UPDATE users SET name = ?, pw_hash = ?, pw_salt = ?, pw_iter = ? WHERE id = ?')
        .bind(name, hash, salt, ITER, userId).run();
    } else {
      await env.DB.prepare('INSERT INTO users(id, phone, name, role, pw_hash, pw_salt, pw_iter, created_at) VALUES (?,?,?,?,?,?,?,?)')
        .bind(userId, p, name, 'student', hash, salt, ITER, nowISO()).run();
    }
    await logAttempt(env, p, ip, 1);
    const sess = await issueSession(env, userId, req.headers.get('User-Agent'));
    return json({ ok: true, ...sess, user: { id: userId, phone: p, name, role: 'student', profile_complete: false, google: false } }, 200, origin);
  }

  /* sign in with Google + the account password */
  if (path === '/auth/google' && method === 'POST') {
    const b = await body(req);
    const clientId = await googleClientId(env);
    if (!clientId) return json({ error: 'الدخول بجوجل مش متفعّل لسه', code: 'google_off' }, 400, origin);
    let g;
    try { g = await verifyGoogleIdToken(b.credential, clientId); }
    catch (e) { return json({ error: 'تعذّر التحقق من حساب جوجل — جرب تاني', code: 'bad_google' }, 401, origin); }
    const u = await env.DB.prepare(
      'SELECT id, phone, name, role, pw_hash, pw_salt, pw_iter, profile_complete FROM users WHERE google_sub = ? OR (email IS NOT NULL AND email = ?)'
    ).bind(g.sub, g.email || '').first();
    if (!u) return json({ error: 'مفيش حساب مربوط بجوجل ده — اعمل حساب بالرقم والباسورد الأول واربطه بجوجل من حسابك', code: 'no_account' }, 404, origin);
    if (!u.pw_hash) return json({ error: 'الحساب ده ملوش باسورد — استخدم الدخول بالرقم', code: 'no_password' }, 400, origin);
    const hash = await pbkdf2(String(b.password || ''), u.pw_salt, u.pw_iter || ITER);
    if (!safeEq(hash, u.pw_hash)) {
      await logAttempt(env, u.phone, ip, 0);
      return json({ error: 'الباسورد غلط', code: 'bad_password' }, 401, origin);
    }
    await logAttempt(env, u.phone, ip, 1);
    await env.DB.prepare('UPDATE users SET last_login = ? WHERE id = ?').bind(nowISO(), u.id).run();
    const sess = await issueSession(env, u.id, req.headers.get('User-Agent'));
    return json({ ok: true, ...sess, user: { id: u.id, phone: u.phone, name: u.name, role: u.role, profile_complete: !!u.profile_complete, google: true } }, 200, origin);
  }

  if (path === '/auth/logout' && method === 'POST') {
    const me = await currentUser(env, req);
    if (me) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(me.tokenHash).run();
    return json({ ok: true }, 200, origin);
  }

  const me = await currentUser(env, req);
  if (path === '/me' && method === 'GET') {
    if (!me) return json({ error: 'مش مسجل دخول' }, 401, origin);
    let profile = null;
    try { profile = me.profile ? JSON.parse(me.profile) : null; } catch (e) {}
    return json({ user: { id: me.id, phone: me.phone, name: me.name, role: me.role, email: me.email || '', google: !!me.google_sub, profile, profile_complete: !!me.profile_complete, delete_requested_at: me.delete_requested_at || '' } }, 200, origin);
  }

  /* ---- everything below needs a session ---- */
  if (!me) return json({ error: 'مش مسجل دخول' }, 401, origin);

  /* link this account to a Google account */
  if (path === '/me/link-google' && method === 'POST') {
    const b = await body(req);
    const clientId = await googleClientId(env);
    if (!clientId) return json({ error: 'الربط بجوجل مش متفعّل لسه' }, 400, origin);
    let g;
    try { g = await verifyGoogleIdToken(b.credential, clientId); }
    catch (e) { return json({ error: 'تعذّر التحقق من حساب جوجل' }, 401, origin); }
    const other = await env.DB.prepare('SELECT id FROM users WHERE google_sub = ? AND id <> ?').bind(g.sub, me.id).first();
    if (other) return json({ error: 'حساب جوجل ده مربوط بحساب تاني' }, 409, origin);
    await env.DB.prepare('UPDATE users SET google_sub = ?, email = ? WHERE id = ?').bind(g.sub, g.email || '', me.id).run();
    return json({ ok: true, email: g.email || '' }, 200, origin);
  }

  /* student profile (first time after signup) */
  if (path === '/me/profile' && method === 'POST') {
    const b = await body(req);
    const clean = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 120);
    const profile = {
      address: clean(b.address, 200),
      age: clean(b.age, 3),
      year: clean(b.year, 40),
      track: clean(b.track, 60),
      governorate: clean(b.governorate, 60),
      school: clean(b.school, 120)
    };
    const name = clean(b.name, 80) || me.name;
    if (!profile.year || !profile.track || !profile.governorate) {
      return json({ error: 'السنة والمسار والمحافظة مطلوبين' }, 400, origin);
    }
    await env.DB.prepare('UPDATE users SET name = ?, profile = ?, profile_complete = 1 WHERE id = ?')
      .bind(name, JSON.stringify(profile), me.id).run();
    return json({ ok: true, user: { id: me.id, phone: me.phone, name, role: me.role, profile, profile_complete: true, google: !!me.google_sub } }, 200, origin);
  }

  /* account deletion request (student asks, staff executes) */
  if (path === '/me/delete-request' && method === 'POST') {
    await env.DB.prepare('UPDATE users SET delete_requested_at = ? WHERE id = ?').bind(nowISO(), me.id).run();
    return json({ ok: true, delete_requested_at: nowISO() }, 200, origin);
  }
  if (path === '/me/delete-request' && method === 'DELETE') {
    await env.DB.prepare('UPDATE users SET delete_requested_at = NULL WHERE id = ?').bind(me.id).run();
    return json({ ok: true }, 200, origin);
  }

  /* account deletion request (student asks, staff executes) */
  if (path === '/me/delete-request' && method === 'POST') {
    await env.DB.prepare('UPDATE users SET delete_requested_at = ? WHERE id = ?').bind(nowISO(), me.id).run();
    return json({ ok: true, delete_requested_at: nowISO() }, 200, origin);
  }
  if (path === '/me/delete-request' && method === 'DELETE') {
    await env.DB.prepare('UPDATE users SET delete_requested_at = NULL WHERE id = ?').bind(me.id).run();
    return json({ ok: true }, 200, origin);
  }

  const isStaff = me.role === 'admin' || me.role === 'teacher';
  const isAdmin = me.role === 'admin';

  /* admin: delete a student account and all of its data */
  if (path.indexOf('/students/') === 0 && path.slice(-7) === '/delete' && method === 'POST') {
    if (!isAdmin) return json({ error: 'مش مسموح' }, 403, origin);
    const uid = decodeURIComponent(path.slice('/students/'.length, -'/delete'.length));
    if (!uid) return json({ error: 'معرّف الطالب مطلوب' }, 400, origin);
    if (uid === me.id) return json({ error: 'مش ممكن تمسح حسابك انت' }, 400, origin);
    await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare('DELETE FROM progress WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare('DELETE FROM activations WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare('DELETE FROM notes WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare('DELETE FROM community_posts WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare('DELETE FROM message_reads WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare('DELETE FROM community_posts WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare('DELETE FROM notes WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare("DELETE FROM users WHERE id = ? AND role = 'student'").bind(uid).run();
    return json({ ok: true }, 200, origin);
  }

  /* admin: delete a student account and all of its data */
  if (path.indexOf('/students/') === 0 && path.slice(-7) === '/delete' && method === 'POST') {
    if (!isAdmin) return json({ error: 'مش مسموح' }, 403, origin);
    const uid = decodeURIComponent(path.slice('/students/'.length, -'/delete'.length));
    if (!uid) return json({ error: 'معرّف الطالب مطلوب' }, 400, origin);
    if (uid === me.id) return json({ error: 'مش ممكن تمسح حسابك انت' }, 400, origin);
    await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare('DELETE FROM progress WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare('DELETE FROM activations WHERE user_id = ?').bind(uid).run();
    await env.DB.prepare("DELETE FROM users WHERE id = ? AND role = 'student'").bind(uid).run();
    return json({ ok: true }, 200, origin);
  }

  /* community (server-backed) — كل كورس ليه مجتمعه، وكل بوست ليه ردود */
  if (path === '/community' && method === 'GET') {
    const course = String(url.searchParams.get('course') || 'general').slice(0, 60) || 'general';
    const r = await env.DB.prepare(
      'SELECT id, user_id, name, text, created_at, course_id, parent_id FROM community_posts WHERE course_id = ? ORDER BY created_at DESC LIMIT 200'
    ).bind(course).all();
    const rows = r.results || [];
    const posts = rows.filter(function (x) { return !x.parent_id; });
    const replies = rows.filter(function (x) { return !!x.parent_id; });
    const out = posts.map(function (p) {
      return Object.assign({}, p, { replies: replies.filter(function (x) { return x.parent_id === p.id; }).reverse() });
    });
    return json({ posts: out, course: course }, 200, origin);
  }
  if (path === '/community' && method === 'POST') {
    const b = await body(req);
    const text = String(b.text || '').trim().slice(0, 1200);
    const course = String(b.courseId || 'general').slice(0, 60) || 'general';
    const parent = String(b.parentId || '').slice(0, 40);
    if (!text) return json({ error: 'اكتب حاجة الأول' }, 400, origin);
    if (parent) {
      const par = await env.DB.prepare('SELECT id, course_id FROM community_posts WHERE id = ?').bind(parent).first();
      if (!par) return json({ error: 'البوست اللي بترد عليه مش موجود' }, 404, origin);
    }
    const id = 'cp_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    const ts = nowISO();
    await env.DB.prepare('INSERT INTO community_posts(id, user_id, name, text, created_at, course_id, parent_id) VALUES (?,?,?,?,?,?,?)')
      .bind(id, me.id, me.name || 'طالب', text, ts, course, parent).run();
    return json({ ok: true, post: { id: id, user_id: me.id, name: me.name || 'طالب', text: text, created_at: ts, course_id: course, parent_id: parent } }, 200, origin);
  }
  if (path.indexOf('/community/') === 0 && method === 'DELETE') {
    const id = decodeURIComponent(path.slice('/community/'.length));
    const row = await env.DB.prepare('SELECT user_id FROM community_posts WHERE id = ?').bind(id).first();
    if (!row) return json({ error: 'مفيش المشاركة دي' }, 404, origin);
    if (row.user_id !== me.id && !isAdmin) return json({ error: 'مش مسموح' }, 403, origin);
    await env.DB.prepare('DELETE FROM community_posts WHERE id = ?').bind(id).run();
    return json({ ok: true }, 200, origin);
  }

  /* ---------- messages: الأدمن بيبعت، الطالب بيشوف اللي يخصه ---------- */
  if (path === '/messages' && method === 'GET') {
    const grade = gradeOf(me);
    const r = await env.DB.prepare(
      `SELECT m.id, m.title, m.body, m.from_name, m.audience, m.audience_key, m.created_at,
              (SELECT r.read_at FROM message_reads r WHERE r.message_id = m.id AND r.user_id = ?) AS read_at
         FROM messages m
        WHERE m.audience = 'all'
           OR (m.audience = 'user'  AND m.audience_key = ?)
           OR (m.audience = 'grade' AND m.audience_key = ?)
        ORDER BY m.created_at DESC LIMIT 100`
    ).bind(me.id, me.id, grade).all();
    const list = r.results || [];
    return json({ messages: list, unread: list.filter(function (x) { return !x.read_at; }).length, grade: grade }, 200, origin);
  }
  if (path === '/messages/read' && method === 'POST') {
    const b = await body(req);
    const id = String(b.id || '');
    if (!id) return json({ error: 'id مطلوب' }, 400, origin);
    await env.DB.prepare('INSERT OR IGNORE INTO message_reads(message_id, user_id, read_at) VALUES (?,?,?)').bind(id, me.id, nowISO()).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === '/admin/messages' && method === 'GET') {
    if (!isStaff) return json({ error: 'مش مسموح' }, 403, origin);
    const r = await env.DB.prepare(
      `SELECT m.id, m.title, m.body, m.audience, m.audience_key, m.from_name, m.created_at,
              (SELECT COUNT(*) FROM message_reads x WHERE x.message_id = m.id) AS reads
         FROM messages m ORDER BY m.created_at DESC LIMIT 100`
    ).all();
    return json({ messages: r.results || [] }, 200, origin);
  }
  if (path === '/admin/messages' && method === 'POST') {
    if (!isStaff) return json({ error: 'مش مسموح' }, 403, origin);
    const b = await body(req);
    const title = String(b.title || '').trim().slice(0, 120);
    const text = String(b.body || '').trim().slice(0, 4000);
    const audience = ['all', 'grade', 'user'].indexOf(b.audience) > -1 ? b.audience : 'all';
    const key = String(b.audienceKey || '').trim().slice(0, 120);
    if (!text) return json({ error: 'اكتب نص الرسالة' }, 400, origin);
    if (audience === 'grade' && !key) return json({ error: 'اختار السنة الدراسية' }, 400, origin);
    if (audience === 'user' && !key) return json({ error: 'اختار الطالب' }, 400, origin);
    const id = 'msg_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    const ts = nowISO();
    await env.DB.prepare('INSERT INTO messages(id, title, body, from_id, from_name, audience, audience_key, created_at) VALUES (?,?,?,?,?,?,?,?)')
      .bind(id, title, text, me.id, me.name || 'إدارة E.RS', audience, audience === 'all' ? '' : key, ts).run();
    let recipients = 0;
    if (audience === 'all') {
      const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'student'").first();
      recipients = c ? c.n : 0;
    } else if (audience === 'grade') {
      const all = await env.DB.prepare("SELECT profile FROM users WHERE role = 'student'").all();
      recipients = (all.results || []).filter(function (u) {
        try { return (JSON.parse(u.profile || '{}') || {}).year === key; } catch (e) { return false; }
      }).length;
    } else {
      recipients = 1;
    }
    return json({ ok: true, id: id, recipients: recipients }, 200, origin);
  }

  /* notes (server-backed, per student) */
  if (path === '/notes' && method === 'GET') {
    const r = await env.DB.prepare('SELECT id, title, tag, body, created_at FROM notes WHERE user_id = ? ORDER BY created_at DESC LIMIT 200').bind(me.id).all();
    return json({ notes: r.results || [] }, 200, origin);
  }
  if (path === '/notes' && method === 'POST') {
    const b = await body(req);
    const title = String(b.title || '').trim().slice(0, 120);
    if (!title) return json({ error: 'اكتب عنوان للمذكرة' }, 400, origin);
    const id = 'nt_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    await env.DB.prepare('INSERT INTO notes(id, user_id, title, tag, body, created_at) VALUES (?,?,?,?,?,?)')
      .bind(id, me.id, title, String(b.tag || '').slice(0, 60), String(b.body || '').slice(0, 4000), nowISO()).run();
    return json({ ok: true, note: { id: id, title: title, tag: String(b.tag || ''), body: String(b.body || ''), created_at: nowISO() } }, 200, origin);
  }
  if (path.indexOf('/notes/') === 0 && method === 'DELETE') {
    const id = decodeURIComponent(path.slice('/notes/'.length));
    await env.DB.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').bind(id, me.id).run();
    return json({ ok: true }, 200, origin);
  }

  /* codes */
  if (path === '/codes' && method === 'GET') {
    if (!isAdmin) return json({ error: 'مش مسموح' }, 403, origin);
    const r = await env.DB.prepare('SELECT * FROM codes ORDER BY created_at DESC').all();
    return json({ codes: r.results || [] }, 200, origin);
  }
  if (path === '/codes' && method === 'POST') {
    if (!isAdmin) return json({ error: 'مش مسموح' }, 403, origin);
    const b = await body(req);
    let code = String(b.code || '').trim().toUpperCase();
    if (!code) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let s = '';
      const rnd = crypto.getRandomValues(new Uint8Array(8));
      for (const x of rnd) s += chars[x % chars.length];
      code = 'ERS-' + s;
    }
    const exists = await env.DB.prepare('SELECT code FROM codes WHERE code = ?').bind(code).first();
    if (exists) return json({ error: 'الكود موجود بالفعل' }, 409, origin);
    await env.DB.prepare('INSERT INTO codes(code, type, days, note, used, created_at, created_by) VALUES (?,?,?,?,0,?,?)')
      .bind(code, String(b.type || 'عادي'), Number(b.days || 0), String(b.note || ''), nowISO(), me.id).run();
    const row = await env.DB.prepare('SELECT * FROM codes WHERE code = ?').bind(code).first();
    return json({ ok: true, code: row }, 200, origin);
  }
  if (path.startsWith('/codes/') && method === 'DELETE') {
    if (!isAdmin) return json({ error: 'مش مسموح' }, 403, origin);
    const code = decodeURIComponent(path.slice('/codes/'.length));
    await env.DB.prepare('DELETE FROM codes WHERE code = ?').bind(code).run();
    return json({ ok: true }, 200, origin);
  }

  /* activate a code (any signed-in user) */
  if (path === '/activate' && method === 'POST') {
    const b = await body(req);
    const code = String(b.code || '').trim().toUpperCase();
    if (!code) return json({ error: 'ادخل الكود الأول' }, 400, origin);
    const row = await env.DB.prepare('SELECT * FROM codes WHERE code = ?').bind(code).first();
    if (!row) return json({ error: 'الكود مش موجود — كلّم الدعم' }, 404, origin);
    if (row.used) return json({ error: 'الكود ده مستخدم قبل كده' }, 409, origin);
    const usedAt = nowISO();
    const upd = await env.DB.prepare('UPDATE codes SET used = 1, used_by = ?, used_at = ? WHERE code = ? AND used = 0')
      .bind(me.name || me.phone, usedAt, code).run();
    if (!upd.meta || upd.meta.changes === 0) return json({ error: 'الكود ده مستخدم قبل كده' }, 409, origin);
    const expires = row.days ? new Date(Date.now() + row.days * 86400000).toISOString().slice(0, 10) : null;
    await env.DB.prepare('INSERT INTO activations(user_id, code, type, days, activated_at, expires_at) VALUES (?,?,?,?,?,?)')
      .bind(me.id, code, row.type, row.days, usedAt, expires).run();
    return json({ ok: true, activation: { code, type: row.type, days: row.days, at: usedAt.slice(0, 10), expires } }, 200, origin);
  }
  if (path === '/activations' && method === 'GET') {
    const r = await env.DB.prepare('SELECT * FROM activations WHERE user_id = ? ORDER BY activated_at DESC').bind(me.id).all();
    return json({ activations: r.results || [] }, 200, origin);
  }

  /* students list for the staff dashboard */
  if (path === '/students' && method === 'GET') {
    if (!isStaff) return json({ error: 'مش مسموح' }, 403, origin);
    const r = await env.DB.prepare(
      `SELECT u.id, u.phone, u.name, u.profile, u.profile_complete, u.created_at, u.last_login, u.delete_requested_at,
              (SELECT COUNT(*) FROM progress p WHERE p.user_id = u.id) AS done
         FROM users u WHERE u.role = 'student' ORDER BY u.created_at DESC`
    ).all();
    const students = (r.results || []).map(function (x) {
      let pr = null;
      try { pr = x.profile ? JSON.parse(x.profile) : null; } catch (e) {}
      return { id: x.id, name: x.name, phone: x.phone, done: x.done, created_at: x.created_at, last_login: x.last_login, profile: pr, delete_requested_at: x.delete_requested_at || '' };
    });
    return json({ students: students }, 200, origin);
  }

  /* progress */
  if (path === '/progress' && method === 'GET') {
    const r = await env.DB.prepare('SELECT lesson_key, done_at FROM progress WHERE user_id = ?').bind(me.id).all();
    return json({ progress: r.results || [] }, 200, origin);
  }
  if (path === '/progress' && method === 'POST') {
    const b = await body(req);
    const key = String(b.lessonKey || '').trim();
    if (!key) return json({ error: 'lessonKey مطلوب' }, 400, origin);
    await env.DB.prepare('INSERT OR IGNORE INTO progress(user_id, lesson_key, done_at) VALUES (?,?,?)')
      .bind(me.id, key, nowISO()).run();
    return json({ ok: true }, 200, origin);
  }

  /* notes */
  if (path === '/notes' && method === 'GET') {
    const r = await env.DB.prepare('SELECT * FROM notes WHERE user_id = ? ORDER BY created_at DESC').bind(me.id).all();
    return json({ notes: r.results || [] }, 200, origin);
  }
  if (path === '/notes' && method === 'POST') {
    const b = await body(req);
    const id = 'n_' + randHex(6);
    await env.DB.prepare('INSERT INTO notes(id, user_id, title, tag, body, created_at) VALUES (?,?,?,?,?,?)')
      .bind(id, me.id, String(b.title || ''), String(b.tag || ''), String(b.body || ''), nowISO()).run();
    return json({ ok: true, id }, 200, origin);
  }

  /* settings (admin) */
  if (path === '/settings' && method === 'GET') {
    const r = await env.DB.prepare('SELECT key, value FROM settings').all();
    const out = {};
    (r.results || []).forEach((x) => { out[x.key] = x.value; });
    return json({ settings: out }, 200, origin);
  }
  if (path === '/settings' && method === 'POST') {
    if (!isAdmin) return json({ error: 'مش مسموح' }, 403, origin);
    const b = await body(req);
    for (const [k, v] of Object.entries(b || {})) {
      await env.DB.prepare('INSERT INTO settings(key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
        .bind(String(k), String(v)).run();
    }
    return json({ ok: true }, 200, origin);
  }

  /* lesson edits (staff) */
  if (path === '/lesson-edits' && method === 'GET') {
    const r = await env.DB.prepare('SELECT * FROM lesson_edits').all();
    return json({ edits: r.results || [] }, 200, origin);
  }
  if (path === '/lesson-edits' && method === 'POST') {
    if (!isStaff) return json({ error: 'مش مسموح' }, 403, origin);
    const b = await body(req);
    const courseId = String(b.courseId || ''), lessonId = String(b.lessonId || '');
    if (!courseId || !lessonId) return json({ error: 'courseId و lessonId مطلوبين' }, 400, origin);
    await env.DB.prepare(
      `INSERT INTO lesson_edits(course_id, lesson_id, title, dur, description, updated_at, updated_by)
       VALUES (?,?,?,?,?,?,?)
       ON CONFLICT(course_id, lesson_id) DO UPDATE SET
         title = excluded.title, dur = excluded.dur, description = excluded.description,
         updated_at = excluded.updated_at, updated_by = excluded.updated_by`
    ).bind(courseId, lessonId, String(b.title || ''), String(b.dur || ''), String(b.description || ''), nowISO(), me.id).run();
    return json({ ok: true }, 200, origin);
  }

  /* one-shot migration of whatever lived in the browser */
  if (path === '/migrate' && method === 'POST') {
    const b = await body(req);
    const done = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind('migrated:' + me.id).first();
    if (done) return json({ ok: true, alreadyDone: true }, 200, origin);
    let codes = 0, prog = 0, notes = 0;
    for (const c of (b.codes || [])) {
      if (!c || !c.code) continue;
      const r = await env.DB.prepare('INSERT OR IGNORE INTO codes(code, type, days, note, used, used_by, used_at, created_at, created_by) VALUES (?,?,?,?,?,?,?,?,?)')
        .bind(String(c.code).toUpperCase(), String(c.type || 'عادي'), Number(c.days || 0), String(c.note || ''),
          c.used ? 1 : 0, c.usedBy || null, c.usedAt || null, c.created || nowISO(), me.id).run();
      if (r.meta && r.meta.changes) codes++;
    }
    for (const k of (b.progress || [])) {
      const r = await env.DB.prepare('INSERT OR IGNORE INTO progress(user_id, lesson_key, done_at) VALUES (?,?,?)')
        .bind(me.id, String(k), nowISO()).run();
      if (r.meta && r.meta.changes) prog++;
    }
    for (const n of (b.notes || [])) {
      const r = await env.DB.prepare('INSERT INTO notes(id, user_id, title, tag, body, created_at) VALUES (?,?,?,?,?,?)')
        .bind('n_' + randHex(6), me.id, String(n.title || ''), String(n.tag || ''), String(n.body || ''), nowISO()).run();
      if (r.meta && r.meta.changes) notes++;
    }
    await env.DB.prepare('INSERT OR REPLACE INTO settings(key, value) VALUES (?,?)').bind('migrated:' + me.id, nowISO()).run();
    return json({ ok: true, migrated: { codes, progress: prog, notes } }, 200, origin);
  }

  return json({ error: 'not found' }, 404, origin);
}

export default {
  async fetch(req, env) {
    try {
      return await handle(req, env);
    } catch (e) {
      return json({ error: 'server error', detail: String(e && e.message || e) }, 500, req.headers.get('Origin') || '');
    }
  }
};
