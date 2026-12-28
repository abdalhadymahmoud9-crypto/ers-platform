import { handleAssistant } from "./assistant.js";

var ALLOWED = {
  "+201099058532": { role: "admin", name: "\u0639\u0628\u062F\u0627\u0644\u0647\u0627\u062F\u064A" },
  "+201204558556": { role: "teacher", name: "\u0631\u062D\u0645\u0629 \u0633\u0627\u0645\u062D" }
};
var ALLOWED_ORIGINS = [
  "https://e-rs.web.app",
  "https://ers-academy.pages.dev",
  "https://bugacademy.pages.dev",
  "http://localhost:8000",
  "http://127.0.0.1:8000"
];
function allowedOrigin(origin) {
  if (ALLOWED_ORIGINS.indexOf(origin) > -1)
    return origin;
  if (/^https:\/\/e-rs--[a-z0-9-]+\.web\.app$/.test(origin || ""))
    return origin;
  if (/^https:\/\/[a-z0-9-]+\.(bugacademy|ers-academy)\.pages\.dev$/.test(origin || ""))
    return origin;
  if (origin === "https://e-rs.web.app")
    return origin;
  return ALLOWED_ORIGINS[0];
}
var SCHEMA_SQL = "-- bug platform \u2014 D1 schema\nPRAGMA foreign_keys = ON;\n\nCREATE TABLE IF NOT EXISTS users (\n  id          TEXT PRIMARY KEY,\n  phone       TEXT NOT NULL UNIQUE,          -- E.164, e.g. +201099058532\n  name        TEXT NOT NULL DEFAULT '',\n  role        TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin','teacher','student')),\n  pw_hash     TEXT,                           -- PBKDF2-SHA256, base64\n  pw_salt     TEXT,\n  pw_iter     INTEGER,\n  email       TEXT,\n  google_sub  TEXT,\n  profile     TEXT,\n  profile_complete INTEGER NOT NULL DEFAULT 0,\n  created_at  TEXT NOT NULL,\n  last_login  TEXT,\n  google_exempt INTEGER NOT NULL DEFAULT 0\n);\n\nCREATE TABLE IF NOT EXISTS sessions (\n  token_hash  TEXT PRIMARY KEY,               -- sha256(token)\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  created_at  TEXT NOT NULL,\n  expires_at  TEXT NOT NULL,\n  ua          TEXT\n);\nCREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);\n\nCREATE TABLE IF NOT EXISTS login_attempts (\n  id          INTEGER PRIMARY KEY AUTOINCREMENT,\n  phone       TEXT NOT NULL,\n  ip          TEXT NOT NULL DEFAULT '',\n  ok          INTEGER NOT NULL DEFAULT 0,\n  ts          TEXT NOT NULL\n);\nCREATE INDEX IF NOT EXISTS idx_attempts_phone_ts ON login_attempts(phone, ts);\n\nCREATE TABLE IF NOT EXISTS codes (\n  code        TEXT PRIMARY KEY,\n  type        TEXT NOT NULL DEFAULT '\u0639\u0627\u062F\u064A',\n  days        INTEGER NOT NULL DEFAULT 0,\n  note        TEXT NOT NULL DEFAULT '',\n  used        INTEGER NOT NULL DEFAULT 0,\n  used_by     TEXT,\n  used_at     TEXT,\n  created_at  TEXT NOT NULL,\n  created_by  TEXT\n);\n\nCREATE TABLE IF NOT EXISTS activations (\n  id          INTEGER PRIMARY KEY AUTOINCREMENT,\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  code        TEXT NOT NULL,\n  type        TEXT NOT NULL,\n  days        INTEGER NOT NULL DEFAULT 0,\n  activated_at TEXT NOT NULL,\n  expires_at  TEXT\n);\n\nCREATE TABLE IF NOT EXISTS progress (\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  lesson_key  TEXT NOT NULL,\n  done_at     TEXT NOT NULL,\n  PRIMARY KEY (user_id, lesson_key)\n);\n\nCREATE TABLE IF NOT EXISTS notes (\n  id          TEXT PRIMARY KEY,\n  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n  title       TEXT NOT NULL DEFAULT '',\n  tag         TEXT NOT NULL DEFAULT '',\n  body        TEXT NOT NULL DEFAULT '',\n  created_at  TEXT NOT NULL\n);\nCREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id);\n\nCREATE TABLE IF NOT EXISTS settings (\n  key         TEXT PRIMARY KEY,\n  value       TEXT NOT NULL\n);\n\nCREATE TABLE IF NOT EXISTS lesson_edits (\n  course_id   TEXT NOT NULL,\n  lesson_id   TEXT NOT NULL,\n  title       TEXT,\n  dur         TEXT,\n  description TEXT,\n  updated_at  TEXT NOT NULL,\n  updated_by  TEXT,\n  PRIMARY KEY (course_id, lesson_id)\n);\n\nCREATE TABLE IF NOT EXISTS lessons (\n  course_id   TEXT NOT NULL,\n  lesson_id   TEXT NOT NULL,\n  unit_id     TEXT NOT NULL DEFAULT 'u1',\n  title       TEXT NOT NULL DEFAULT '',\n  dur         TEXT NOT NULL DEFAULT '',\n  summary     TEXT NOT NULL DEFAULT '',\n  body        TEXT NOT NULL DEFAULT '',\n  code        TEXT NOT NULL DEFAULT '',\n  homework    TEXT NOT NULL DEFAULT '',\n  video       TEXT NOT NULL DEFAULT '',\n  position    INTEGER NOT NULL DEFAULT 0,\n  published   INTEGER NOT NULL DEFAULT 1,\n  created_at  TEXT NOT NULL,\n  updated_at  TEXT NOT NULL,\n  updated_by  TEXT,\n  PRIMARY KEY (course_id, lesson_id)\n);\nCREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id, position);\n\nINSERT OR IGNORE INTO settings(key, value) VALUES\n  ('site_name', 'E.RS'),\n  ('support_email', 'abdalhadymahmoud9@gmail.com'),\n  ('support_phone', '+201099058532'),\n  ('notify_on_publish', '1');\n";
var SESSION_DAYS = 30;
var MAX_ATTEMPTS = 5;
var ATTEMPT_WINDOW_MIN = 15;
var ITER = 1e5;
/* المسار ثابت لكل الطلبة — السيرفر هو اللي بيحطه، ومفيش أي طريقة لتغييره من العميل */
var STUDENT_TRACK = "\u0647\u0646\u062f\u0633\u0629 \u0648\u0628\u0631\u0645\u062c\u0629";
function b64urlToBytes(str) {
  const s = String(str).replace(/-/g, "+").replace(/_/g, "/");
  const pad = s.length % 4 ? "=".repeat(4 - s.length % 4) : "";
  const bin = atob(s + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++)
    out[i] = bin.charCodeAt(i);
  return out;
}
function b64urlJson(str) {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(str)));
}
async function googleClientId(env) {
  const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'google_client_id'").first();
  return row ? row.value : "";
}
async function verifyGoogleIdToken(idToken, clientId) {
  const parts = String(idToken || "").split(".");
  if (parts.length !== 3)
    throw new Error("bad token");
  const header = b64urlJson(parts[0]);
  const payload = b64urlJson(parts[1]);
  if (header.alg !== "RS256")
    throw new Error("bad alg");
  const res = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  const jwks = await res.json();
  const jwk = (jwks.keys || []).filter((k) => k.kid === header.kid)[0];
  if (!jwk)
    throw new Error("no key");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  if (!ok)
    throw new Error("bad signature");
  if (payload.aud !== clientId)
    throw new Error("bad audience");
  if (payload.iss !== "accounts.google.com" && payload.iss !== "https://accounts.google.com")
    throw new Error("bad issuer");
  if (!payload.exp || payload.exp * 1e3 < Date.now())
    throw new Error("expired");
  if (!payload.email_verified)
    throw new Error("email not verified");
  return payload;
}
var enc = new TextEncoder();
function cors(origin) {
  const ok = allowedOrigin(origin);
  return {
    "Access-Control-Allow-Origin": ok,
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
function json(data, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(origin) }
  });
}
function nowISO() {
  return new Date().toISOString();
}
function b64(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}
function unB64(s) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
function randHex(n = 32) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/* باسورد مؤقت مقروء — بيتعرض للأدمن مرة واحدة بس، والطالب بيغيّره أول دخول */
function tempPassword() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = crypto.getRandomValues(new Uint8Array(10));
  let out = "";
  for (let i = 0; i < b.length; i++) out += A[b[i] % A.length];
  return out.slice(0, 5) + "-" + out.slice(5);
}
async function sha256(s) {
  return b64(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}
async function pbkdf2(password, saltB64, iter = ITER) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: unB64(saltB64), iterations: iter, hash: "SHA-256" },
    key,
    256
  );
  return b64(bits);
}
function normPhone(raw) {
  let p = String(raw || "").replace(/[^\d+]/g, "");
  if (p.startsWith("00"))
    p = "+" + p.slice(2);
  if (p.startsWith("0") && p.length === 11)
    p = "+20" + p.slice(1);
  if (!p.startsWith("+") && p.length === 12 && p.startsWith("20"))
    p = "+" + p;
  return p;
}
function validPhone(p) {
  return /^\+[1-9]\d{9,14}$/.test(p);
}
function safeEq(a, b) {
  const x = String(a), y = String(b);
  if (x.length !== y.length)
    return false;
  let d = 0;
  for (let i = 0; i < x.length; i++)
    d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}
