/* ============================================================
   E.RS — core: state, router, shell, helpers
   ============================================================ */

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const ar = (v) => String(v).replace(/[0-9]/g, (d) => AR_DIGITS[+d]);

/* ---------- persistent state ---------- */
const LS = {
  get(k, d) { try { const v = localStorage.getItem('ers.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ers.' + k, JSON.stringify(v)); } catch (e) {} }
};

const state = {
  theme: LS.get('theme', 'light'),
  user: LS.get('user', null),
  cart: LS.get('cart', []),
  done: LS.get('done', []),
  notes: LS.get('notes', []),
  activated: LS.get('activated', []),
  bookings: LS.get('bookings', null),
  role: LS.get('role', 'student'),
  route: { name: 'home', params: [] }
};

function save(key) { LS.set(key, state[key]); }

/* ---------- brand ---------- */
function bugSVG(cls) {
  return `<svg class="${cls || ''}" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <g fill="currentColor">
      <circle cx="20" cy="8.4" r="3.2"/>
      <path d="M19.2 12.2c-4.5.2-7.3 4.1-7.3 9.5 0 5.6 3 10.3 7.3 10.3V12.2z"/>
      <path d="M20.8 12.2c4.5.2 7.3 4.1 7.3 9.5 0 5.6-3 10.3-7.3 10.3V12.2z"/>
    </g>
    <g stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
      <path d="M17.2 6.2 14.8 2.6M22.8 6.2 25.2 2.6"/>
      <path d="M12.9 16.8 7.8 14.2M12.5 21.6h-5M12.9 26.4 7.8 29"/>
      <path d="M27.1 16.8l5.1-2.6M27.5 21.6h5M27.1 26.4l5.1 2.6"/>
    </g>
  </svg>`;
}
function ersBadge(cls) {
  return `<svg class="ers-badge ${cls || ''}" viewBox="0 0 64 64" aria-hidden="true">
    <rect x="2" y="2" width="60" height="60" rx="16" fill="#190812" stroke="#E82B80" stroke-width="3.2"/>
    <text x="32" y="33.5" text-anchor="middle" dominant-baseline="middle" font-family="Poppins, Almarai, Arial, sans-serif" font-weight="700">
      <tspan font-size="13" fill="#F04A94">E.</tspan><tspan font-size="18.5" fill="#FDEFF5">RS</tspan>
    </text>
  </svg>`;
}
function logo() {
  return `<a class="brand" href="/" aria-label="E.RS — المهندسة رحمة سامح — الصفحة الرئيسية">${ersBadge()}<span class="brand-text"><span class="brand-word">E.RS</span><span class="brand-name">المهندسة رحمة سامح</span></span></a>`;
}

/* ---------- shell ---------- */
const NAV = [
  ['#/', 'الرئيسية', 'home'],
  ['#/courses', 'الكورسات', 'courses'],
  ['#/grades', 'المسارات', 'grades'],
  ['#/join', 'عن E.RS', 'join'],
  ['#/contact', 'تواصل', 'contact']
];

function headerHTML(active) {
  const user = (typeof AUTH !== 'undefined' && AUTH.user()) || null;
  return `<header class="site-head"><div class="wrap"><nav class="nav">
    ${logo()}
    <div class="nav-links" id="navLinks">
      ${NAV.map(([href, label, key]) => `<a href="${href}" class="${active === key ? 'active' : ''}">${label}</a>`).join('')}
      ${user ? `<a href="/dashboard">لوحتي</a>` : ''}
      <a class="nav-mobile-only" href="/search">البحث</a>
      ${user
        ? `<a class="nav-mobile-only" href="/dashboard">حسابي</a>`
        : `<a class="nav-mobile-only" href="/login">تسجيل الدخول</a><a class="nav-mobile-only" href="/signup">اعمل حساب</a>`}
    </div>
    <div class="nav-actions">
      <button class="icon-btn" id="themeBtn" aria-label="تبديل الوضع">${state.theme === 'dark' ? ICON.sun : ICON.moon}</button>
      <a class="icon-btn nav-extra" href="/search" aria-label="بحث">${ICON.search}</a>
      ${user
        ? `<a class="btn btn-primary btn-login" href="/dashboard">حسابي</a>
           <button class="icon-btn" id="logoutBtn" aria-label="خروج">${ICON.logout}</button>`
        : `<a class="btn btn-outline btn-login" href="/login">تسجيل الدخول</a>
           <a class="btn btn-primary btn-join" href="/signup">اعمل حساب</a>`}
      <button class="icon-btn nav-toggle" id="navToggle" aria-label="القائمة">${ICON.menu}</button>
    </div>
  </nav></div></header>`;
}

