/* ============================================================
   E.RS — staff dashboard (teacher + admin), separate page
   ============================================================ */

const STAFF_SECTIONS = [
  ['overview', 'نظرة عامة', 'grid'],
  ['courses', 'الكورسات', 'book'],
  ['lessons', 'الحصص', 'video'],
  ['students', 'الطلاب', 'users'],
  ['messages', 'الرسائل', 'bell'],
  ['results', 'النتايج', 'chart'],
  ['payments', 'المدفوعات', 'file'],
  ['codes', 'أكواد التفعيل', 'ticket'],
  ['settings', 'الإعدادات', 'gear']
];
const STAFF_ADMIN_ONLY = ['payments', 'codes', 'settings'];
const STAFF_TEACHER = 'رحمة سامح';

const STAFF_STUDENTS = [
  ['آدم محمد', 'أولى بكالوريا', 92, 'النهاردة'],
  ['سلمى محمود', 'أولى بكالوريا', 78, 'أمس'],
  ['يوسف عادل', 'تانية بكالوريا', 64, 'منذ ٣ أيام'],
  ['عمر حسن', 'تانية بكالوريا', 41, 'منذ أسبوع'],
  ['مريم سيد', 'أولى بكالوريا', 88, 'أمس'],
  ['كريم فؤاد', 'تانية بكالوريا', 55, 'منذ ٤ أيام']
];
const STAFF_RESULTS = [
  ['آدم محمد', 'أساسيات البرمجة', 92, 'ممتاز'], ['سلمى محمود', 'أساسيات البرمجة', 78, 'جيد جدًا'],
  ['يوسف عادل', 'بايثون للمبتدئين', 64, 'جيد'], ['مريم سيد', 'أساسيات البرمجة', 88, 'ممتاز'],
  ['كريم فؤاد', 'بايثون للمبتدئين', 55, 'محتاج مراجعة'], ['عمر حسن', 'أساسيات البرمجة', 41, 'محتاج مراجعة']
];

function staffRole() {
  const u = AUTH.user();
  if (!u) return 'admin';
  if (u.role === 'teacher') return 'teacher';
  return LS.get('staffRole', 'admin');   /* admin can preview the teacher view */
}
let SENT = null;       /* رسايل الإدارة المرسلة */
let CODES = null;      /* null = still loading from the server */
let STUDENTS = null;   /* real students, from the server */
let SETTINGS = null;
let STAFF_LESSONS = null; /* كل حصص السيرفر لكل كورس، بترجّع المسودات كمان */

async function loadSent() {
  const r = await api('/admin/messages');
  SENT = r.messages || [];
  return SENT;
}

async function loadCodes() {
  const r = await api('/codes');
  CODES = (r.codes || []).map((c) => ({
    code: c.code, type: c.type, days: c.days, note: c.note,
    used: !!c.used, usedBy: c.used_by || '', usedAt: (c.used_at || '').slice(0, 10),
    created: (c.created_at || '').slice(0, 10)
  }));
  return CODES;
}
async function loadStudents() {
  const r = await api('/students');
  STUDENTS = r.students || [];
  return STUDENTS;
}
async function loadSettings() {
  const r = await api('/settings');
  SETTINGS = r.settings || {};
  return SETTINGS;
}
function staffCourses() {
  return staffRole() === 'teacher' ? COURSES.filter((c) => c.teacher === STAFF_TEACHER) : COURSES;
}
function staffLessonCount() { return staffCourses().reduce((a, c) => a + allLessons(c).length, 0); }

/* حصص السيرفر للبانل: كلها بما فيها المسودات */
async function loadStaffLessons(force) {
  if (STAFF_LESSONS && !force) return STAFF_LESSONS;
  const map = {};
  const list = staffCourses();
  for (let i = 0; i < list.length; i++) {
    map[list[i].id] = await loadAllLessons(list[i].id);
  }
  STAFF_LESSONS = map;
  return map;
}
function staffLessonsOf(courseId) {
  return (STAFF_LESSONS && STAFF_LESSONS[courseId]) ? STAFF_LESSONS[courseId].slice().sort((a, b) => (a.position || 0) - (b.position || 0)) : [];
}