async function body(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}
async function currentUser(env, req) {
  const h = req.headers.get("Authorization") || "";
  const m = h.match(/^Bearer\s+(.+)$/i);
  if (!m)
    return null;
  const th = await sha256(m[1]);
  const row = await env.DB.prepare(
    `SELECT s.token_hash, s.expires_at, u.id, u.phone, u.name, u.role,
            u.email, u.google_sub, u.google_exempt, u.profile, u.profile_complete, u.delete_requested_at, u.must_change_pw
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`
  ).bind(th).first();
  if (!row)
    return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(th).run();
    return null;
  }
  return {
    id: row.id,
    phone: row.phone,
    name: row.name,
    role: row.role,
    tokenHash: th,
    profile: row.profile || "",
    profile_complete: !!row.profile_complete,
    must_change_pw: !!row.must_change_pw,
    email: row.email || "",
    google_sub: row.google_sub || "",
    google_exempt: !!row.google_exempt,
    delete_requested_at: row.delete_requested_at || ""
  };
}
function gradeOf(user) {
  try {
    const p = user && user.profile ? typeof user.profile === "string" ? JSON.parse(user.profile) : user.profile : null;
    return p && p.year ? String(p.year) : "";
  } catch (e) {
    return "";
  }
}
async function recentFails(env, phone) {
  const since = new Date(Date.now() - ATTEMPT_WINDOW_MIN * 6e4).toISOString();
  const r = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM login_attempts WHERE phone = ? AND ok = 0 AND ts > ?"
  ).bind(phone, since).first();
  return r ? r.n : 0;
}
async function logAttempt(env, phone, ip, ok) {
  await env.DB.prepare("INSERT INTO login_attempts(phone, ip, ok, ts) VALUES (?,?,?,?)").bind(phone, ip || "", ok ? 1 : 0, nowISO()).run();
  await env.DB.prepare("DELETE FROM login_attempts WHERE ts < ?").bind(new Date(Date.now() - 7 * 864e5).toISOString()).run();
}
async function issueSession(env, userId, ua) {
  const token = randHex(32);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await env.DB.prepare("INSERT INTO sessions(token_hash, user_id, created_at, expires_at, ua) VALUES (?,?,?,?,?)").bind(await sha256(token), userId, nowISO(), expires, (ua || "").slice(0, 200)).run();
  return { token, expires };
}
async function handle(req, env) {
  const origin = req.headers.get("Origin") || "";
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const ip = req.headers.get("CF-Connecting-IP") || "";
  const method = req.method;
  if (method === "OPTIONS")
    return new Response(null, { status: 204, headers: cors(origin) });
  /* سلمى — المساعدة التفاعلية */
  if (path === "/assistant" || path === "/assistant/health")
    return handleAssistant(req, env, origin);
  if (path === "/bootstrap" && method === "POST") {
    /* مش مفتوح للعامة: لازم توكن في الهيدر يطابق env.BOOTSTRAP_TOKEN */
    const bootTok = req.headers.get("x-bootstrap-token") || "";
    if (!env.BOOTSTRAP_TOKEN || bootTok !== env.BOOTSTRAP_TOKEN)
      return json({ error: "\u063a\u064a\u0631 \u0645\u0633\u0645\u0648\u062d" }, 403, origin);
    try {
      const probe = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='users'").first();
      if (probe)
        return json({ ok: true, already: true }, 200, origin);
    } catch (e) {
    }
    const sql = SCHEMA_SQL;
    if (typeof env.DB.exec === "function") {
      await env.DB.exec(sql);
    } else {
      for (const stmt of sql.split(";").map((x) => x.trim()).filter(Boolean)) {
        await env.DB.prepare(stmt).run();
      }
    }
    const t = await env.DB.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table'").first();
    return json({ ok: true, tables: t ? t.n : 0 }, 200, origin);
  }
  if (path === "/config" && method === "GET") {
    return json({ googleClientId: await googleClientId(env) }, 200, origin);
  }

  /* بيانات التواصل العامة — مفيش أي أسرار هنا */
  if (path === "/public-info" && method === "GET") {
    const r = await env.DB.prepare("SELECT key, value FROM settings WHERE key IN ('site_name','public_email','public_phone')").all();
    const out = { site_name: "E.RS", contact_email: "", contact_phone: "" };
    (r.results || []).forEach((x) => {
      if (x.key === "site_name") out.site_name = x.value || "E.RS";
      if (x.key === "public_email") out.contact_email = x.value || "";
      if (x.key === "public_phone") out.contact_phone = x.value || "";
    });
    return json(out, 200, origin);
  }
  if (path === "/" || path === "/health") {
    /* مفيش أرقام ولا إحصائيات للعامة — بس إن الخدمة شغالة */
    return json({ ok: true, service: "e-rs-api" }, 200, origin);
  }
  if (path === "/auth/status" && method === "POST") {
    const { phone } = await body(req);
    const p = normPhone(phone);
    /* الاسم والدور ميتنقلوش قبل تسجيل الدخول: الواجهة بتاخدهم من /me أو من رد /auth/login */
    const u = await env.DB.prepare("SELECT pw_hash FROM users WHERE phone = ?").bind(p).first();
    /* مسموح = من قائمة الإدارة/المدرسين، أو حساب موجود بالفعل وله باسورد (طلبة كتير) */
    const allowed = !!ALLOWED[p] || !!(u && u.pw_hash);
    return json({ allowed, hasPassword: !!(u && u.pw_hash) }, 200, origin);
  }
  if (path === "/auth/set-password" && method === "POST") {
    const { phone, password, name } = await body(req);
    const p = normPhone(phone);
    if (!ALLOWED[p])
      return json({ error: "\u0627\u0644\u0631\u0642\u0645 \u062F\u0647 \u0645\u0634 \u0645\u0633\u0645\u0648\u062D \u0644\u0647 \u0628\u0627\u0644\u062F\u062E\u0648\u0644" }, 403, origin);
    if (!password || String(password).length < 8)
      return json({ error: "\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u0644\u0627\u0632\u0645 \u0668 \u062D\u0631\u0648\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" }, 400, origin);
    const fails = await recentFails(env, p);
    if (fails >= MAX_ATTEMPTS)
      return json({ error: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0643\u062A\u064A\u0631 \u2014 \u0627\u0633\u062A\u0646\u0649 \u0631\u0628\u0639 \u0633\u0627\u0639\u0629" }, 429, origin);
    const existing = await env.DB.prepare("SELECT id, pw_hash FROM users WHERE phone = ?").bind(p).first();
    if (existing && existing.pw_hash)
      return json({ error: "\u0627\u0644\u0631\u0642\u0645 \u062F\u0647 \u0639\u0644\u064A\u0647 \u0628\u0627\u0633\u0648\u0631\u062F \u0628\u0627\u0644\u0641\u0639\u0644 \u2014 \u0633\u062C\u0651\u0644 \u062F\u062E\u0648\u0644" }, 409, origin);
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await pbkdf2(password, salt);
    let userId = existing ? existing.id : "u_" + randHex(8);
    if (existing) {
      await env.DB.prepare("UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ?, name = COALESCE(NULLIF(?, ''), name) WHERE id = ?").bind(hash, salt, ITER, name || "", userId).run();
    } else {
      await env.DB.prepare("INSERT INTO users(id, phone, name, role, pw_hash, pw_salt, pw_iter, created_at) VALUES (?,?,?,?,?,?,?,?)").bind(userId, p, name || ALLOWED[p].name, ALLOWED[p].role, hash, salt, ITER, nowISO()).run();
    }
    await logAttempt(env, p, ip, 1);
    const s = await issueSession(env, userId, req.headers.get("User-Agent"));
    return json({ ok: true, ...s, user: { id: userId, phone: p, name: name || ALLOWED[p].name, role: ALLOWED[p].role } }, 200, origin);
  }
  if (path === "/auth/login" && method === "POST") {
    const { phone, password } = await body(req);
    const p = normPhone(phone);
    if (!validPhone(p))
      return json({ error: "\u0631\u0642\u0645 \u0627\u0644\u062A\u0644\u064A\u0641\u0648\u0646 \u0645\u0634 \u0635\u062D" }, 400, origin);
    const fails = await recentFails(env, p);
    if (fails >= MAX_ATTEMPTS)
      return json({ error: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u062F\u062E\u0648\u0644 \u0643\u062A\u064A\u0631 \u2014 \u0627\u0633\u062A\u0646\u0649 \u0631\u0628\u0639 \u0633\u0627\u0639\u0629 \u0648\u062C\u0631\u0628 \u062A\u0627\u0646\u064A", retryAfterMin: ATTEMPT_WINDOW_MIN }, 429, origin);
    const u = await env.DB.prepare("SELECT id, phone, name, role, pw_hash, pw_salt, pw_iter, must_change_pw FROM users WHERE phone = ?").bind(p).first();
    const generic = { error: "\u0627\u0644\u0631\u0642\u0645 \u0623\u0648 \u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u063A\u0644\u0637" };
    if (!u || !u.pw_hash) {
      await logAttempt(env, p, ip, 0);
      return json(generic, 401, origin);
    }
    const hash = await pbkdf2(password || "", u.pw_salt, u.pw_iter || ITER);
    if (!safeEq(hash, u.pw_hash)) {
      await logAttempt(env, p, ip, 0);
      const left = Math.max(0, MAX_ATTEMPTS - (fails + 1));
      return json({ ...generic, attemptsLeft: left }, 401, origin);
    }
    await logAttempt(env, p, ip, 1);
    await env.DB.prepare("UPDATE users SET last_login = ? WHERE id = ?").bind(nowISO(), u.id).run();
    const s = await issueSession(env, u.id, req.headers.get("User-Agent"));
    return json({ ok: true, ...s, user: { id: u.id, phone: u.phone, name: u.name, role: u.role, must_change_pw: !!u.must_change_pw } }, 200, origin);
  }
  if (path === "/auth/signup" && method === "POST") {
    const b = await body(req);
    const p = normPhone(b.phone);
    const pass = String(b.password || "");
    const name = String(b.name || "").trim();
    if (!validPhone(p))
      return json({ error: "\u0631\u0642\u0645 \u0627\u0644\u062A\u0644\u064A\u0641\u0648\u0646 \u0645\u0634 \u0635\u062D" }, 400, origin);
    if (pass.length < 8)
      return json({ error: "\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u0644\u0627\u0632\u0645 \u0668 \u062D\u0631\u0648\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" }, 400, origin);
    if (name.length < 2)
      return json({ error: "\u0627\u0643\u062A\u0628 \u0627\u0633\u0645\u0643" }, 400, origin);
    const fails = await recentFails(env, p);
    if (fails >= MAX_ATTEMPTS)
      return json({ error: "\u0645\u062D\u0627\u0648\u0644\u0627\u062A \u0643\u062A\u064A\u0631 \u2014 \u0627\u0633\u062A\u0646\u0649 \u0631\u0628\u0639 \u0633\u0627\u0639\u0629" }, 429, origin);
    const exists = await env.DB.prepare("SELECT id, pw_hash FROM users WHERE phone = ?").bind(p).first();
    if (exists && exists.pw_hash)
      return json({ error: "\u0627\u0644\u0631\u0642\u0645 \u062F\u0647 \u0645\u0639\u0645\u0648\u0644 \u0644\u0647 \u062D\u0633\u0627\u0628 \u0642\u0628\u0644 \u0643\u062F\u0647 \u2014 \u0633\u062C\u0651\u0644 \u062F\u062E\u0648\u0644" }, 409, origin);
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await pbkdf2(pass, salt);
    const userId = exists ? exists.id : "u_" + randHex(8);
    if (exists) {
      await env.DB.prepare("UPDATE users SET name = ?, pw_hash = ?, pw_salt = ?, pw_iter = ? WHERE id = ?").bind(name, hash, salt, ITER, userId).run();
    } else {
      await env.DB.prepare("INSERT INTO users(id, phone, name, role, pw_hash, pw_salt, pw_iter, profile, created_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(userId, p, name, "student", hash, salt, ITER, JSON.stringify({ track: STUDENT_TRACK }), nowISO()).run();
    }
    await logAttempt(env, p, ip, 1);
    const sess = await issueSession(env, userId, req.headers.get("User-Agent"));
    return json({ ok: true, ...sess, user: { id: userId, phone: p, name, role: "student", profile: { track: STUDENT_TRACK }, profile_complete: false, google: false } }, 200, origin);
  }
  if (path === "/auth/google" && method === "POST") {
    const b = await body(req);
    const clientId = await googleClientId(env);
    if (!clientId)
      return json({ error: "\u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u062C\u0648\u062C\u0644 \u0645\u0634 \u0645\u062A\u0641\u0639\u0651\u0644 \u0644\u0633\u0647", code: "google_off" }, 400, origin);
    let g;
    try {
      g = await verifyGoogleIdToken(b.credential, clientId);
    } catch (e) {
      return json({ error: "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0633\u0627\u0628 \u062C\u0648\u062C\u0644 \u2014 \u062C\u0631\u0628 \u062A\u0627\u0646\u064A", code: "bad_google" }, 401, origin);
    }
    const u = await env.DB.prepare(
      "SELECT id, phone, name, role, pw_hash, pw_salt, pw_iter, profile_complete FROM users WHERE google_sub = ? OR (email IS NOT NULL AND email = ?)"
    ).bind(g.sub, g.email || "").first();
    if (!u)
      return json({ error: "\u0645\u0641\u064A\u0634 \u062D\u0633\u0627\u0628 \u0645\u0631\u0628\u0648\u0637 \u0628\u062C\u0648\u062C\u0644 \u062F\u0647 \u2014 \u0627\u0639\u0645\u0644 \u062D\u0633\u0627\u0628 \u0628\u0627\u0644\u0631\u0642\u0645 \u0648\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u0627\u0644\u0623\u0648\u0644 \u0648\u0627\u0631\u0628\u0637\u0647 \u0628\u062C\u0648\u062C\u0644 \u0645\u0646 \u062D\u0633\u0627\u0628\u0643", code: "no_account" }, 404, origin);
    if (!u.pw_hash)
      return json({ error: "\u0627\u0644\u062D\u0633\u0627\u0628 \u062F\u0647 \u0645\u0644\u0648\u0634 \u0628\u0627\u0633\u0648\u0631\u062F \u2014 \u0627\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u062F\u062E\u0648\u0644 \u0628\u0627\u0644\u0631\u0642\u0645", code: "no_password" }, 400, origin);
    const hash = await pbkdf2(String(b.password || ""), u.pw_salt, u.pw_iter || ITER);
    if (!safeEq(hash, u.pw_hash)) {
      await logAttempt(env, u.phone, ip, 0);
      return json({ error: "\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u063A\u0644\u0637", code: "bad_password" }, 401, origin);
    }
    await logAttempt(env, u.phone, ip, 1);
    await env.DB.prepare("UPDATE users SET last_login = ? WHERE id = ?").bind(nowISO(), u.id).run();
    const sess = await issueSession(env, u.id, req.headers.get("User-Agent"));
    return json({ ok: true, ...sess, user: { id: u.id, phone: u.phone, name: u.name, role: u.role, profile_complete: !!u.profile_complete, google: true } }, 200, origin);
  }
  if (path === "/auth/logout" && method === "POST") {
    const me2 = await currentUser(env, req);
    if (me2)
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(me2.tokenHash).run();
    return json({ ok: true }, 200, origin);
  }
  const me = await currentUser(env, req);
  if (path === "/me" && method === "GET") {
    if (!me)
      return json({ error: "\u0645\u0634 \u0645\u0633\u062C\u0644 \u062F\u062E\u0648\u0644" }, 401, origin);
    let profile = null;
    try {
      profile = me.profile ? JSON.parse(me.profile) : null;
    } catch (e) {
    }
    if (me.role === "student") profile = Object.assign({}, profile || {}, { track: STUDENT_TRACK });
    return json({ user: { id: me.id, phone: me.phone, name: me.name, role: me.role, email: me.email || "", google: !!me.google_sub, google_exempt: !!me.google_exempt, profile, profile_complete: !!me.profile_complete, delete_requested_at: me.delete_requested_at || "", must_change_pw: !!me.must_change_pw } }, 200, origin);
  }
  if (!me)
    return json({ error: "\u0645\u0634 \u0645\u0633\u062C\u0644 \u062F\u062E\u0648\u0644" }, 401, origin);
  /* الربط بجوجل إجباري للطلبة: من غير ربط مفيش وصول غير لحسابه نفسه */
  if (me.role === "student" && !me.google_sub && !me.google_exempt) {
    const unlinkedOk = ["/me", "/me/link-google", "/me/password", "/me/delete-request"];
    if (unlinkedOk.indexOf(path) < 0)
      return json({ error: "\u0644\u0627\u0632\u0645 \u062a\u0631\u0628\u0637 \u062d\u0633\u0627\u0628\u0643 \u0628\u062c\u0648\u062c\u0644 \u0627\u0644\u0623\u0648\u0644", need_google: true }, 403, origin);
  }
  if (path === "/lessons" && method === "GET") {
    const courseId = url.searchParams.get("course") || "";
    const wantAll = url.searchParams.get("all") === "1" && !!me && (me.role === "admin" || me.role === "teacher");
    const where = [];
    const args = [];
    if (courseId) { where.push("course_id = ?"); args.push(courseId); }
    if (!wantAll) where.push("published = 1");
    let sql = "SELECT * FROM lessons" + (where.length ? " WHERE " + where.join(" AND ") : "");
    sql += " ORDER BY course_id, position, created_at";
    const r = await env.DB.prepare(sql).bind(...args).all();
    return json({ lessons: (r.results || []).map(lessonOut) }, 200, origin);
  }
  if (path === "/me/link-google" && method === "POST") {
    const b = await body(req);
    const clientId = await googleClientId(env);
    if (!clientId)
      return json({ error: "\u0627\u0644\u0631\u0628\u0637 \u0628\u062C\u0648\u062C\u0644 \u0645\u0634 \u0645\u062A\u0641\u0639\u0651\u0644 \u0644\u0633\u0647" }, 400, origin);
    let g;
    try {
      g = await verifyGoogleIdToken(b.credential, clientId);
    } catch (e) {
      return json({ error: "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u062D\u0633\u0627\u0628 \u062C\u0648\u062C\u0644" }, 401, origin);
    }
    const other = await env.DB.prepare("SELECT id FROM users WHERE google_sub = ? AND id <> ?").bind(g.sub, me.id).first();
    if (other)
      return json({ error: "\u062D\u0633\u0627\u0628 \u062C\u0648\u062C\u0644 \u062F\u0647 \u0645\u0631\u0628\u0648\u0637 \u0628\u062D\u0633\u0627\u0628 \u062A\u0627\u0646\u064A" }, 409, origin);
    await env.DB.prepare("UPDATE users SET google_sub = ?, email = ? WHERE id = ?").bind(g.sub, g.email || "", me.id).run();
    return json({ ok: true, email: g.email || "" }, 200, origin);
  }
  if (path === "/me/profile" && method === "POST") {
    const b = await body(req);
    const clean = (v, n) => String(v == null ? "" : v).trim().slice(0, n || 120);
    const profile = {
      address: clean(b.address, 200),
      age: clean(b.age, 3),
      year: clean(b.year, 40),
      track: me.role === "student" ? STUDENT_TRACK : clean(b.track, 60),
      governorate: clean(b.governorate, 60),
      school: clean(b.school, 120)
    };
    const name = clean(b.name, 80) || me.name;
    if (!profile.year || !profile.governorate) {
      return json({ error: "\u0627\u0644\u0633\u0646\u0629 \u0648\u0627\u0644\u0645\u062D\u0627\u0641\u0638\u0629 \u0645\u0637\u0644\u0648\u0628\u064A\u0646" }, 400, origin);
    }
    await env.DB.prepare("UPDATE users SET name = ?, profile = ?, profile_complete = 1 WHERE id = ?").bind(name, JSON.stringify(profile), me.id).run();
    return json({ ok: true, user: { id: me.id, phone: me.phone, name, role: me.role, profile, profile_complete: true, google: !!me.google_sub } }, 200, origin);
  }
  if (path === "/me/delete-request" && method === "POST") {
    await env.DB.prepare("UPDATE users SET delete_requested_at = ? WHERE id = ?").bind(nowISO(), me.id).run();
    return json({ ok: true, delete_requested_at: nowISO() }, 200, origin);
  }
  if (path === "/me/delete-request" && method === "DELETE") {
    await env.DB.prepare("UPDATE users SET delete_requested_at = NULL WHERE id = ?").bind(me.id).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === "/me/delete-request" && method === "POST") {
    await env.DB.prepare("UPDATE users SET delete_requested_at = ? WHERE id = ?").bind(nowISO(), me.id).run();
    return json({ ok: true, delete_requested_at: nowISO() }, 200, origin);
  }
  if (path === "/me/delete-request" && method === "DELETE") {
    await env.DB.prepare("UPDATE users SET delete_requested_at = NULL WHERE id = ?").bind(me.id).run();
    return json({ ok: true }, 200, origin);
  }
  /* تغيير الباسورد من داخل الحساب */
  if (path === "/me/password" && method === "POST") {
    const b = await body(req);
    const cur = String(b.current || ""), next = String(b.next || "");
    if (next.length < 8)
      return json({ error: "\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u0627\u0644\u062C\u062F\u064A\u062F \u0644\u0627\u0632\u0645 \u0668 \u062D\u0631\u0648\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644" }, 400, origin);
    const u = await env.DB.prepare("SELECT pw_hash, pw_salt, pw_iter FROM users WHERE id = ?").bind(me.id).first();
    if (!u || !u.pw_hash)
      return json({ error: "\u0627\u0644\u062D\u0633\u0627\u0628 \u062F\u0647 \u0645\u0644\u0648\u0634 \u0628\u0627\u0633\u0648\u0631\u062F \u2014 \u0628\u064A\u062F\u062E\u0644 \u0628\u062C\u0648\u062C\u0644" }, 400, origin);
    const h = await pbkdf2(cur, u.pw_salt, u.pw_iter || ITER);
    if (!safeEq(h, u.pw_hash))
      return json({ error: "\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062F \u0627\u0644\u062D\u0627\u0644\u064A \u063A\u0644\u0637" }, 401, origin);
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await pbkdf2(next, salt);
    await env.DB.prepare("UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ?, must_change_pw = 0 WHERE id = ?").bind(hash, salt, ITER, me.id).run();
    await env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?").bind(me.id, me.tokenHash).run();
    return json({ ok: true }, 200, origin);
  }
  const isStaff = me.role === "admin" || me.role === "teacher";
  const isAdmin = me.role === "admin";
  /* إعفاء طالب من ربط جوجل (للإدارة بس) */
  if (path.indexOf("/students/") === 0 && path.slice(-14) === "/google-exempt" && method === "POST") {
    if (!isAdmin)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const uid = decodeURIComponent(path.slice("/students/".length, -"/google-exempt".length));
    if (!uid)
      return json({ error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0637\u0627\u0644\u0628 \u0645\u0637\u0644\u0648\u0628" }, 400, origin);
    const b = await body(req);
    const val = b && b.exempt ? 1 : 0;
    await env.DB.prepare("UPDATE users SET google_exempt = ? WHERE id = ? AND role = 'student'").bind(val, uid).run();
    return json({ ok: true, id: uid, google_exempt: !!val }, 200, origin);
  }
  if (path.indexOf("/students/") === 0 && path.slice(-7) === "/delete" && method === "POST") {
    if (!isAdmin)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const uid = decodeURIComponent(path.slice("/students/".length, -"/delete".length));
    if (!uid)
      return json({ error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0637\u0627\u0644\u0628 \u0645\u0637\u0644\u0648\u0628" }, 400, origin);
    if (uid === me.id)
      return json({ error: "\u0645\u0634 \u0645\u0645\u0643\u0646 \u062A\u0645\u0633\u062D \u062D\u0633\u0627\u0628\u0643 \u0627\u0646\u062A" }, 400, origin);
    await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM progress WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM activations WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM notes WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM community_posts WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM message_reads WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM community_posts WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM notes WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM users WHERE id = ? AND role = 'student'").bind(uid).run();
    return json({ ok: true }, 200, origin);
  }
  if (path.indexOf("/students/") === 0 && path.slice(-7) === "/delete" && method === "POST") {
    if (!isAdmin)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const uid = decodeURIComponent(path.slice("/students/".length, -"/delete".length));
    if (!uid)
      return json({ error: "\u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u0637\u0627\u0644\u0628 \u0645\u0637\u0644\u0648\u0628" }, 400, origin);
    if (uid === me.id)
      return json({ error: "\u0645\u0634 \u0645\u0645\u0643\u0646 \u062A\u0645\u0633\u062D \u062D\u0633\u0627\u0628\u0643 \u0627\u0646\u062A" }, 400, origin);
    await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM progress WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM activations WHERE user_id = ?").bind(uid).run();
    await env.DB.prepare("DELETE FROM users WHERE id = ? AND role = 'student'").bind(uid).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === "/community" && method === "GET") {
    const course = String(url.searchParams.get("course") || "general").slice(0, 60) || "general";
    const r = await env.DB.prepare(
      "SELECT id, user_id, name, text, created_at, course_id, parent_id FROM community_posts WHERE course_id = ? ORDER BY created_at DESC LIMIT 200"
    ).bind(course).all();
    const rows = r.results || [];
    const posts = rows.filter(function(x) {
      return !x.parent_id;
    });
    const replies = rows.filter(function(x) {
      return !!x.parent_id;
    });
    const out = posts.map(function(p) {
      return Object.assign({}, p, { replies: replies.filter(function(x) {
        return x.parent_id === p.id;
      }).reverse() });
    });
    return json({ posts: out, course }, 200, origin);
  }
  if (path === "/community" && method === "POST") {
    const b = await body(req);
    const text = String(b.text || "").trim().slice(0, 1200);
    const course = String(b.courseId || "general").slice(0, 60) || "general";
    const parent = String(b.parentId || "").slice(0, 40);
    if (!text)
      return json({ error: "\u0627\u0643\u062A\u0628 \u062D\u0627\u062C\u0629 \u0627\u0644\u0623\u0648\u0644" }, 400, origin);
    if (parent) {
      const par = await env.DB.prepare("SELECT id, course_id FROM community_posts WHERE id = ?").bind(parent).first();
      if (!par)
        return json({ error: "\u0627\u0644\u0628\u0648\u0633\u062A \u0627\u0644\u0644\u064A \u0628\u062A\u0631\u062F \u0639\u0644\u064A\u0647 \u0645\u0634 \u0645\u0648\u062C\u0648\u062F" }, 404, origin);
    }
    const id = "cp_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    const ts = nowISO();
    await env.DB.prepare("INSERT INTO community_posts(id, user_id, name, text, created_at, course_id, parent_id) VALUES (?,?,?,?,?,?,?)").bind(id, me.id, me.name || "\u0637\u0627\u0644\u0628", text, ts, course, parent).run();
    return json({ ok: true, post: { id, user_id: me.id, name: me.name || "\u0637\u0627\u0644\u0628", text, created_at: ts, course_id: course, parent_id: parent } }, 200, origin);
  }
  if (path.indexOf("/community/") === 0 && method === "DELETE") {
    const id = decodeURIComponent(path.slice("/community/".length));
    const row = await env.DB.prepare("SELECT user_id FROM community_posts WHERE id = ?").bind(id).first();
    if (!row)
      return json({ error: "\u0645\u0641\u064A\u0634 \u0627\u0644\u0645\u0634\u0627\u0631\u0643\u0629 \u062F\u064A" }, 404, origin);
    if (row.user_id !== me.id && !isAdmin)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    await env.DB.prepare("DELETE FROM community_posts WHERE id = ?").bind(id).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === "/messages" && method === "GET") {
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
    return json({ messages: list, unread: list.filter(function(x) {
      return !x.read_at;
    }).length, grade }, 200, origin);
  }
  if (path === "/messages/read" && method === "POST") {
    const b = await body(req);
    const id = String(b.id || "");
    if (!id)
      return json({ error: "id \u0645\u0637\u0644\u0648\u0628" }, 400, origin);
    await env.DB.prepare("INSERT OR IGNORE INTO message_reads(message_id, user_id, read_at) VALUES (?,?,?)").bind(id, me.id, nowISO()).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === "/admin/messages" && method === "GET") {
    if (!isStaff)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const r = await env.DB.prepare(
      `SELECT m.id, m.title, m.body, m.audience, m.audience_key, m.from_name, m.created_at,
              (SELECT COUNT(*) FROM message_reads x WHERE x.message_id = m.id) AS reads
         FROM messages m ORDER BY m.created_at DESC LIMIT 100`
    ).all();
    return json({ messages: r.results || [] }, 200, origin);
  }
  if (path === "/admin/messages" && method === "POST") {
    if (!isStaff)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const b = await body(req);
    const title = String(b.title || "").trim().slice(0, 120);
    const text = String(b.body || "").trim().slice(0, 4e3);
    const audience = ["all", "grade", "user"].indexOf(b.audience) > -1 ? b.audience : "all";
    const key = String(b.audienceKey || "").trim().slice(0, 120);
    if (!text)
      return json({ error: "\u0627\u0643\u062A\u0628 \u0646\u0635 \u0627\u0644\u0631\u0633\u0627\u0644\u0629" }, 400, origin);
    if (audience === "grade" && !key)
      return json({ error: "\u0627\u062E\u062A\u0627\u0631 \u0627\u0644\u0633\u0646\u0629 \u0627\u0644\u062F\u0631\u0627\u0633\u064A\u0629" }, 400, origin);
    if (audience === "user" && !key)
      return json({ error: "\u0627\u062E\u062A\u0627\u0631 \u0627\u0644\u0637\u0627\u0644\u0628" }, 400, origin);
    const id = "msg_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    const ts = nowISO();
    await env.DB.prepare("INSERT INTO messages(id, title, body, from_id, from_name, audience, audience_key, created_at) VALUES (?,?,?,?,?,?,?,?)").bind(id, title, text, me.id, me.name || "\u0625\u062F\u0627\u0631\u0629 E.RS", audience, audience === "all" ? "" : key, ts).run();
    let recipients = 0;
    if (audience === "all") {
      const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'student'").first();
      recipients = c ? c.n : 0;
    } else if (audience === "grade") {
      const all = await env.DB.prepare("SELECT profile FROM users WHERE role = 'student'").all();
      recipients = (all.results || []).filter(function(u) {
        try {
          return (JSON.parse(u.profile || "{}") || {}).year === key;
        } catch (e) {
          return false;
        }
      }).length;
    } else {
      recipients = 1;
    }
    return json({ ok: true, id, recipients }, 200, origin);
  }
  if (path === "/notes" && method === "GET") {
    const r = await env.DB.prepare("SELECT id, title, tag, body, created_at FROM notes WHERE user_id = ? ORDER BY created_at DESC LIMIT 200").bind(me.id).all();
    return json({ notes: r.results || [] }, 200, origin);
  }
  if (path === "/notes" && method === "POST") {
    const b = await body(req);
    const title = String(b.title || "").trim().slice(0, 120);
    if (!title)
      return json({ error: "\u0627\u0643\u062A\u0628 \u0639\u0646\u0648\u0627\u0646 \u0644\u0644\u0645\u0630\u0643\u0631\u0629" }, 400, origin);
    const id = "nt_" + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
    await env.DB.prepare("INSERT INTO notes(id, user_id, title, tag, body, created_at) VALUES (?,?,?,?,?,?)").bind(id, me.id, title, String(b.tag || "").slice(0, 60), String(b.body || "").slice(0, 4e3), nowISO()).run();
    return json({ ok: true, note: { id, title, tag: String(b.tag || ""), body: String(b.body || ""), created_at: nowISO() } }, 200, origin);
  }
  if (path.indexOf("/notes/") === 0 && method === "DELETE") {
    const id = decodeURIComponent(path.slice("/notes/".length));
    await env.DB.prepare("DELETE FROM notes WHERE id = ? AND user_id = ?").bind(id, me.id).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === "/codes" && method === "GET") {
    if (!isAdmin)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const r = await env.DB.prepare("SELECT * FROM codes ORDER BY created_at DESC").all();
    return json({ codes: r.results || [] }, 200, origin);
  }
  if (path === "/codes" && method === "POST") {
    if (!isAdmin)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const b = await body(req);
    let code = String(b.code || "").trim().toUpperCase();
    if (!code) {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let s = "";
      const rnd = crypto.getRandomValues(new Uint8Array(8));
      for (const x of rnd)
        s += chars[x % chars.length];
      code = "ERS-" + s;
    }
    const exists = await env.DB.prepare("SELECT code FROM codes WHERE code = ?").bind(code).first();
    if (exists)
      return json({ error: "\u0627\u0644\u0643\u0648\u062F \u0645\u0648\u062C\u0648\u062F \u0628\u0627\u0644\u0641\u0639\u0644" }, 409, origin);
    await env.DB.prepare("INSERT INTO codes(code, type, days, note, used, created_at, created_by) VALUES (?,?,?,?,0,?,?)").bind(code, String(b.type || "\u0639\u0627\u062F\u064A"), Number(b.days || 0), String(b.note || ""), nowISO(), me.id).run();
    const row = await env.DB.prepare("SELECT * FROM codes WHERE code = ?").bind(code).first();
    return json({ ok: true, code: row }, 200, origin);
  }
  if (path.startsWith("/codes/") && method === "DELETE") {
    if (!isAdmin)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const code = decodeURIComponent(path.slice("/codes/".length));
    await env.DB.prepare("DELETE FROM codes WHERE code = ?").bind(code).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === "/activate" && method === "POST") {
    const b = await body(req);
    const code = String(b.code || "").trim().toUpperCase();
    if (!code)
      return json({ error: "\u0627\u062F\u062E\u0644 \u0627\u0644\u0643\u0648\u062F \u0627\u0644\u0623\u0648\u0644" }, 400, origin);
    const row = await env.DB.prepare("SELECT * FROM codes WHERE code = ?").bind(code).first();
    if (!row)
      return json({ error: "\u0627\u0644\u0643\u0648\u062F \u0645\u0634 \u0645\u0648\u062C\u0648\u062F \u2014 \u0643\u0644\u0651\u0645 \u0627\u0644\u062F\u0639\u0645" }, 404, origin);
    if (row.used)
      return json({ error: "\u0627\u0644\u0643\u0648\u062F \u062F\u0647 \u0645\u0633\u062A\u062E\u062F\u0645 \u0642\u0628\u0644 \u0643\u062F\u0647" }, 409, origin);
    const usedAt = nowISO();
    const upd = await env.DB.prepare("UPDATE codes SET used = 1, used_by = ?, used_at = ? WHERE code = ? AND used = 0").bind(me.name || me.phone, usedAt, code).run();
    if (!upd.meta || upd.meta.changes === 0)
      return json({ error: "\u0627\u0644\u0643\u0648\u062F \u062F\u0647 \u0645\u0633\u062A\u062E\u062F\u0645 \u0642\u0628\u0644 \u0643\u062F\u0647" }, 409, origin);
    const expires = row.days ? new Date(Date.now() + row.days * 864e5).toISOString().slice(0, 10) : null;
    await env.DB.prepare("INSERT INTO activations(user_id, code, type, days, activated_at, expires_at) VALUES (?,?,?,?,?,?)").bind(me.id, code, row.type, row.days, usedAt, expires).run();
    return json({ ok: true, activation: { code, type: row.type, days: row.days, at: usedAt.slice(0, 10), expires } }, 200, origin);
  }
  if (path === "/activations" && method === "GET") {
    const r = await env.DB.prepare("SELECT * FROM activations WHERE user_id = ? ORDER BY activated_at DESC").bind(me.id).all();
    return json({ activations: r.results || [] }, 200, origin);
  }
  if (path === "/admin/reset-password" && method === "POST") {
    if (!isAdmin)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const b = await body(req);
    const p = normPhone(b.phone || "");
    const u = p ? await env.DB.prepare("SELECT id, phone, name FROM users WHERE phone = ?").bind(p).first() : null;
    if (!u)
      return json({ error: "\u0645\u0641\u064A\u0634 \u062D\u0633\u0627\u0628 \u0628\u0627\u0644\u0631\u0642\u0645 \u062F\u0647" }, 404, origin);
    const temp = tempPassword();
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await pbkdf2(temp, salt);
    await env.DB.prepare("UPDATE users SET pw_hash = ?, pw_salt = ?, pw_iter = ?, must_change_pw = 1 WHERE id = ?").bind(hash, salt, ITER, u.id).run();
    /* كل الجلسات القديمة بتتقفل — الباسورد القديم مبقاش ينفع */
    await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(u.id).run();
    return json({ ok: true, id: u.id, phone: u.phone, name: u.name, temp_password: temp }, 200, origin);
  }
  if (path === "/students" && method === "GET") {
    if (!isStaff)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const r = await env.DB.prepare(
      `SELECT u.id, u.phone, u.name, u.profile, u.profile_complete, u.created_at, u.last_login, u.delete_requested_at, u.google_sub, u.google_exempt,
              (SELECT COUNT(*) FROM progress p WHERE p.user_id = u.id) AS done
         FROM users u WHERE u.role = 'student' ORDER BY u.created_at DESC`
    ).all();
    const students = (r.results || []).map(function(x) {
      let pr = null;
      try {
        pr = x.profile ? JSON.parse(x.profile) : null;
      } catch (e) {
      }
      return { id: x.id, name: x.name, phone: x.phone, done: x.done, created_at: x.created_at, last_login: x.last_login, profile: pr, delete_requested_at: x.delete_requested_at || "", google: !!x.google_sub, google_exempt: !!x.google_exempt };
    });
    return json({ students }, 200, origin);
  }
  if (path === "/progress" && method === "GET") {
    const r = await env.DB.prepare("SELECT lesson_key, done_at FROM progress WHERE user_id = ?").bind(me.id).all();
    return json({ progress: r.results || [] }, 200, origin);
  }
  if (path === "/progress" && method === "POST") {
    const b = await body(req);
    const key = String(b.lessonKey || "").trim();
    if (!key)
      return json({ error: "lessonKey \u0645\u0637\u0644\u0648\u0628" }, 400, origin);
    await env.DB.prepare("INSERT OR IGNORE INTO progress(user_id, lesson_key, done_at) VALUES (?,?,?)").bind(me.id, key, nowISO()).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === "/notes" && method === "GET") {
    const r = await env.DB.prepare("SELECT * FROM notes WHERE user_id = ? ORDER BY created_at DESC").bind(me.id).all();
    return json({ notes: r.results || [] }, 200, origin);
  }
  if (path === "/notes" && method === "POST") {
    const b = await body(req);
    const id = "n_" + randHex(6);
    await env.DB.prepare("INSERT INTO notes(id, user_id, title, tag, body, created_at) VALUES (?,?,?,?,?,?)").bind(id, me.id, String(b.title || ""), String(b.tag || ""), String(b.body || ""), nowISO()).run();
    return json({ ok: true, id }, 200, origin);
  }
  if (path === "/settings" && method === "GET") {
    const r = await env.DB.prepare("SELECT key, value FROM settings").all();
    const out = {};
    (r.results || []).forEach((x) => {
      if (String(x.key).indexOf("migrated:") === 0) return;
      out[x.key] = x.value;
    });
    /* بيانات عامة بس لغير الأدمن (الطالب والمدرس) — الإعدادات الكاملة للإدارة */
    if (!isAdmin)
      return json({ settings: { site_name: out.site_name || "E.RS" } }, 200, origin);
    return json({ settings: out }, 200, origin);
  }
  if (path === "/settings" && method === "POST") {
    if (!isAdmin)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const b = await body(req);
    for (const [k, v] of Object.entries(b || {})) {
      await env.DB.prepare("INSERT INTO settings(key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(String(k), String(v)).run();
    }
    return json({ ok: true }, 200, origin);
  }
  if (path === "/lesson-edits" && method === "GET") {
    const r = await env.DB.prepare("SELECT * FROM lesson_edits").all();
    return json({ edits: r.results || [] }, 200, origin);
  }
  if (path === "/lesson-edits" && method === "POST") {
    if (!isStaff)
      return json({ error: "\u0645\u0634 \u0645\u0633\u0645\u0648\u062D" }, 403, origin);
    const b = await body(req);
    const courseId = String(b.courseId || ""), lessonId = String(b.lessonId || "");
    if (!courseId || !lessonId)
      return json({ error: "courseId \u0648 lessonId \u0645\u0637\u0644\u0648\u0628\u064A\u0646" }, 400, origin);
    await env.DB.prepare(
      `INSERT INTO lesson_edits(course_id, lesson_id, title, dur, description, updated_at, updated_by)
       VALUES (?,?,?,?,?,?,?)
       ON CONFLICT(course_id, lesson_id) DO UPDATE SET
         title = excluded.title, dur = excluded.dur, description = excluded.description,
         updated_at = excluded.updated_at, updated_by = excluded.updated_by`
    ).bind(courseId, lessonId, String(b.title || ""), String(b.dur || ""), String(b.description || ""), nowISO(), me.id).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === "/migrate" && method === "POST") {
    const b = await body(req);
    const done = await env.DB.prepare("SELECT value FROM settings WHERE key = ?").bind("migrated:" + me.id).first();
    if (done)
      return json({ ok: true, alreadyDone: true }, 200, origin);
    let codes = 0, prog = 0, notes = 0;
    for (const c of b.codes || []) {
      if (!c || !c.code)
        continue;
      const r = await env.DB.prepare("INSERT OR IGNORE INTO codes(code, type, days, note, used, used_by, used_at, created_at, created_by) VALUES (?,?,?,?,?,?,?,?,?)").bind(
        String(c.code).toUpperCase(),
        String(c.type || "\u0639\u0627\u062F\u064A"),
        Number(c.days || 0),
        String(c.note || ""),
        c.used ? 1 : 0,
        c.usedBy || null,
        c.usedAt || null,
        c.created || nowISO(),
        me.id
      ).run();
      if (r.meta && r.meta.changes)
        codes++;
    }
    for (const k of b.progress || []) {
      const r = await env.DB.prepare("INSERT OR IGNORE INTO progress(user_id, lesson_key, done_at) VALUES (?,?,?)").bind(me.id, String(k), nowISO()).run();
      if (r.meta && r.meta.changes)
        prog++;
    }
    for (const n of b.notes || []) {
      const r = await env.DB.prepare("INSERT INTO notes(id, user_id, title, tag, body, created_at) VALUES (?,?,?,?,?,?)").bind("n_" + randHex(6), me.id, String(n.title || ""), String(n.tag || ""), String(n.body || ""), nowISO()).run();
      if (r.meta && r.meta.changes)
        notes++;
    }
    await env.DB.prepare("INSERT OR REPLACE INTO settings(key, value) VALUES (?,?)").bind("migrated:" + me.id, nowISO()).run();
    return json({ ok: true, migrated: { codes, progress: prog, notes } }, 200, origin);
  }
  function lessonOut(r) {
    return {
      courseId: r.course_id, lessonId: r.lesson_id, unitId: r.unit_id,
      title: r.title, dur: r.dur, summary: r.summary, body: r.body, code: r.code,
      homework: r.homework, video: r.video, position: r.position,
      published: !!r.published, updatedAt: r.updated_at
    };
  }
  async function nextPosition(courseId) {
    const r = await env.DB.prepare("SELECT MAX(position) AS p FROM lessons WHERE course_id = ?").bind(courseId).first();
    return (r && r.p != null ? Number(r.p) : -1) + 1;
  }
  if (path === "/lessons" && method === "POST") {
    if (!isStaff) return json({ error: "مش مسموح" }, 403, origin);
    const b = await body(req);
    const courseId = String(b.courseId || "").trim();
    const title = String(b.title || "").trim();
    if (!courseId || !title) return json({ error: "الكورس وعنوان الحصة مطلوبين" }, 400, origin);
    const lessonId = String(b.lessonId || "").trim() || ("l" + Date.now().toString(36));
    const dup = await env.DB.prepare("SELECT lesson_id FROM lessons WHERE course_id = ? AND lesson_id = ?").bind(courseId, lessonId).first();
    if (dup) return json({ error: "فيه حصة بالمعرّف ده في الكورس" }, 409, origin);
    const pos = Number.isFinite(Number(b.position)) ? Number(b.position) : await nextPosition(courseId);
    await env.DB.prepare(
      "INSERT INTO lessons(course_id, lesson_id, unit_id, title, dur, summary, body, code, homework, video, position, published, created_at, updated_at, updated_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
    ).bind(
      courseId, lessonId, String(b.unitId || "u1"), title, String(b.dur || ""), String(b.summary || ""),
      String(b.body || ""), String(b.code || ""), String(b.homework || ""), String(b.video || ""),
      pos, b.published === false ? 0 : 1, nowISO(), nowISO(), me.id
    ).run();
    return json({ ok: true, lessonId: lessonId, position: pos }, 200, origin);
  }
  if (path === "/lessons/update" && method === "POST") {
    if (!isStaff) return json({ error: "مش مسموح" }, 403, origin);
    const b = await body(req);
    const courseId = String(b.courseId || "").trim();
    const lessonId = String(b.lessonId || "").trim();
    if (!courseId || !lessonId) return json({ error: "courseId و lessonId مطلوبين" }, 400, origin);
    const row = await env.DB.prepare("SELECT * FROM lessons WHERE course_id = ? AND lesson_id = ?").bind(courseId, lessonId).first();
    if (!row) return json({ error: "الحصة مش موجودة" }, 404, origin);
    const pick = (k, col) => (b[k] === undefined ? row[col] : String(b[k] == null ? "" : b[k]));
    const published = b.published === undefined ? row.published : (b.published ? 1 : 0);
    const position = Number.isFinite(Number(b.position)) ? Number(b.position) : row.position;
    await env.DB.prepare(
      "UPDATE lessons SET title = ?, dur = ?, summary = ?, body = ?, code = ?, homework = ?, video = ?, unit_id = ?, position = ?, published = ?, updated_at = ?, updated_by = ? WHERE course_id = ? AND lesson_id = ?"
    ).bind(
      pick("title", "title").trim() || row.title, pick("dur", "dur"), pick("summary", "summary"),
      pick("body", "body"), pick("code", "code"), pick("homework", "homework"), pick("video", "video"),
      pick("unitId", "unit_id"), position, published, nowISO(), me.id, courseId, lessonId
    ).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === "/lessons/delete" && method === "POST") {
    if (!isStaff) return json({ error: "مش مسموح" }, 403, origin);
    const b = await body(req);
    const courseId = String(b.courseId || "").trim();
    const lessonId = String(b.lessonId || "").trim();
    if (!courseId || !lessonId) return json({ error: "courseId و lessonId مطلوبين" }, 400, origin);
    await env.DB.prepare("DELETE FROM lessons WHERE course_id = ? AND lesson_id = ?").bind(courseId, lessonId).run();
    return json({ ok: true }, 200, origin);
  }
  if (path === "/lessons/reorder" && method === "POST") {
    if (!isStaff) return json({ error: "مش مسموح" }, 403, origin);
    const b = await body(req);
    const courseId = String(b.courseId || "").trim();
    const ids = Array.isArray(b.ids) ? b.ids : [];
    if (!courseId || !ids.length) return json({ error: "courseId و ids مطلوبين" }, 400, origin);
    for (let i = 0; i < ids.length; i++) {
      await env.DB.prepare("UPDATE lessons SET position = ?, updated_at = ? WHERE course_id = ? AND lesson_id = ?").bind(i, nowISO(), courseId, String(ids[i])).run();
    }
    return json({ ok: true }, 200, origin);
  }

  return json({ error: "not found" }, 404, origin);
}
export default {
  async fetch(req, env) {
    try {
      return await handle(req, env);
    } catch (e) {
      return json({ error: "server error", detail: String(e && e.message || e) }, 500, req.headers.get("Origin") || "");
    }
  }
};
