/* ============================================================
   E.RS — API client (Cloudflare Worker + D1)
   Server: https://bug-api.awwab-ai.workers.dev
   Auth: phone + password (PBKDF2 on the server), bearer session token.
   ============================================================ */

const API_BASE = 'https://bug-api.awwab-ai.workers.dev';

/* migrate legacy 'bug.*' storage keys to 'ers.*' once, so nobody gets signed out */
(function migrateLegacyKeys() {
  try {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    for (const k of keys) {
      if (!k || k.slice(0, 4) !== 'bug.') continue;
      const target = 'ers.' + k.slice(4);
      if (localStorage.getItem(target) == null) localStorage.setItem(target, localStorage.getItem(k));
      localStorage.removeItem(k);
    }
  } catch (e) {}
})();

const AUTH = {
  token() { try { return localStorage.getItem('ers.token') || ''; } catch (e) { return ''; } },
  user() { try { return JSON.parse(localStorage.getItem('ers.authUser') || 'null'); } catch (e) { return null; } },
  set(token, user) {
    try {
      localStorage.setItem('ers.token', token);
      localStorage.setItem('ers.authUser', JSON.stringify(user));
    } catch (e) {}
    state.user = user ? Object.assign({}, user) : null;
  },
  clear() {
    try { localStorage.removeItem('ers.token'); localStorage.removeItem('ers.authUser'); } catch (e) {}
    state.user = null;
  },
  isStaff() { const u = AUTH.user(); return !!u && (u.role === 'admin' || u.role === 'teacher'); },
  isAdmin() { const u = AUTH.user(); return !!u && u.role === 'admin'; }
};

async function api(path, opts) {
  const o = opts || {};
  const headers = { 'Content-Type': 'application/json' };
  const t = AUTH.token();
  if (t) headers.Authorization = 'Bearer ' + t;
  let res;
  try {
    res = await fetch(API_BASE + path, {
      method: o.method || (o.body ? 'POST' : 'GET'),
      headers,
      body: o.body ? JSON.stringify(o.body) : undefined
    });
  } catch (e) {
    return { error: 'مش قادر أوصل للسيرفر — اتأكد من النت' };
  }
  let data = {};
  try { data = await res.json(); } catch (e) { data = {}; }
  if (res.status === 401 && !o.keepSession) AUTH.clear();
  if (!res.ok) return { error: data.error || ('خطأ ' + res.status), status: res.status, ...data };
  return data;
}

/* phone normaliser shared by both pages (server repeats it) */
function normPhoneInput(raw) {
  let p = String(raw || '').replace(/[^\d+]/g, '');
  if (p.startsWith('00')) p = '+' + p.slice(2);
  if (p.startsWith('0') && p.length === 11) p = '+20' + p.slice(1);
  if (!p.startsWith('+') && p.length === 12 && p.startsWith('20')) p = '+' + p;
  return p;
}

/* login / first-password card. mode: 'login' */
function loginCardHTML(opts) {
  const o = opts || {};
  return `
  <div class="card card-pad" style="max-width:460px;margin:0 auto">
    <div class="row" style="gap:12px;margin-bottom:16px;align-items:center">${ersBadge()}<span style="display:flex;flex-direction:column;line-height:21px"><span style="font-family:Poppins;font-weight:700;font-size:25px;color:var(--ink)">E.RS</span><span class="tiny muted">المهندسة رحمة سامح</span></span></div>
    <h1>${o.title || 'دخول لوحة التحكم'}</h1>
    <p class="small muted" style="margin:4px 0 16px">${o.subtitle || 'برقم التليفون والباسورد. الحساب ده للمدرسين والإدارة بس.'}</p>
    <form id="loginForm">
      <div class="field"><label>رقم التليفون</label><input class="input mono" id="lgPhone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="username" required></div>
      <div class="field" id="pwWrap"><label>الباسورد</label>
        <div class="pass-wrap"><input class="input" type="password" id="lgPass" placeholder="الباسورد" autocomplete="current-password" minlength="8"><button type="button" class="pass-toggle" data-eye>${ICON.eye}</button></div>
      </div>
      <div class="field" id="pw2Wrap" style="display:none"><label>تأكيد الباسورد</label>
        <div class="pass-wrap"><input class="input" type="password" id="lgPass2" placeholder="اختار باسورد ٨ حروف على الأقل" minlength="8"><button type="button" class="pass-toggle" data-eye>${ICON.eye}</button></div>
      </div>
      <p class="form-note" id="lgNote" style="display:none"></p>
      <button class="btn btn-primary btn-block btn-lg" type="submit" id="lgBtn">دخول</button>
    </form>
  </div>`;
}