const SIDE = [
  ['#/dashboard', 'لوحتي', 'grid', 'dashboard'],
  ['#/messages', 'الرسائل', 'bell', 'messages'],
  ['#/my-courses', 'كورساتي', 'play', 'mycourses'],
  ['#/community', 'المجتمع', 'users', 'community'],
  ['#/activate', 'كود التفعيل', 'ticket', 'activate'],
  ['#/notes', 'مذكراتي', 'notebook', 'notes'],
  ['#/playground', 'ساحة الكود', 'code', 'playground'],
  ['#/settings', 'الإعدادات', 'gear', 'settings']
];

function sidebarHTML(active) {
  return `<aside class="dash-side"><nav class="side-nav">
    ${SIDE.map(([href, label, ic, key]) => `<a href="${href}" class="${active === key ? 'active' : ''}">${ICON[ic] || ''}<span>${label}</span></a>`).join('')}
  </nav></aside>`;
}

function footerHTML() {
  const wa = String(CONTACT.whatsapp || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  return `<footer class="footer"><div class="wrap footer-inner">
    <div class="footer-brand">
      ${logo()}
      <p class="footer-tag">أكاديمية برمجة للطلبة<span>من أول سطر كود.</span></p>
    </div>
    <nav class="footer-links" aria-label="روابط الموقع">
      <a href="/terms">الشروط والأحكام</a>
      <a href="/privacy">سياسة الخصوصية</a>
      <a href="/join">انضم لينا</a>
      <a href="/search">بحث</a>
      <a href="/dashboard">لوحة التحكم</a>
    </nav>
    <div class="footer-contact">
      <span class="footer-contact-label">${esc(CONTACT.supportLabel)}</span>
      ${wa ? `<a class="footer-wa" href="https://wa.me/${wa}" target="_blank" rel="noopener">واتساب</a>
      <span class="footer-num mono" dir="ltr">${esc(CONTACT.whatsappDisplay)}</span>` : `<a class="footer-wa" href="/contact">صفحة تواصل</a>`}
      ${CONTACT.telegram
        ? `<a class="footer-wa" href="https://t.me/${esc(String(CONTACT.telegram).replace(/^@/, ''))}" target="_blank" rel="noopener">تليجرام</a>`
        : `<span class="footer-wa is-placeholder" title="${esc(CONTACT.telegramPending)}">تليجرام · قريبًا</span>`}
    </div>
    <div class="footer-bottom">
      <span class="footer-copy">كل الحقوق محفوظة <span dir="ltr">E.RS</span> ٢٠٢٦</span>
      <a class="credit" href="https://abdalhady.vercel.app" target="_blank" rel="noopener">Designed &amp; built by <span class="credit-mark"><img class="wm-light" src="/assets/abdalhady-wordmark-light.svg" alt="Abdalhady" width="1024" height="256"><img class="wm-dark" src="/assets/abdalhady-wordmark-on-dark.svg" alt="Abdalhady" width="1024" height="256"></span></a>
    </div>
  </div></footer>`;
}

/* ---------- ui bits ---------- */
function toast(msg) {
  const box = $('#toast');
  box.innerHTML = `<div class="toast">${esc(msg)}</div>`;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { box.innerHTML = ''; }, 2600);
}

function openModal(html) {
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.id = 'modalBack';
  back.innerHTML = `<div class="modal">${html}</div>`;
  back.addEventListener('click', (e) => { if (e.target === back) closeModal(); });
  document.body.appendChild(back);
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  const m = $('#modalBack');
  if (m) m.remove();
  document.body.style.overflow = '';
}

function courseCard(c) {
  const done = courseProgress(c);
  return `<article class="card course-card">
    <div class="course-top"><span class="ct-initial">${esc((c.title || "E").replace(/^كورس\s*/, "").charAt(0))}</span><span class="ct-ico">${ICON[c.icon] || ICON.code}</span></div>
    <div class="course-body">
      <h3>${esc(c.title)}</h3>
      <p>${esc(c.desc)}</p>
      ${done ? `<div class="progress-row"><div class="progress"><span style="width:${done}%"></span></div><span class="pct">${ar(done)}٪</span></div>` : ''}
      <div class="course-meta"><span>${esc(c.grade)} • ${esc(c.term)}</span><span>الاشتراك والأسعار عند التواصل</span></div>
    </div>
    <a class="btn ${c.type === 'مباشر' ? 'btn-outline' : 'btn-primary'}" href="/course/${c.id}">${c.type === 'مباشر' ? 'اعرف أكتر' : 'الدخول للكورس'}</a>
  </article>`;
}

function courseById(id) { return COURSES.find((c) => c.id === id); }