function staffHeader() {
  const role = staffRole();
  return `<header class="site-head"><div class="wrap"><nav class="nav">
    ${logo()}
    <div class="nav-links" id="navLinks">
      <a href="/">الموقع</a>
      <a class="active" href="/staff/">لوحة التحكم</a>
      <a href="#/overview">نظرة عامة</a>
      <a href="#/students">الطلاب</a>
      <a href="#/lessons">الحصص</a>
    </div>
    <div class="nav-actions">
      ${AUTH.isStaff() ? `<div class="role-switch" role="group" aria-label="عرض كـ">
        <a href="#/overview" class="${role === 'teacher' ? 'on' : ''}" onclick="setStaffRole('teacher')">مدرس</a>
        <a href="#/overview" class="${role === 'admin' ? 'on' : ''}" onclick="setStaffRole('admin')">أدمن</a>
      </div>` : ''}
      <button class="icon-btn" id="themeBtn" aria-label="تبديل الوضع">${state.theme === 'dark' ? ICON.sun : ICON.moon}</button>
      <button class="icon-btn nav-toggle" id="navToggle" aria-label="القائمة">${ICON.menu}</button>
    </div>
  </nav></div></header>`;
}
function setStaffRole(r) { LS.set('staffRole', r); }

function staffSidebar(active) {
  const role = staffRole();
  const items = STAFF_SECTIONS.filter(([k]) => role === 'admin' || STAFF_ADMIN_ONLY.indexOf(k) === -1);
  return `<nav class="side-nav">
    <div class="side-brand">${role === 'admin' ? 'لوحة الأدمن' : 'لوحة المدرس'}</div>
    ${items.map(([k, label, ic]) => `<a href="#/${k}" class="${active === k ? 'active' : ''}">${ICON[ic] || ICON.grid}<span>${label}</span></a>`).join('')}
    <a href="/" class="side-exit">${ICON.arrow}<span>رجوع للموقع</span></a>
  </nav>`;
}
function staffFooter() {
  return `<footer class="footer"><div class="wrap footer-inner">
    <div class="row" style="gap:16px">${logo()}<span class="small muted">لوحة تحكم منصة E.RS — للمدرسين والإدارة.</span></div>
    <div class="footer-bottom">
      <span class="tiny muted">كل الحقوق محفوظة E.RS ٢٠٢٦</span>
      <a class="credit" href="https://abdalhady.vercel.app" target="_blank" rel="noopener">Designed &amp; built by <span class="credit-mark"><img class="wm-light" src="/assets/abdalhady-wordmark-light.svg" alt="Abdalhady" width="1024" height="256"><img class="wm-dark" src="/assets/abdalhady-wordmark-on-dark.svg" alt="Abdalhady" width="1024" height="256"></span></a>
    </div>
  </div></footer>`;
}

function sHead(title, sub, action) {
  return `<div class="row-between wrap-row" style="margin-bottom:16px;gap:12px">
    <div><h1>${title}</h1>${sub ? `<p class="small muted">${sub}</p>` : ''}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap">${action || ''}</div>
  </div>`;
}
function sStat(label, value, unit) {
  return `<div class="stat"><div class="label">${label}</div><div class="value">${ar(value)}${unit ? `<small> ${unit}</small>` : ''}</div></div>`;
}

const ST = {};

ST.overview = () => {
  const role = staffRole();
  const courses = staffCourses();
  const name = role === 'teacher' ? STAFF_TEACHER : 'فريق E.RS';
  return `${sHead('أهلاً ' + esc(name), role === 'teacher' ? 'كورساتك وحصصك وطلابك.' : 'كل المنصة في مكان واحد.')}
    <div class="grid grid-4">
      ${sStat('الكورسات', courses.length)}
      ${sStat('الحصص', staffLessonCount())}
      ${sStat('الطلاب', STUDENTS ? STUDENTS.length : '—')}
      ${sStat('النتايج', 0)}
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <a class="card card-pad quick-card" href="#/courses">${ICON.book}<div><div class="qc-t">الكورسات</div><div class="qc-s">${ar(courses.length)} كورس</div></div></a>
      <a class="card card-pad quick-card" href="#/lessons">${ICON.video}<div><div class="qc-t">الحصص</div><div class="qc-s">${ar(staffLessonCount())} حصة</div></div></a>
      <a class="card card-pad quick-card" href="#/students">${ICON.users}<div><div class="qc-t">الطلاب</div><div class="qc-s">${STUDENTS === null ? '…' : ar(STUDENTS.length) + ' طالب'}</div></div></a>
    </div>
    <div class="card" style="margin-top:16px;overflow:hidden">
      <div style="padding:16px 16px 4px"><h3>آخر الحصص</h3></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>الحصة</th><th>الكورس</th><th>المدة</th><th></th></tr></thead>
      <tbody>${courses.filter((c) => allLessons(c).length).slice(0, 5).map((c) => { const l = allLessons(c)[0]; return `<tr><td class="strong">${esc(l.title)}</td><td>${esc(c.title)}</td><td class="mono">${esc(l.dur)}</td><td><a class="btn btn-sm btn-soft" href="#/lesson/${c.id}/${l.id}">تعديل</a></td></tr>`; }).join('') || `<tr><td colspan="4" class="muted">مفيش حصص متنزّلة لسه.</td></tr>`}</tbody></table></div>
    </div>`;
};