function bindLoginCard(onDone) {
  $$('[data-eye]').forEach((b) => b.onclick = () => {
    const inp = b.parentElement.querySelector('input');
    inp.type = inp.type === 'password' ? 'text' : 'password';
  });
  const f = $('#loginForm');
  if (!f) return;
  let firstTime = false;

  const showFirstTime = (name) => {
    firstTime = true;
    $('#pw2Wrap').style.display = '';
    $('#lgBtn').textContent = 'إنشاء الباسورد والدخول';
    const n = $('#lgNote');
    n.style.display = '';
    n.textContent = 'أول دخول للرقم ده' + (name ? ' (' + name + ')' : '') + ' — اختار باسورد ٨ حروف على الأقل، وهيتحفظ مشفّر.';
  };

  $('#lgPhone').onblur = async () => {
    const phone = normPhoneInput($('#lgPhone').value);
    if (!phone) return;
    const s = await api('/auth/status', { body: { phone } });
    if (s && s.allowed && s.hasPassword === false) showFirstTime(s.name);
    if (s && s.allowed === false) {
      const n = $('#lgNote'); n.style.display = ''; n.textContent = 'مفيش حساب بالرقم ده — اعمل حساب جديد';
    }
  };

  f.onsubmit = async (e) => {
    e.preventDefault();
    const phone = normPhoneInput($('#lgPhone').value);
    const pass = $('#lgPass').value;
    if (!phone) { toast('اكتب رقم التليفون'); return; }
    if (pass.length < 8) { toast('الباسورد لازم ٨ حروف على الأقل'); return; }
    const btn = $('#lgBtn'); btn.disabled = true;
    try {
      if (firstTime) {
        const pass2 = $('#lgPass2').value;
        if (pass !== pass2) { toast('الباسورد مش متطابق'); return; }
        const r = await api('/auth/set-password', { body: { phone, password: pass } });
        if (r.error) { toast(r.error); return; }
        AUTH.set(r.token, r.user);
        toast('تم إنشاء الباسورد — أهلاً ' + (r.user.name || ''));
        if (typeof onDone === 'function') onDone(r.user);
        return;
      }
      const r = await api('/auth/login', { body: { phone, password: pass }, keepSession: true });
      if (r.error) {
        toast(r.attemptsLeft !== undefined ? r.error + ' (فاضل ' + r.attemptsLeft + ' محاولة)' : r.error);
        return;
      }
      AUTH.set(r.token, r.user);
      toast('أهلاً ' + (r.user.name || ''));
      if (typeof onDone === 'function') onDone(r.user);
    } finally {
      btn.disabled = false;
    }
  };
}

/* push whatever lives in this browser up to the server once per account */
async function migrateLocalOnce() {
  if (!AUTH.token()) return null;
  if (localStorage.getItem('ers.migrated.' + (AUTH.user() || {}).id)) return null;
  const payload = {
    codes: LS.get('codes', []),
    progress: LS.get('done', []),
    notes: LS.get('notes', [])
  };
  const r = await api('/migrate', { body: payload });
  if (!r.error) {
    try { localStorage.setItem('ers.migrated.' + (AUTH.user() || {}).id, '1'); } catch (e) {}
  }
  return r;
}

async function bootSession() {
  if (!AUTH.token()) return null;
  const r = await api('/me', { keepSession: true });
  if (!r.user) { AUTH.clear(); return null; }
  AUTH.set(AUTH.token(), r.user);
  /* progress lives on the server: pull it and merge with whatever is local */
  try {
    await migrateLocalOnce();
    const p = await api('/progress', { keepSession: true });
    if (Array.isArray(p.progress)) {
      const keys = p.progress.map((x) => x.lesson_key);
      state.done = Array.from(new Set(keys.concat(state.done || [])));
      save('done');
    }
  } catch (e) {}
  return r.user;
}


/* ============================================================
   Google Sign-In + public config
   ============================================================ */
const CFG = { googleClientId: '' };

async function loadConfig() {
  try {
    const r = await api('/config', { keepSession: true });
    if (r && typeof r.googleClientId === 'string') CFG.googleClientId = r.googleClientId;
  } catch (e) {}
  return CFG;
}