/* ---------- shared UI bits: empty + loading ---------- */
function emptyState(o) {
  const x = o || {};
  return `<div class="empty">
    <div class="empty-ico">${ICON[x.icon] || ICON.grid}</div>
    <div class="empty-title">${x.title || 'مفيش حاجة هنا لسه'}</div>
    ${x.sub ? `<p class="empty-sub">${x.sub}</p>` : ''}
    ${x.action ? `<div class="empty-action">${x.action}</div>` : ''}
  </div>`;
}
function skeletonCard(lines) {
  const n = lines || 2;
  return `<div class="card skel-card">
    <div class="skel-row"><div class="skel skel-avatar"></div>
      <div class="skel-lines">
        <div class="skel" style="width:38%"></div>
        ${Array.from({ length: n }, (_, i) => `<div class="skel" style="width:${i === n - 1 ? 62 : 92}%"></div>`).join('')}
      </div>
    </div>
  </div>`;
}

/* السنة الدراسية بتاعة الطالب — كل واحد يشوف كورسات صفه بس */
function myGrade() {
  const u = (typeof AUTH !== 'undefined' && AUTH.user()) || state.user || null;
  const p = u && u.profile;
  return (p && p.year) ? String(p.year) : '';
}
function coursesForMe(list) {
  const g = myGrade();
  const src = list || COURSES;
  return g ? src.filter((c) => c.grade === g) : src;
}
function allLessons(c) { return c.units.reduce((a, u) => a.concat(u.lessons), []); }
function courseProgress(c) {
  const ls = allLessons(c);
  const d = ls.filter((l) => state.done.includes(c.id + ':' + l.id)).length;
  return ls.length ? Math.round((d / ls.length) * 100) : 0;
}

/* ---------- router (real paths, not hashes, so Google can index them) ---------- */
const SITE_URL = 'https://e-rs.web.app'; // ← المكان الوحيد اللي يتغير فيه الدومين

