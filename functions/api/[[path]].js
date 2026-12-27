/* bug platform API — Cloudflare Worker + D1
   Accounts, sessions, activation codes, progress, notes, settings, lesson edits.
   No plaintext passwords ever stored: PBKDF2-SHA256 (210k) + per-user salt. */

const ALLOWED = {
  '+201099058532': { role: 'admin', name: 'عبدالهادي' },
  '+201204558556': { role: 'teacher', name: 'رحمة سامح' }
};
const ALLOWED_ORIGINS = [
  'https://bug-1vi.pages.dev',
  'http://localhost:8000',
  'http://127.0.0.1:8000'
];
const SCHEMA_SQL = "-- bug platform — D1 schema\nPRAGMA foreign_keys = ON;\n\nCREATE TABLE IF NOT EXISTS users (\n  id          TEXT PRIMARY KEY,\n  phone       TEXT NOT NULL UNIQUE,          -- E.164, e.g. +201554336448\n  name        TEXT NOT NULL DEFAULT '',\n  role        TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin','teacher','student')),\n  pw_hash     TEXT,                           -- PBKDF2-SHA256, base64\n  pw_salt     TEXT,\n  pw_iter     INTEGER,\n  created_at  TEXT NOT NULL,\n  last_login  TEXT\n);\n\nCREATE TABLE IF NOT EXISTS sessions (\n  token_hash  TEXT PRIMARY KEY,               -- sha256(token)\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  created_at  TEXT NOT NULL,\n  expires_at  TEXT NOT NULL,\n  ua          TEXT\n);\nCREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);\n\nCREATE TABLE IF NOT EXISTS login_attempts (\n  id          INTEGER PRIMARY KEY AUTOINCREMENT,\n  phone       TEXT NOT NULL,\n  ip          TEXT NOT NULL DEFAULT '',\n  ok          INTEGER NOT NULL DEFAULT 0,\n  ts          TEXT NOT NULL\n);\nCREATE INDEX IF NOT EXISTS idx_attempts_phone_ts ON login_attempts(phone, ts);\n\nCREATE TABLE IF NOT EXISTS codes (\n  code        TEXT PRIMARY KEY,\n  type        TEXT NOT NULL DEFAULT 'عادي',\n  days        INTEGER NOT NULL DEFAULT 0,\n  note        TEXT NOT NULL DEFAULT '',\n  used        INTEGER NOT NULL DEFAULT 0,\n  used_by     TEXT,\n  used_at     TEXT,\n  created_at  TEXT NOT NULL,\n  created_by  TEXT\n);\n\nCREATE TABLE IF NOT EXISTS activations (\n  id          INTEGER PRIMARY KEY AUTOINCREMENT,\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  code        TEXT NOT NULL,\n  type        TEXT NOT NULL,\n  days        INTEGER NOT NULL DEFAULT 0,\n  activated_at TEXT NOT NULL,\n  expires_at  TEXT\n);\n\nCREATE TABLE IF NOT EXISTS progress (\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  lesson_key  TEXT NOT NULL,\n  done_at     TEXT NOT NULL,\n  PRIMARY KEY (user_id, lesson_key)\n);\n\nCREATE TABLE IF NOT EXISTS notes (\n  id          TEXT PRIMARY KEY,\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  title       TEXT NOT NULL DEFAULT '',\n  tag         TEXT NOT NULL DEFAULT '',\n  body        TEXT NOT NULL DEFAULT '',\n  created_at  TEXT NOT NULL\n);\nCREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);\n\nCREATE TABLE IF NOT EXISTS settings (\n  key         TEXT PRIMARY KEY,\n  value       TEXT NOT NULL\n);\n\nCREATE TABLE IF NOT EXISTS lesson_edits (\n  course_id   TEXT NOT NULL,\n  lesson_id   TEXT NOT NULL,\n  title       TEXT,\n  dur         TEXT,\n  description TEXT,\n  updated_at  TEXT NOT NULL,\n  updated_by  TEXT,\n  PRIMARY KEY (course_id, lesson_id)\n);\n\nINSERT OR IGNORE INTO settings(key, value) VALUES\n  ('site_name', 'bug'),\n  ('support_email', 'hello@bug.academy'),\n  ('support_phone', '+201554336448'),\n  ('notify_on_publish', '1');\n";
const SESSION_DAYS = 30;
const MAX_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MIN = 15;
const ITER = 210000;

/* ---------- helpers ---------- */
const enc = new TextEncoder();

function cors(origin) {
  const ok = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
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
    `SELECT s.token_hash, s.expires_at, u.id, u.phone, u.name, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`
  ).bind(th).first();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(th).run();
    return null;
  }
  return { id: row.id, phone: row.phone, name: row.name, role: row.role, tokenHash: th };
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

  if (path === '/auth/logout' && method === 'POST') {
    const me = await currentUser(env, req);
    if (me) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(me.tokenHash).run();
    return json({ ok: true }, 200, origin);
  }

  const me = await currentUser(env, req);
  if (path === '/me' && method === 'GET') {
    if (!me) return json({ error: 'مش مسجل دخول' }, 401, origin);
    return json({ user: { id: me.id, phone: me.phone, name: me.name, role: me.role } }, 200, origin);
  }

  /* ---- everything below needs a session ---- */
  if (!me) return json({ error: 'مش مسجل دخول' }, 401, origin);

  const isStaff = me.role === 'admin' || me.role === 'teacher';
  const isAdmin = me.role === 'admin';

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
      code = 'BUG-' + s;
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

const _worker = {
  async fetch(req, env) {
    try {
      return await handle(req, env);
    } catch (e) {
      return json({ error: 'server error', detail: String(e && e.message || e) }, 500, req.headers.get('Origin') || '');
    }
  }
};


export const onRequest = (ctx) => _worker.fetch(ctx.request, ctx.env);