ST.courses = () => {
  const courses = staffCourses();
  return `${sHead('الكورسات', ar(courses.length) + ' كورس.')}
    <div class="grid grid-2">
      ${courses.map((c) => `<div class="card card-pad">
        <div class="row-between" style="gap:12px;align-items:flex-start">
          <div><div style="font-weight:800">${esc(c.title)}</div><div class="tiny muted" style="margin-top:4px">${esc(c.grade)} • ${esc(c.term)} • ${ar(allLessons(c).length)} حصة</div></div>
          <span class="tag pink">${esc(c.type)}</span>
        </div>
        <div class="row" style="gap:8px;margin-top:16px;flex-wrap:wrap">
          <a class="btn btn-sm btn-soft" href="/#/course/${c.id}">صفحة الكورس</a>
          <a class="btn btn-sm btn-soft" href="#/lessons">الحصص</a>
        </div>
      </div>`).join('')}
    </div>`;
};

ST.lessons = () => {
  const courses = staffCourses();
  const total = staffLessonCount();
  const courseCards = courses.map((c) => {
    const serverList = staffLessonsOf(c.id);
    const serverIds = serverList.map((s) => s.lessonId);
    const staticOnly = allLessons(c).filter((l) => serverIds.indexOf(l.id) === -1 && !l.server);
    const rows = serverList.map((l, i) => {
      const pub = l.published !== false;
      return `<tr>
        <td class="mono">${ar(i + 1)}</td>
        <td class="strong">${esc(l.title)}</td>
        <td class="mono">${esc(l.dur || '—')}</td>
        <td>${pub ? '<span class="tag ok">منشورة</span>' : '<span class="tag">مسودة</span>'}</td>
        <td><div class="row" style="gap:6px">
          <a class="btn btn-sm btn-soft" href="#/lesson/${c.id}/${l.lessonId}">تعديل</a>
          <a class="btn btn-sm btn-soft" href="/lesson/${c.id}/${l.lessonId}" target="_blank">معاينة</a>
        </div></td></tr>`;
    }).concat(staticOnly.map((l, i) => `<tr>
        <td class="mono">${ar(serverList.length + i + 1)}</td>
        <td class="strong">${esc(l.title)}</td>
        <td class="mono">${esc(l.dur || '—')}</td>
        <td><span class="tag">من ملفات المنصة</span></td>
        <td><span class="tiny muted">مش بتتعدل من هنا</span></td></tr>`)).join('');
    const ls = serverList.concat(staticOnly);
    return `<div class="card" style="margin-bottom:14px;overflow:hidden">
      <div class="row-between" style="padding:16px 18px 6px;gap:10px;flex-wrap:wrap">
        <h3>${esc(c.title)}</h3>
        <a class="btn btn-sm btn-primary" href="#/lesson/${c.id}/new">إضافة حصة</a>
      </div>
      ${ls.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>#</th><th>الحصة</th><th>المدة</th><th>الحالة</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<div style="padding:0 18px 18px"><p class="muted small">لسه مفيش حصص في الكورس ده. اضغط «إضافة حصة» واكتب عنوان الحصة والشرح — هتظهر للطلبة على طول.</p></div>`}
    </div>`;
  }).join('');
  return `${sHead('الحصص', ar(total) + ' حصة في كورساتك.', '')}
    ${courseCards || `<div class="card card-pad muted">مفيش كورسات مربوطة بحسابك.</div>`}`;
};

ST.lesson = (params) => {
  const c = courseById(params[1]) || staffCourses()[0];
  const isNew = !params[2] || params[2] === 'new';
  const srv = !isNew ? staffLessonsOf(c.id).filter((l) => l.lessonId === params[2])[0] : null;
  const stat = !isNew ? allLessons(c).filter((l) => l.id === params[2])[0] : null;
  if (!c) return `${sHead('الحصص', 'اختار كورس الأول.', `<a class="btn btn-outline" href="#/lessons">رجوع</a>`)}
    <div class="card card-pad muted">مفيش كورسات.</div>`;
  if (!isNew && !srv && !stat) return `${sHead('تعديل حصة', 'الحصة مش موجودة.', `<a class="btn btn-outline" href="#/lessons">رجوع</a>`)}
    <div class="card card-pad muted">يمكن اتمسحت. ارجع لقائمة الحصص.</div>`;
  if (stat && !srv) return `${sHead('تعديل حصة', esc(c.title), `<a class="btn btn-outline" href="#/lessons">رجوع</a>`)}
    <div class="card card-pad"><h3>${esc(stat.title)}</h3>
      <p class="muted small" style="margin-top:8px">الحصة دي جاية من ملفات المنصة (كود الموقع) مش من البانل، فمش بتتعدل من هنا. لو عايز تعدّلها، انسخها لحصة في البانل.</p>
      <div class="row" style="gap:8px;margin-top:12px"><a class="btn btn-soft" href="#/lesson/${c.id}/new">اعمل حصة جديدة في البانل</a></div>
    </div>`;
  const v = srv || {};
  const title = isNew ? '' : (v.title || '');
  return `${sHead(isNew ? 'حصة جديدة' : 'تعديل حصة', esc(c.title) + (isNew ? '' : ' • ' + esc(v.dur || '')), `<a class="btn btn-outline" href="#/lessons">رجوع</a>`)}
    <div class="card card-pad">
      <label class="fld"><span>عنوان الحصة *</span><input class="input" id="lesTitle" value="${esc(title)}" placeholder="مثال: المتغيرات والأنواع"></label>
      <label class="fld"><span>المدة</span><input class="input" id="lesDur" value="${esc(v.dur || '')}" placeholder="12 دقيقة"></label>
      <label class="fld"><span>وصف قصير (سطر واحد بيظهر تحت العنوان)</span><input class="input" id="lesSummary" value="${esc(v.summary || '')}"></label>
      <label class="fld"><span>شرح الحصة</span><textarea class="input" id="lesBody" style="min-height:220px" placeholder="اكتب الشرح هنا. سيب سطر فاضي بين كل فقرة.">${esc(v.body || '')}</textarea></label>
      <label class="fld"><span>كود المثال (اختياري)</span><textarea class="input mono" id="lesCode" style="min-height:120px" placeholder="print(&quot;أهلاً&quot;)">${esc(v.code || '')}</textarea></label>
      <label class="fld"><span>الواجب (اختياري)</span><textarea class="input" id="lesHomework" style="min-height:90px">${esc(v.homework || '')}</textarea></label>
      <label class="fld"><span>رابط فيديو (اختياري)</span><input class="input mono" id="lesVideo" value="${esc(v.video || '')}" placeholder="https://..."></label>
      <label class="fld row" style="gap:10px;align-items:center"><input type="checkbox" id="lesPub" ${isNew || v.published !== false ? 'checked' : ''} style="width:18px;height:18px"><span>منشورة (الطلبة يشوفوها)</span></label>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">
        <button class="btn btn-primary" id="lesSave" data-course="${esc(c.id)}" data-lesson="${isNew ? '' : esc(v.lessonId)}">${isNew ? 'أضف الحصة' : 'حفظ التعديلات'}</button>
        ${isNew ? '' : `<a class="btn btn-soft" href="/lesson/${c.id}/${v.lessonId}" target="_blank">معاينة</a><button class="btn btn-outline" id="lesDelete" data-course="${esc(c.id)}" data-lesson="${esc(v.lessonId)}">مسح الحصة</button>`}
      <p class="tiny muted" style="margin-top:10px">الحفظ بيتم على سيرفر المنصة، والطلبة بيشوفوا الحصة المنشورة على طول.</p>
      </div>
    </div>`;
};

ST.students = () => {
  if (STUDENTS === null) return `${sHead('الطلاب', 'بتحميل قائمة الطلبة…')}<div class="card card-pad muted">بتحميل الطلبة من السيرفر…</div>`;
  if (!STUDENTS.length) return `${sHead('الطلاب', 'مفيش طلاب مسجلين لسه.')}<div class="card card-pad muted">أول ما طالب يعمل حساب على المنصة، هيظهر هنا ببياناته وتقدّمه.</div>`;
  return `${sHead('الطلاب', ar(STUDENTS.length) + ' طالب مسجل.')}
  <div class="card" style="overflow:hidden"><div class="table-wrap"><table class="table"><thead><tr><th>الطالب</th><th>السنة</th><th>المحافظة</th><th>المدرسة</th><th>حصص خلّصها</th><th>آخر دخول</th><th></th></tr></thead>
  <tbody>${STUDENTS.map((st) => {
    const pr = st.profile || {};
    return `<tr><td class="strong">${esc(st.name)}${st.delete_requested_at ? ' <span class="tag warn">طلب مسح</span>' : ''}${st.google_exempt ? ' <span class="tag warn">معفي من ربط جوجل</span>' : (st.google ? '' : ' <span class="tag">مش رابط جوجل</span>')}</td>
      <td>${esc(pr.year || '—')}</td>
      <td>${esc(pr.governorate || '—')}</td>
      <td>${esc(pr.school || '—')}</td>
      <td class="mono">${ar(st.done || 0)}</td>
      <td class="muted">${esc((st.last_login || st.created_at || '').slice(0, 10))}</td>
      <td><div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn btn-sm btn-soft" data-reset-student="${esc(st.id)}">باسورد مؤقت</button><button class="btn btn-sm btn-soft" data-exempt-student="${esc(st.id)}" data-exempt="${st.google_exempt ? '1' : '0'}">${st.google_exempt ? 'شيل الإعفاء' : 'إعفاء من جوجل'}</button><button class="btn btn-sm btn-soft" data-del-student="${esc(st.id)}">مسح الحساب</button></div></td></tr>`;
  }).join('')}</tbody></table></div></div>`;
};

ST.messages = () => {
  const sent = SENT || [];
  const audLabel = (m) => m.audience === 'all' ? 'كل الطلبة' : (m.audience === 'grade' ? 'سنة: ' + m.audience_key : 'طالب معيّن');
  return `${sHead('الرسائل', 'ابعت رسالة لطالب أو لسنة كاملة أو للكل — بتظهر في حسابه على المنصة.')}
    <div class="card card-pad" style="margin-bottom:16px">
      <div class="grid grid-2" style="gap:12px">
        <label class="fld"><span>لمين؟</span>
          <select class="input" id="msgAud">
            <option value="all">كل الطلبة</option>
            <option value="grade">سنة دراسية</option>
            <option value="user">طالب معيّن</option>
          </select>
        </label>
        <label class="fld" id="msgKeyWrap" style="display:none"><span>الاختيار</span>
          <select class="input" id="msgKey"></select>
        </label>
      </div>
      <label class="fld"><span>العنوان (اختياري)</span><input class="input" id="msgTitle" placeholder="مثال: حصة بكرة الساعة ٧"></label>
      <label class="fld"><span>نص الرسالة</span><textarea class="input" id="msgBody" style="min-height:110px" placeholder="اكتب الرسالة اللي الطالب هيشوفها في حسابه..."></textarea></label>
      <div class="row-between" style="gap:12px;flex-wrap:wrap">
        <span class="tiny muted">الرسالة بتوصل لحساب الطالب وتظهر له كتنبيه على لوحته.</span>
        <button class="btn btn-primary" id="msgSend">إرسال الرسالة</button>
      </div>
    </div>
    <div class="card" style="overflow:hidden">
      <div style="padding:16px 16px 4px"><h3>الرسايل المبعوتة</h3></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>الرسالة</th><th>لمين</th><th>القراءة</th><th>التاريخ</th></tr></thead>
      <tbody>${SENT === null ? `<tr><td colspan="4" class="muted">بتحميل…</td></tr>` : (sent.length ? sent.map((m) => `<tr>
        <td class="strong">${esc(m.title || m.body.slice(0, 40))}</td>
        <td>${esc(audLabel(m))}</td>
        <td class="mono">${ar(m.reads || 0)}</td>
        <td class="muted">${esc((m.created_at || '').slice(0, 10))}</td>
      </tr>`).join('') : `<tr><td colspan="4" class="muted">مفيش رسايل مبعوتة لسه.</td></tr>`)}</tbody></table></div>
    </div>`;
};

ST.results = () => `${sHead('النتايج', 'درجات اختبارات الطلبة.')}
  <div class="card card-pad muted">مفيش امتحانات مصحّحة لسه — النتايج هتظهر هنا أول ما الطلبة يبدأوا يحلّوا.</div>`;

ST.payments = () => `${sHead('المدفوعات', 'فواتير واشتراكات الطلبة.')}
  <div class="grid grid-3" style="margin-bottom:16px">
    ${sStat('فواتير مدفوعة', INVOICES.filter((i) => i.status === 'مدفوع').length)}
    ${sStat('فواتير متأخرة', INVOICES.filter((i) => i.status !== 'مدفوع').length)}
    ${sStat('إجمالي الفواتير', INVOICES.length)}
  </div>
  <div class="card" style="overflow:hidden"><div class="table-wrap"><table class="table"><thead><tr><th>رقم الفاتورة</th><th>الكورس</th><th>التاريخ</th><th>المبلغ</th><th>الحالة</th></tr></thead>
  <tbody>${INVOICES.map((v) => `<tr><td class="mono">${esc(v.no)}</td><td class="strong">${esc(v.course)}</td><td class="muted">${esc(v.date)}</td><td class="mono">${esc(v.amount)}</td>
  <td><span class="tag ${v.status === 'مدفوع' ? 'ok' : 'warn'}">${esc(v.status)}</span></td></tr>`).join('')}</tbody></table></div></div>`;

ST.codes = () => {
  const codes = CODES || [];
  const available = codes.filter((c) => !c.used).length;
  return `${sHead('أكواد التفعيل', ar(codes.length) + ' كود • ' + ar(available) + ' متاح.', `<button class="btn btn-primary" id="newCode">${ICON.plus} كود جديد</button>`)}
    <div class="card card-pad" style="margin-bottom:16px">
      <h3 style="margin-bottom:12px">كود يدوي</h3>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <input class="input mono" id="manualCode" placeholder="ERS-PREMIUM-ABD" style="flex:1 1 200px;text-align:center;letter-spacing:1px">
        <select class="input" id="manualType" style="flex:0 0 120px"><option>عادي</option><option>بريميم</option></select>
        <select class="input" id="manualDays" style="flex:0 0 150px"><option value="0">مدى الحياة</option><option value="30">٣٠ يوم</option><option value="90">٩٠ يوم</option><option value="180">١٨٠ يوم</option><option value="365">سنة</option></select>
        <input class="input" id="manualNote" placeholder="ملاحظة / اسم صاحب الكود" style="flex:1 1 180px">
        <button class="btn btn-primary" id="addCode">إضافة</button>
      </div>
    </div>
    <div class="codes-grid">
      ${CODES === null ? `<div class="card card-pad muted">بتحميل الأكواد من السيرفر…</div>` : codes.length ? codes.map((c) => `<div class="code-item">
        <div class="code-top"><span class="mono strong">${esc(c.code)}</span><span class="tag ${c.type === 'بريميم' ? 'pink' : ''}">${esc(c.type)}</span></div>
        <div class="code-meta">${c.days ? ar(c.days) + ' يوم' : 'مدى الحياة'} • ${esc(c.note || 'بدون ملاحظة')} • ${esc(c.created || '')}</div>
        <div class="code-foot">
          <span class="tag ${c.used ? 'warn' : 'ok'}">${c.used ? 'مستخدم' : 'متاح'}</span>
          ${c.used && (c.usedBy || c.usedAt) ? `<span class="tiny muted">${esc(c.usedBy || 'طالب')}${c.usedAt ? ' • ' + esc(c.usedAt) : ''}</span>` : ''}
          <span class="row" style="gap:8px"><button class="btn btn-sm btn-soft" data-copy="${esc(c.code)}">نسخ</button><button class="btn btn-sm btn-soft" data-del="${esc(c.code)}">حذف</button></span>
        </div>
      </div>`).join('') : `<div class="card card-pad muted">مفيش أكواد لسه — اضغط «كود جديد» أو اكتب كود يدوي.</div>`}
    </div>`;
};

ST.settings = () => {
  const s = SETTINGS || { name: 'E.RS', email: CONTACT.email, phone: CONTACT.whatsapp, notify: true };
  return `${sHead('الإعدادات', 'بيانات المنصة والتواصل.')}
    <div class="card card-pad" style="max-width:720px">
      <label class="fld"><span>اسم المنصة</span><input class="input" id="stName" value="${esc(s.name)}"></label>
      <label class="fld"><span>إيميل التواصل</span><input class="input" id="stEmail" value="${esc(s.email)}"></label>
      <label class="fld"><span>رقم الدعم</span><input class="input" id="stPhone" value="${esc(s.phone)}"></label>
      <label class="fld row" style="gap:12px;align-items:center"><input type="checkbox" id="stNotify" ${s.notify ? 'checked' : ''} style="width:18px;height:18px"><span>إشعار الطلبة عند نشر حصة</span></label>
      <button class="btn btn-primary" id="stSave">حفظ</button>
    </div>`;
};

function renderStaff() {
  const raw = (location.hash || '#/').replace(/^#\/?/, '');
  const parts = raw.split('/').filter(Boolean);
  let sec = parts[0] || 'overview';
  document.documentElement.setAttribute('data-theme', state.theme);

  /* ---- login gate: nothing behind this page is public ---- */
  if (!AUTH.isStaff()) {
    $('#stHead').innerHTML = staffHeader();
    $('#stSide').innerHTML = '';
    $('#stSide').style.display = 'none';
    document.querySelector('.dash').classList.add('gated');
    $('#stMain').innerHTML = loginCardHTML({ subtitle: 'الدخول للمدرسين والإدارة بس — برقم التليفون والباسورد.' });
    $('#stFooter').innerHTML = staffFooter();
    bindShell();
    bindLoginCard(async (u) => {
      await migrateLocalOnce();
      CODES = null; SETTINGS = null; STUDENTS = null;
      toast('أهلاً ' + (u.name || ''));
      renderStaff();
    });
    return;
  }

  const role = staffRole();
  if (role === 'teacher' && STAFF_ADMIN_ONLY.indexOf(sec) > -1) sec = 'overview';
  document.documentElement.setAttribute('data-theme', state.theme);
  $('#stHead').innerHTML = staffHeader();
  $('#stSide').style.display = '';
  document.querySelector('.dash').classList.remove('gated');
  $('#stSide').innerHTML = staffSidebar(sec);
  if (sec === 'codes' && CODES === null) { loadCodes().then(renderStaff); }
  if (sec === 'settings' && SETTINGS === null) { loadSettings().then(renderStaff); }
  if (sec === 'students' && STUDENTS === null) { loadStudents().then(renderStaff); }
  if (sec === 'messages' && SENT === null) { loadSent().then(renderStaff); }
  if ((sec === 'lessons' || sec === 'lesson') && STAFF_LESSONS === null) { loadStaffLessons().then(renderStaff); }
  if (sec === 'messages' && STUDENTS === null) { loadStudents().then(renderStaff); }
  const fn = ST[sec] || ST.overview;
  $('#stMain').innerHTML = fn(parts);
  $('#stFooter').innerHTML = staffFooter();
  bindShell();
  const nt = $('#navToggle');
  if (nt) nt.onclick = () => $('#navLinks').classList.toggle('open');
  bindPlayers($('#stMain'));
  const save = $('#lesSave');
  if (save) save.onclick = async () => {
    save.disabled = true;
    const courseId = save.dataset.course || parts[1] || '';
    const lessonId = save.dataset.lesson || '';
    const title = $('#lesTitle').value.trim();
    if (!title) { toast('اكتب عنوان الحصة الأول'); $('#lesTitle').focus(); return; }
    const payload = {
      courseId: courseId, lessonId: lessonId, title: title,
      dur: $('#lesDur').value.trim(),
      summary: $('#lesSummary').value.trim(),
      body: $('#lesBody').value,
      code: $('#lesCode').value,
      homework: $('#lesHomework').value,
      video: $('#lesVideo').value.trim(),
      published: $('#lesPub').checked
    };
    /* الترتيب بيتحدد تلقائي: آخر حصة في الكورس + ١ (مفيش حقل يدوي) */
    if (!lessonId) {
      const posList = staffLessonsOf(courseId).map((l) => Number(l.position) || 0);
      payload.position = posList.length ? Math.max.apply(null, posList) + 1 : 1;
    }
    const r = await api(lessonId ? '/lessons/update' : '/lessons', { body: payload });
    toast(lessonId ? 'تم حفظ التعديلات' : 'اتضافت الحصة');
    await loadStaffLessons(true);
    await loadLessons(true);
    if (!lessonId && r.lessonId) { location.hash = '#/lesson/' + courseId + '/' + r.lessonId; }
    renderStaff();
  };
  const del = $('#lesDelete');
  if (del) del.onclick = async () => {
    if (!confirm('تمسح الحصة دي؟ مش هينرجع.')) return;
    del.disabled = true;
    const r = await api('/lessons/delete', { body: { courseId: del.dataset.course, lessonId: del.dataset.lesson } });
    del.disabled = false;
    if (r.error) { toast(r.error); return; }
    toast('اتمسحت الحصة');
    await loadStaffLessons(true);
    await loadLessons(true);
    location.hash = '#/lessons';
    renderStaff();
  };
  $$('[data-reset-student]').forEach((b) => b.onclick = async () => {
    const id = b.dataset.resetStudent;
    const st = (STUDENTS || []).filter((x) => x.id === id)[0] || {};
    if (b.dataset.armed !== '1') {
      b.dataset.armed = '1';
      b.dataset.label = b.textContent;
      b.textContent = 'متأكد؟';
      setTimeout(() => { if (b.dataset.armed === '1') { b.dataset.armed = '0'; b.textContent = b.dataset.label; } }, 4000);
      return;
    }
    b.dataset.armed = '0';
    b.disabled = true;
    const r = await api('/admin/reset-password', { body: { phone: st.phone } });
    b.disabled = false;
    if (r.error) { toast(r.error); return; }
    openModal(`<h3>باسورد مؤقت جاهز</h3>
      <p class="small muted" style="margin:8px 0 12px">ابعت الباسورد ده لـ${esc(st.name || 'الطالب')} — هيتطلب منه يغيّره أول دخول.</p>
      <div class="card card-pad mono" style="font-size:22px;text-align:center;letter-spacing:2px" dir="ltr">${esc(r.temp_password)}</div>
      <button class="btn btn-primary btn-block" style="margin-top:14px" onclick="closeModal()">تم</button>`);
  });

  $$('[data-exempt-student]').forEach((b) => b.onclick = async () => {
    const id = b.dataset.exemptStudent;
    const st = (STUDENTS || []).filter((x) => x.id === id)[0] || {};
    const next = b.dataset.exempt === '1' ? false : true;
    if (next && !confirm('إعفاء ' + (st.name || 'الطالب') + ' من ربط جوجل؟ هيدخل المنصة من غير ربط.')) return;
    b.disabled = true;
    const r = await api('/students/' + encodeURIComponent(id) + '/google-exempt', { body: { exempt: next } });
    b.disabled = false;
    if (r.error) { toast(r.error); return; }
    toast(next ? 'اتعمله إعفاء من ربط جوجل' : 'الإعفاء اتشال');
    STUDENTS = null; await loadStudents(); renderStaff();
  });

  $$('[data-del-student]').forEach((b) => b.onclick = async () => {
    const id = b.dataset.delStudent;
    const st = (STUDENTS || []).filter((x) => x.id === id)[0] || {};
    if (!confirm('مسح حساب ' + (st.name || 'الطالب') + ' وكل بياناته؟ مش هينفع نرجّعه.')) return;
    b.disabled = true;
    const r = await api('/students/' + encodeURIComponent(id) + '/delete', { body: {} });
    b.disabled = false;
    if (r.error) { toast(r.error); return; }
    toast('اتمسح الحساب');
    STUDENTS = null; await loadStudents(); renderStaff();
  });
  const msgAud = $('#msgAud');
  if (msgAud) {
    const fillKey = () => {
      const wrap = $('#msgKeyWrap');
      const sel = $('#msgKey');
      if (!wrap || !sel) return;
      if (msgAud.value === 'all') { wrap.style.display = 'none'; sel.innerHTML = ''; return; }
      wrap.style.display = '';
      if (msgAud.value === 'grade') {
        sel.innerHTML = ['أولى بكالوريا', 'تانية بكالوريا'].map((g) => `<option value="${g}">${g}</option>`).join('');
      } else {
        const list = STUDENTS || [];
        sel.innerHTML = list.length
          ? list.map((st) => `<option value="${esc(st.id)}">${esc(st.name)} — ${esc((st.profile || {}).year || 'بدون سنة')}</option>`).join('')
          : `<option value="">مفيش طلبة مسجلين</option>`;
      }
    };
    msgAud.onchange = fillKey;
    fillKey();
    const send = $('#msgSend');
    if (send) send.onclick = async () => {
      const text = ($('#msgBody').value || '').trim();
      if (!text) { toast('اكتب نص الرسالة'); return; }
      const audience = msgAud.value;
      const key = audience === 'all' ? '' : (($('#msgKey') || {}).value || '');
      if (audience !== 'all' && !key) { toast('اختار مين هيستلم'); return; }
      send.disabled = true;
      const r = await api('/admin/messages', { body: { audience: audience, audienceKey: key, title: ($('#msgTitle').value || '').trim(), body: text } });
      send.disabled = false;
      if (r.error) { toast(r.error); return; }
      toast('اتبعتت لـ ' + ar(r.recipients || 0) + ' طالب');
      $('#msgBody').value = ''; $('#msgTitle').value = '';
      SENT = null; await loadSent(); renderStaff();
    };
  }
  const newCode = $('#newCode');
  if (newCode) newCode.onclick = async () => {
    newCode.disabled = true;
    const r = await api('/codes', { body: {} });
    newCode.disabled = false;
    if (r.error) { toast(r.error); return; }
    toast('اتعمل كود جديد: ' + (r.code ? r.code.code : ''));
    CODES = null; await loadCodes(); renderStaff();
  };
  const addCode = $('#addCode');
  if (addCode) addCode.onclick = async () => {
    const v = ($('#manualCode').value || '').trim().toUpperCase();
    if (!v) { toast('اكتب الكود الأول'); return; }
    addCode.disabled = true;
    const r = await api('/codes', { body: { code: v, type: $('#manualType').value, days: Number($('#manualDays').value), note: ($('#manualNote').value || '').trim() } });
    addCode.disabled = false;
    if (r.error) { toast(r.error); return; }
    toast('اتضاف الكود');
    CODES = null; await loadCodes(); renderStaff();
  };
  $$('[data-copy]').forEach((b) => b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); toast('اتنسخ: ' + b.dataset.copy); }
    catch (e) { toast('مش قادر أنسخ — الكود: ' + b.dataset.copy); }
  });
  $$('[data-del]').forEach((b) => b.onclick = async () => {
    b.disabled = true;
    const r = await api('/codes/' + encodeURIComponent(b.dataset.del), { method: 'DELETE' });
    if (r.error) { toast(r.error); b.disabled = false; return; }
    toast('اتحذف الكود');
    CODES = null; await loadCodes(); renderStaff();
  });
  const st = $('#stSave');
  if (st) st.onclick = async () => {
    st.disabled = true;
    const r = await api('/settings', { body: {
      site_name: $('#stName').value.trim(),
      support_email: $('#stEmail').value.trim(),
      support_phone: $('#stPhone').value.trim(),
      notify_on_publish: $('#stNotify').checked ? '1' : '0'
    } });
    st.disabled = false;
    if (r.error) { toast(r.error); return; }
    SETTINGS = { name: $('#stName').value.trim(), email: $('#stEmail').value.trim(), phone: $('#stPhone').value.trim(), notify: $('#stNotify').checked };
    toast('تم حفظ الإعدادات على السيرفر');
  };
  window.scrollTo({ top: 0 });
}

document.addEventListener('DOMContentLoaded', renderStaff);
window.addEventListener('hashchange', renderStaff);