function parseRoute() {
  let p = location.pathname.replace(/^\/+|\/+$/g, '');
  if (location.hash.indexOf('#/') === 0) p = location.hash.replace(/^#\/?/, ''); // old links
  const parts = p.split('/').filter(Boolean);
  return { name: parts[0] || 'home', params: parts.slice(1) };
}
function go(path) {
  let p = String(path || '').replace(/^#/, '').replace(/^\/+/, '').replace(/\/+$/, '');
  const url = '/' + p;
  if (url !== location.pathname) history.pushState({}, '', url);
  render();
}

/* ---------- per-page title, description, Open Graph, canonical ---------- */
const SEO = {
  home: ['E.RS — المهندسة رحمة سامح | أكاديمية البرمجة لطلبة البكالوريا', 'E.RS — أكاديمية المهندسة رحمة سامح لتعليم البرمجة لطلبة أولى وتانية بكالوريا: كورسات، شرح واضح، امتحانات، ومتابعة مع المدرسة.'],
  courses: ['الكورسات — E.RS', 'كل كورسات منصة E.RS لطلبة أولى وتانية بكالوريا.'],
  join: ['عن E.RS — منصة برمجة لطلبة البكالوريا', 'إيه هي منصة E.RS، وليه الطلبة بتتعلم عليها البرمجة من أول سطر كود.'],
  signup: ['إنشاء حساب — E.RS', 'افتح حسابك على منصة E.RS وابدأ أول كورس.'],
  welcome: ['كمّل بياناتك — E.RS', 'كمّل بياناتك الدراسية على منصة E.RS.'],
  login: ['تسجيل الدخول — E.RS', 'دخول الطلبة والمدرسين على منصة E.RS.'],
  'link-google': ['اربط حسابك بجوجل — E.RS', 'خطوة إلزامية لتأمين حسابك على منصة E.RS.'],
  search: ['البحث — E.RS', 'دوّر على كورس أو درس في منصة E.RS.'],
  terms: ['الشروط والأحكام — E.RS', 'شروط استخدام منصة E.RS.'],
  contact: ['تواصل معنا — E.RS', 'بيانات التواصل مع أكاديمية E.RS.'],
  settings: ['الإعدادات — E.RS', 'بياناتك وحسابك على منصة E.RS: تعديل البروفايل، الباسورد، وربط جوجل.'],
  privacy: ['سياسة الخصوصية — E.RS', 'إيه البيانات اللي منصة E.RS بتجمعها، وليه، ومين بيشوفها، وإزاي تطلب مسح حسابك.'],
  live: ['البث المباشر — E.RS', 'حصص مباشرة وأسئلة مع المدرسة.'],
  playground: ['ساحة الكود — E.RS', 'اكتب كود بايثون وشغّله في المتصفح من غير تثبيت.'],
  activate: ['كود التفعيل — E.RS', 'فعّل كورسك بكود الاشتراك.'],
  community: ['المجتمع — E.RS', 'أسئلة ومشاريع طلبة E.RS.'],
  messages: ['الرسائل — E.RS', 'رسايل إدارة E.RS ليك.'],
  store: ['المتجر — E.RS', 'كتب ومذكرات وكروت تفعيل.'],
  notfound: ['الصفحة مش موجودة — E.RS', 'الصفحة اللي بتدور عليها مش موجودة على منصة E.RS.'],
  dashboard: ['لوحتي — E.RS', 'تقدّمك، كورساتك، وحصتك الجاية في منصة E.RS.'],
  'my-courses': ['كورساتي — E.RS', 'كل الكورسات اللي انت مشترك فيها على منصة E.RS.'],
  results: ['نتائجي — E.RS', 'درجاتك في امتحانات منصة E.RS.'],
  bookings: ['حجوزاتي — E.RS', 'حصصك الفردية مع المدرسة.'],
  downloads: ['التحميلات — E.RS', 'المذكرات والملفات اللي نزّلتها من منصة E.RS.'],
  notes: ['مذكراتي — E.RS', 'مذكراتك الشخصية على منصة E.RS.'],
  invoices: ['الفواتير — E.RS', 'سجل مدفوعاتك على منصة E.RS.'],
  library: ['المكتبة — E.RS', 'كتب ومذكرات تقدر تذاكر منها.'],
  grades: ['المسارات — E.RS', 'اختار سنتك الدراسية وشوف كورساتك.'],
  activate: ['كود التفعيل — E.RS', 'فعّل كورسك بكود الاشتراك.'],
};
function setMeta(attr, key, val) {
  let m = document.head.querySelector('meta[' + attr + '="' + key + '"]');
  if (!m) { m = document.createElement('meta'); m.setAttribute(attr, key); document.head.appendChild(m); }
  m.setAttribute('content', val);
}
function setSeo(r) {
  let t = 'E.RS — المهندسة رحمة سامح | أكاديمية البرمجة';
  let d = 'E.RS — أكاديمية المهندسة رحمة سامح لتعليم البرمجة لطلبة أولى وتانية بكالوريا.';
  /* مسار مش معروف = صفحة 404، لازم تاخد عنوانها هي مش عنوان الموقع */
  const known = Object.prototype.hasOwnProperty.call(VIEWS, r.name);
  const base = known ? SEO[r.name] : SEO.notfound;
  if (base) { t = base[0]; d = base[1]; }
  /* المسارات القديمة بالأرقام (#/course/1) لازم تتحوّل لمعرّف الكورس الحقيقي */
  const courseKey = (typeof COURSE_ALIASES !== 'undefined' && COURSE_ALIASES[r.params[0]]) || r.params[0];
  if (r.name === 'course') {
    const c = courseById(courseKey) || COURSES[0];
    if (c) { t = c.title + ' — E.RS | المهندسة رحمة سامح'; d = c.desc; }
  }
  if (r.name === 'lesson') {
    const c = courseById(courseKey) || COURSES[0];
    const l = c && allLessons(c).filter(function (x) { return x.id === r.params[1]; })[0];
    if (l) { t = l.title + ' — ' + (c ? c.title : '') + ' | E.RS'; d = l.summary || d; }
  }
  document.title = t;
  setMeta('name', 'description', d);
  setMeta('property', 'og:title', t);
  setMeta('property', 'og:description', d);
  setMeta('property', 'og:url', SITE_URL + location.pathname);
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
  link.href = SITE_URL + location.pathname;
}

const VIEWS = {};

function normalizeLinks(root) {
  if (!root) return;
  /* لوحة التحكم بتشتغل بالـhash بتاعها — ممنوع نلمس لينكاتها */
  if (document.body && document.body.dataset.app === 'staff') return;
  root.querySelectorAll('a[href^="#/"]').forEach(function (a) {
    a.setAttribute('href', a.getAttribute('href').replace(/^#\//, '/'));
  });
}

function render() {
  const r = parseRoute();
  if (document.body.dataset.app === 'staff') return;
  if (r.name === 'course' && typeof COURSE_ALIASES !== 'undefined' && COURSE_ALIASES[r.params[0]]) {
    location.replace(COURSE_ALIASES[r.params[0]]);
    return;
  }
  if (['teacher', 'admin', 'school'].indexOf(r.name) > -1) { location.replace('/staff/'); return; }
  /* كل صفحات الطالب محتاجة جلسة — أي حد مش مسجل يتحوّل على الدخول */
  const NEEDS_AUTH = ['welcome','dashboard','my-courses','results','community','messages','store','bookings','downloads','activate','notes','invoices','playground','settings','link-google','lesson'];
  if (NEEDS_AUTH.indexOf(r.name) > -1 && !(typeof AUTH !== 'undefined' && AUTH.token())) {
    location.replace('/login?next=' + encodeURIComponent('/' + [r.name].concat(r.params || []).join('/')));
    return;
  }
  /* الربط بجوجل إجباري: الطالب اللي مش مربوط ميشوفش غير شاشة الربط والصفحات العامة */
  const U0 = (typeof AUTH !== 'undefined' && AUTH.user()) || null;
  const NO_GOOGLE_OK = ['home','courses','course','join','login','signup','terms','privacy','contact','search','library','grades','notfound','link-google'];
  if (U0 && U0.role === 'student' && !U0.google && !U0.google_exempt && NO_GOOGLE_OK.indexOf(r.name) < 0) { location.replace('/link-google'); return; }
  state.route = r;
  setSeo(r);
  const view = VIEWS[r.name] || VIEWS.notfound;
  const out = view(r.params);
  const activeKey = r.name;
  $('#app').innerHTML = out.main;
  $('#siteHead').innerHTML = headerHTML(activeKey);
  normalizeLinks($('#app'));
  normalizeLinks($('#siteHead'));
  bindShell();
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  if (typeof out.after === 'function') out.after();
  bindPlayers($('#app'));
}

function bindShell() {
  const t = $('#themeBtn');
  if (t) t.onclick = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    save('theme');
    render();
  };
  const lo = $('#logoutBtn');
  if (lo) lo.onclick = async () => {
    await api('/auth/logout', { body: {} });
    AUTH.clear();
    save('user');
    toast('تم تسجيل الخروج');
    go('#/'); render();
  };
  const nt = $('#navToggle');
  if (nt) nt.onclick = () => $('#navLinks').classList.toggle('open');
}

/* ---------- progress helpers ---------- */
function markDone(courseId, lessonId) {
  const key = courseId + ':' + lessonId;
  if (!state.done.includes(key)) {
    state.done.push(key);
    save('done');
    if (typeof AUTH !== 'undefined' && AUTH.token()) api('/progress', { body: { lessonKey: key } });
  }
}

/* ---------- tiny python-subset runner (playground + lessons) ---------- */
function pyTokens(line) {
  const toks = [];
  let cur = '';
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      cur += ch;
      if (ch === '\\') { cur += line[i + 1] || ''; i++; continue; }
      if (ch === q) { toks.push({ type: 'str', text: cur }); cur = ''; q = null; }
      continue;
    }
    if (ch === '"' || ch === "'") {
      if (cur) toks.push({ type: 'code', text: cur });
      cur = ch; q = ch; continue;
    }
    cur += ch;
  }
  if (cur) toks.push({ type: q ? 'str' : 'code', text: cur });
  return toks;
}

function pyStripComment(line) {
  let out = '';
  for (const t of pyTokens(line)) {
    if (t.type === 'code' && t.text.indexOf('#') >= 0) {
      return out + t.text.slice(0, t.text.indexOf('#'));
    }
    out += t.text;
  }
  return out;
}

function pyMapCode(seg) {
  return seg
    .replace(/\bprint\s*\(/g, '__out(')
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/\bNone\b/g, 'null')
    .replace(/\band\b/g, '&&')
    .replace(/\bor\b/g, '||')
    .replace(/\bnot\b/g, '!')
    .replace(/\bstr\s*\(/g, 'String(')
    .replace(/\bint\s*\(/g, 'parseInt(')
    .replace(/\bfloat\s*\(/g, 'parseFloat(')
    .replace(/\blen\s*\(/g, '__len(')
    .replace(/\bsum\s*\(/g, '__sum(')
    .replace(/\brange\s*\(/g, '__range(')
    .replace(/\babs\s*\(/g, 'Math.abs(')
    .replace(/\bround\s*\(/g, 'Math.round(')
    .replace(/\.append\s*\(/g, '.push(');
}

function pyLine(line) {
  let out = '';
  for (const t of pyTokens(line)) {
    if (t.type === 'str') {
      if (/f$/.test(out)) {
        out = out.slice(0, -1);
        const body = t.text.slice(1, -1).replace(/\{([^{}]+)\}/g, '${$1}').replace(/`/g, '\\`');
        out += '`' + body + '`';
      } else {
        out += t.text;
      }
    } else {
      out += pyMapCode(t.text);
    }
  }
  // python floor division
  out = out.replace(/([A-Za-z0-9_\)\]]+)\s*\/\/\s*([A-Za-z0-9_().\[\]]+)/g, 'Math.floor($1 / $2)');
  return out;
}

function pyHeader(code) {
  if (!/:$/.test(code)) return null;
  const head = code.slice(0, -1).trim();
  let m;
  if ((m = head.match(/^def\s+([A-Za-z_]\w*)\s*\((.*)\)$/))) return 'function ' + m[1] + '(' + m[2] + ') {';
  if (head === 'else') return 'else {';
  if ((m = head.match(/^elif\s+(.*)$/))) return 'else if (' + m[1] + ') {';
  if ((m = head.match(/^if\s+(.*)$/))) return 'if (' + m[1] + ') {';
  if ((m = head.match(/^while\s+(.*)$/))) return 'while (' + m[1] + ') {';
  if ((m = head.match(/^for\s+([A-Za-z_]\w*)\s+in\s+(.*)$/))) return 'for (let ' + m[1] + ' of ' + m[2] + ') {';
  if (/^(class|import|from|with|try|except|lambda)\b/.test(head)) return '!';
  return null;
}

function pyToJs(src) {
  const rows = [];
  const vars = {};
  for (const raw of String(src).replace(/\r/g, '').split('\n')) {
    const line = pyStripComment(raw);
    if (!line.trim()) continue;
    const indent = line.length - line.replace(/^[ \t]+/, '').length;
    const code = pyLine(line.trim());
    const hdr = pyHeader(code);
    if (hdr === '!') return { error: 'خطأ: السطر ده مش مدعوم في المتصفح — جرّب print و if و for و def' };
    if (!hdr) {
      const m = code.match(/^([A-Za-z_]\w*)\s*=(?!=)/);
      if (m) vars[m[1]] = 1;
    }
    rows.push({ indent: indent, code: code, hdr: hdr });
  }

  const out = [];
  const stack = [];
  for (const r of rows) {
    while (stack.length && r.indent <= stack[stack.length - 1]) { stack.pop(); out.push('}'); }
    if (r.hdr) { out.push(r.hdr); stack.push(r.indent); continue; }
    out.push(r.code + (/[;{}]$/.test(r.code) ? '' : ';'));
  }
  while (stack.length) { stack.pop(); out.push('}'); }

  const names = Object.keys(vars).filter((n) => !/^(Math|String|parseInt|parseFloat|JSON)$/.test(n));
  return { code: (names.length ? 'var ' + names.join(', ') + ';\n' : '') + out.join('\n') };
}

function runCode(src) {
  const out = [];
  const push = function () {
    const vals = Array.prototype.slice.call(arguments);
    if (!vals.length) { out.push(''); return; }
    out.push(vals.map(function (v) {
      if (v === undefined || v === null) return 'None';
      if (typeof v === 'object') return JSON.stringify(v);
      return String(v);
    }).join(' '));
  };
  const len = (v) => (v == null ? 0 : v.length != null ? v.length : 0);
  const sum = (a) => (a || []).reduce((x, y) => x + y, 0);
  const range = (a, b) => {
    const s = b === undefined ? 0 : a;
    const e = b === undefined ? a : b;
    const r = [];
    for (let i = s; i < e; i++) r.push(i);
    return r;
  };
  const tr = pyToJs(src);
  if (tr.error) return tr.error;
  try {
    const fn = new Function('__out', '__len', '__sum', '__range', tr.code);
    fn(push, len, sum, range);
    return out.length ? out.join('\n') : '(مفيش مخرجات — جرّب print)';
  } catch (err) {
    return 'خطأ: ' + (err && err.message ? err.message : err);
  }
}


/* ---------- activation codes store ---------- */
function getCodes() { return LS.get('codes', []); }
function saveCodes(list) { LS.set('codes', list); }
function todayISO() { const d = new Date(); return d.toISOString().slice(0, 10); }
function addDaysISO(days) { const d = new Date(); d.setDate(d.getDate() + Number(days || 0)); return d.toISOString().slice(0, 10); }

/* ---------- roles ---------- */
function setRole(r) { state.role = r; save('role'); }

/* ---------- video player: site-branded, watermark, no download/share ---------- */
const VP_ICON = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="5" width="3.4" height="14" rx="1"/><rect x="13.6" y="5" width="3.4" height="14" rx="1"/></svg>',
  vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z"/><path d="M16 9.2a4 4 0 0 1 0 5.6"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z"/><path d="m16.5 9.5 5 5m0-5-5 5"/></svg>',
  fs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5"/><path d="M20 15v5h-5"/><path d="M15 4h5v5"/><path d="M9 20H4v-5"/></svg>'
};
function wmIdentity() {
  const u = state.user || {};
  const name = (u.name || '').trim() || 'عبدالهادي';
  /* the signed-in account's own phone only — مفيش رقم أكاديمية على الشاشة */
  const phone = (u.phone || '').trim();
  return phone ? name + ' · ' + phone : name;
}
function videoPlayer(opts) {
  const o = opts || {};
  const src = o.src || '';
  const label = o.label || '';
  return `<div class="vp-wrap">
    ${label ? `<div class="vp-label">${esc(label)}</div>` : ''}
    <div class="vp${o.vertical ? ' vertical' : ''}" data-vp>
    ${src && !o.vertical ? `<video class="vp-bg" src="${esc(src)}" muted loop playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>` : ''}
    ${src ? `<video class="vp-video" playsinline preload="metadata" src="${esc(src)}"${o.poster ? ` poster="${esc(o.poster)}"` : ''} controlslist="nodownload noplaybackrate noremoteplayback" disablepictureinpicture tabindex="-1"></video>` : `<div class="vp-holder">${ICON.video}<span>${esc(label || 'الفيديو هيظهر هنا')}</span></div>`}
    <button class="vp-big" type="button" aria-label="تشغيل">${VP_ICON.play}</button>
    <div class="vp-wm" data-wm aria-hidden="true">${esc(wmIdentity())}</div>
    <div class="vp-cover" data-cover aria-hidden="true">
      <div class="vp-cover-inner">
        <div class="vp-cover-brand">${ersBadge()}<span>E.RS</span></div>
        <div class="vp-cover-kicker">${esc(o.kicker || 'حصة من منصة E.RS')}</div>
        <div class="vp-cover-title">${esc(o.label || '')}</div>
        <div class="vp-cover-play">${VP_ICON.play}</div>
      </div>
    </div>
    <div class="vp-bar">
      <button class="vp-btn" type="button" data-act="play" aria-label="تشغيل">${VP_ICON.play}</button>
      <div class="vp-track" data-track><div class="vp-buf"></div><div class="vp-fill"></div><span class="vp-knob"></span></div>
      <span class="vp-time" data-time>٠:٠٠ / ٠:٠٠</span>
      <button class="vp-btn" type="button" data-act="mute" aria-label="الصوت">${VP_ICON.vol}</button>
      <div class="vp-vol" data-vol><div class="vp-volfill"></div></div>
      <button class="vp-btn" type="button" data-act="fs" aria-label="ملء الشاشة">${VP_ICON.fs}</button>
    </div>
  </div></div>`;
}
const WM_SPOTS = [[34, 38], [50, 36], [66, 38], [32, 52], [50, 52], [68, 52], [34, 66], [50, 68], [66, 66]];
function bindPlayers(root) {
  const scope = root || document;
  Array.from(scope.querySelectorAll('[data-vp]')).forEach((box) => {
    if (box.dataset.ready) return;
    box.dataset.ready = '1';
    const video = box.querySelector('.vp-video') || box.querySelector('video');
    const bgv = box.querySelector('.vp-bg');
    const big = box.querySelector('.vp-big');
    const cover = box.querySelector('[data-cover]');
    if (cover) cover.onclick = () => { video.play().catch(() => {}); };
    const playBtn = box.querySelector('[data-act="play"]');
    const muteBtn = box.querySelector('[data-act="mute"]');
    const fsBtn = box.querySelector('[data-act="fs"]');
    const track = box.querySelector('[data-track]');
    const fill = box.querySelector('.vp-fill');
    const buf = box.querySelector('.vp-buf');
    const knob = box.querySelector('.vp-knob');
    const timeEl = box.querySelector('[data-time]');
    const volWrap = box.querySelector('[data-vol]');
    const volFill = box.querySelector('.vp-volfill');
    const wm = box.querySelector('[data-wm]');

    box.addEventListener('contextmenu', (e) => e.preventDefault());
    if (video) video.removeAttribute('controls');

    if (wm) {
      let last = 0;
      const move = () => {
        let i = Math.floor(Math.random() * WM_SPOTS.length);
        if (i === last) i = (i + 1) % WM_SPOTS.length;
        last = i;
        wm.style.left = WM_SPOTS[i][0] + '%';
        wm.style.top = WM_SPOTS[i][1] + '%';
      };
      move();
      const timer = setInterval(() => {
        if (!document.body.contains(box)) { clearInterval(timer); return; }
        move();
      }, 6500);
    }
    if (!video) return;

    const fmt = (t) => {
      if (!isFinite(t) || t < 0) t = 0;
      const m = Math.floor(t / 60);
      const s = Math.floor(t % 60);
      return ar(m) + ':' + (s < 10 ? '٠' + ar(s) : ar(s));
    };
    const paint = () => {
      const d = video.duration || 0;
      const p = d ? (video.currentTime / d) * 100 : 0;
      fill.style.width = p + '%';
      knob.style.left = p + '%';
      timeEl.textContent = fmt(video.currentTime) + ' / ' + fmt(d);
      if (video.buffered.length && d) {
        buf.style.width = (video.buffered.end(video.buffered.length - 1) / d) * 100 + '%';
      }
    };
    const setPlayIcon = () => {
      const ic = video.paused ? VP_ICON.play : VP_ICON.pause;
      playBtn.innerHTML = ic;
      big.innerHTML = VP_ICON.play;
      box.classList.toggle('playing', !video.paused);
      const cov = box.querySelector('[data-cover]');
      if (cov) cov.classList.toggle('gone', !video.paused || video.currentTime > 0);
    };
    const toggle = () => {
      if (video.paused) video.play().catch(() => toast('مشغل الفيديو مش قادر يبدأ — جرّب تاني'));
      else video.pause();
    };

    if (bgv) {
      video.addEventListener('play', () => { bgv.play().catch(() => {}); });
      video.addEventListener('pause', () => bgv.pause());
      video.addEventListener('seeked', () => { try { bgv.currentTime = video.currentTime; } catch (e) {} });
      video.addEventListener('loadedmetadata', () => { try { bgv.currentTime = video.currentTime; } catch (e) {} });
    }
    big.onclick = toggle;
    playBtn.onclick = toggle;
    video.onclick = toggle;
    video.addEventListener('play', setPlayIcon);
    video.addEventListener('pause', setPlayIcon);
    video.addEventListener('timeupdate', paint);
    video.addEventListener('progress', paint);
    video.addEventListener('loadedmetadata', () => { paint(); setPlayIcon(); });
    video.addEventListener('ended', () => { setPlayIcon(); box.classList.remove('playing'); });

    const seek = (e) => {
      const r = track.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      if (video.duration) video.currentTime = ratio * video.duration;
      paint();
    };
    track.addEventListener('click', seek);
    let dragging = false;
    track.addEventListener('pointerdown', (e) => { dragging = true; seek(e); });
    window.addEventListener('pointermove', (e) => { if (dragging) seek(e); });
    window.addEventListener('pointerup', () => { dragging = false; });

    const setVolIcon = () => { muteBtn.innerHTML = (video.muted || video.volume === 0) ? VP_ICON.mute : VP_ICON.vol; };
    muteBtn.onclick = () => { video.muted = !video.muted; setVolIcon(); };
    if (volWrap) {
      volWrap.addEventListener('click', (e) => {
        const r = volWrap.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        video.volume = ratio;
        video.muted = ratio === 0;
        volFill.style.width = (ratio * 100) + '%';
        setVolIcon();
      });
    }
    fsBtn.onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (box.requestFullscreen) box.requestFullscreen().catch(() => {});
    };
    setVolIcon();
    setPlayIcon();
    paint();
  });
}

/* ---------- boot ---------- */
document.addEventListener('DOMContentLoaded', () => {
  if (document.body.dataset.app === 'staff') return;
  document.documentElement.setAttribute('data-theme', state.theme);
  $('#siteHead').innerHTML = headerHTML('home');
  $('#siteFooter').innerHTML = footerHTML();
  normalizeLinks($('#siteFooter'));
  bindShell();
  render();

  const intro = $('#intro');
  const seen = LS.get('introSeen', false);
  if (seen || location.hash) { intro.remove(); }
  else {
    LS.set('introSeen', true);
    const kill = () => { intro.classList.add('gone'); setTimeout(() => intro.remove(), 600); };
    setTimeout(kill, 2300);
    intro.addEventListener('click', kill);
  }
});

window.addEventListener('popstate', render);
window.addEventListener('hashchange', render);
/* links are real paths; keep them in-app instead of reloading */
document.addEventListener('click', (e) => {
  if (document.body.dataset.app === 'staff') return;
  const a = e.target && e.target.closest ? e.target.closest('a') : null;
  if (!a) return;
  const href = a.getAttribute('href') || '';
  if (!href || href.charAt(0) === '#' || /^(https?:|mailto:|tel:|javascript:)/i.test(href)) return;
  if (a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  go(href);
});
/* old #/ links land on the real path */
if (location.hash.indexOf('#/') === 0) history.replaceState({}, '', location.hash.replace(/^#/, '') || '/');

/* restore a real session (server token) before the first paint of account state */
function safeRender() {
  if (typeof VIEWS === 'undefined' || typeof VIEWS.home !== 'function') return;
  if (document.body.dataset.app === 'staff') return;
  render();
}
Promise.all([
  bootSession().catch(() => null),
  (typeof loadLessons === 'function' ? loadLessons().catch(() => null) : null)
]).then(safeRender).catch(safeRender);
window.addEventListener('load', safeRender);

/* tables become cards on phones: label each cell from its column header */
function labelTables() {
  document.querySelectorAll('table.table').forEach((t) => {
    const heads = [...t.querySelectorAll('thead th')].map((th) => th.textContent.trim());
    if (!heads.length) return;
    t.querySelectorAll('tbody tr').forEach((tr) => {
      [...tr.children].forEach((td, i) => {
        if (heads[i] && !td.hasAttribute('data-label')) td.setAttribute('data-label', heads[i]);
      });
    });
  });
}
document.addEventListener('DOMContentLoaded', () => {
  labelTables();
  new MutationObserver(labelTables).observe(document.body, { childList: true, subtree: true });
});