function loadGis() {
  return new Promise((res, rej) => {
    if (window.google && window.google.accounts && window.google.accounts.id) return res();
    const sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client';
    sc.async = true;
    sc.defer = true;
    sc.onload = () => res();
    sc.onerror = () => rej(new Error('gis'));
    document.head.appendChild(sc);
  });
}

/* puts Google's own button inside el and calls onCredential(response) */
async function mountGoogleButton(el, onCredential, opts) {
  if (!el) return false;
  await loadConfig();
  if (!CFG.googleClientId) { el.style.display = 'none'; return false; }
  try { await loadGis(); } catch (e) { el.style.display = 'none'; return false; }
  google.accounts.id.initialize({ client_id: CFG.googleClientId, callback: onCredential, auto_select: false, cancel_on_tap_outside: true });
  el.innerHTML = '';
  google.accounts.id.renderButton(el, Object.assign({ theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'ar', width: 300 }, opts || {}));
  return true;
}

/* المسار اللي المستخدم كان رايحه قبل ما نطلب منه يدخل — مسار محلي بس */
function nextTarget() {
  try {
    const n = new URLSearchParams(location.search).get('next') || '';
    if (n.charAt(0) !== '/' || n.slice(0, 2) === '//') return '';
    if (n.indexOf('/login') === 0) return '';
    return n;
  } catch (e) { return ''; }
}

/* after any successful sign-in */
async function afterAuth(user) {
  const u = user || AUTH.user() || {};
  if (u.role === 'admin' || u.role === 'teacher') { location.href = '/staff/'; return; }
  /* /auth/login بيرجّع بيانات أساسية بس — بنجيب البروفايل (السنة الدراسية) قبل ما نوجّه */
  try { await bootSession(); } catch (e) {}
  const fresh = AUTH.user() || u;
  /* الربط بجوجل إجباري للطلبة: أي حساب مش مربوط بيقف على شاشة الربط */
  if (fresh.role === 'student' && !fresh.google && !fresh.google_exempt) { go('/link-google'); return; }
  if (fresh.profile_complete === false) { go('/welcome'); return; }
  go(nextTarget() || '/dashboard');
}

/* ============================================================
   دروس الكورسات — بقت بتيجي من السيرفر (D1) مش من الملفات
   ============================================================ */
let LESSONS = null;      /* { courseId: [lesson, ...] } — null يعني لسه محمّلتش */
let LESSONS_ERROR = '';

function paragraphsOf(text) {
  return String(text || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/* بيدمج حصص السيرفر جوه بيانات الكورسات عشان كل الصفحات تشوفها */
function applyServerLessons() {
  /* نشيل أي وحدة جاية من السيرفر قبل كده — بالعلامة مش بالـid، وقبل أي شرط،
     عشان لو آخر حصة اتمسحت الكورس يفضلش فيه نسخة قديمة */
  COURSES.forEach((c) => { c.units = (c.units || []).filter((u) => !u.server); });
  if (!LESSONS) return;
  Object.keys(LESSONS).forEach((courseId) => {
    const c = (typeof courseById === 'function') ? courseById(courseId) : null;
    if (!c) return;
    const list = (LESSONS[courseId] || []).slice().sort((a, b) => (a.position || 0) - (b.position || 0));
    const unitId = (list[0] && list[0].unitId) || 'server';
    if (!list.length) return;
    const lessons = list.filter((l) => l.published !== false).map((l) => ({
      id: l.lessonId,
      title: l.title,
      dur: l.dur || '',
      summary: l.summary || '',
      body: paragraphsOf(l.body),
      code: l.code || '',
      homework: l.homework || '',
      video: l.video || '',
      quiz: [],
      server: true
    }));
    if (lessons.length) c.units = c.units.concat([{ id: unitId, title: 'دروس الكورس', server: true, lessons }]);
  });
}

async function loadLessons(force) {
  if (LESSONS && !force) return LESSONS;
  const r = await api('/lessons', { keepSession: true });
  if (r && r.error) { LESSONS_ERROR = r.error; return LESSONS || {}; }
  const byCourse = {};
  (r.lessons || []).forEach((l) => {
    (byCourse[l.courseId] = byCourse[l.courseId] || []).push(l);
  });
  LESSONS = byCourse;
  LESSONS_ERROR = '';
  applyServerLessons();
  return LESSONS;
}

/* كل حصص الكورس من السيرفر (للمدرس/الأدمن، بترجّع غير المنشور كمان) */
async function loadAllLessons(courseId) {
  const r = await api('/lessons?course=' + encodeURIComponent(courseId) + '&all=1', { keepSession: true });
  return (r && r.lessons) || [];
}
