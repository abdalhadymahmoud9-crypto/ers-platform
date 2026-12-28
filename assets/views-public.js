/* ============================================================
   E.RS — public views
   ============================================================ */

const PAGE = { courseFilter: { grade: 'الكل', term: 'الكل', lang: 'الكل', type: 'الكل', q: '' }, page: 1, search: '' };

/* ---------------- home ---------------- */
VIEWS.home = () => {
  const featured = COURSES.slice(0, 3);
  return {
    main: `
    <section class="hero"><div class="wrap"><div class="hero-grid">
      <div>
        <span class="eyebrow">${ICON.star} أكاديمية برمجة للطلبة</span>
        <h1>هتكتب كود بإيدك<br>من أول حصة</h1>
        <p class="lead">كورسات برمجة لأولى وتانية بكالوريا — شرح واضح، أمتحانات، ومتابعة يوم بيوم.</p>
        <div class="hero-cta">
          <a class="btn btn-primary btn-lg" href="/signup">احجز مكانك وابدأ</a>
          <a class="btn btn-outline btn-lg" href="/courses">شوف الكورسات</a>
        </div>
      </div>
      <div class="codewin">
        <div class="codewin-head"><span>main.py</span><span class="dots"><i></i><i></i><i></i></span></div>
        <div class="code-body" id="homeCode">
<span class="c"># أول برنامج ليك في E.RS</span>
name = <span class="s">"يوسف"</span>
grade = <span class="s">"أولى بكالوريا"</span>

<span class="k">def</span> <span class="f">welcome</span>(student):
    <span class="k">return</span> <span class="s">"أهلاً "</span> + student + <span class="s">" في E.RS"</span>

<span class="f">print</span>(welcome(name))
        </div>
        <div class="codewin-foot">
          <button class="btn btn-primary" id="runHome">${ICON.play} شغّل</button>
          <span class="out" id="homeOut">النتيجة: أهلاً يوسف في E.RS</span>
        </div>
      </div>
    </div></div></section>

    <section class="section"><div class="wrap">
      <div class="section-head">
        <div><h2 class="section-title">كورساتنا المميزة</h2><p class="section-sub">اختار كورس يناسب سنّك ومستواك وابدأ أول حصة في دقايق.</p></div>
        <a class="link small" href="/courses">كل الكورسات ←</a>
      </div>
      <div class="grid courses-grid">${coursesForMe(featured).map(courseCard).join('')}</div>
    </div></section>

    <section class="section"><div class="wrap">
      <h2 class="section-title">ليه تتعلم مع E.RS؟</h2>
      <div class="grid grid-3" style="margin-top:16px">
        <div class="card card-pad"><div class="ico" style="color:var(--primary);margin-bottom:12px">${ICON.grid}</div>
          <h3>شرح مصري بسيط وواضح</h3><p class="small muted" style="margin-top:8px">محتوى متخصّص لطلبة أولى وتانية بكالوريا، بلغة سهلة ومن غير تعقيد.</p></div>
        <div class="card card-pad"><div style="color:var(--primary);margin-bottom:12px">${ICON.chart}</div>
          <h3>امتحانات ومتابعة مستمرة</h3><p class="small muted" style="margin-top:8px">تقييم فوري بعد كل وحدة عشان تعرف مستواك قبل الامتحان الحقيقي.</p></div>
        <div class="card card-pad"><div style="color:var(--primary);margin-bottom:12px">${ICON.play}</div>
          <h3>تطبيق عملي من أول حصة</h3><p class="small muted" style="margin-top:8px">بتكتب كود وتشوف النتيجة بنفسك بدل الحفظ النظري.</p></div>
      </div>
    </div></section>

    <section class="section"><div class="wrap">
      <div class="card card-pad" style="display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;background:var(--surface-2)">
        <div>
          <h2>جاهز تبدأ أول سطر كود؟</h2>
          <p class="small muted" style="margin-top:8px">سجّل حسابك مجانًا، وابدأ أول حصة في المسار المناسب ليك.</p>
        </div>
        <div class="row cta-row"><a class="btn btn-outline" href="/courses">شوف الكورسات</a><a class="btn btn-primary" href="/signup">ابدأ مجانًا دلوقتي</a></div>
      </div>
    </div></section>`,
    after() {
      const btn = $('#runHome');
      if (btn) btn.onclick = () => {
        $('#homeOut').textContent = 'النتيجة: ' + runCode(DEMO.liveCode);
        toast('اتنفّذ — النتيجة ظهرت في الطرفية');
      };
    }
  };
};

/* ---------------- courses catalogue ---------------- */
function filteredCourses() {
  const f = PAGE.courseFilter;
  const g = myGrade();
  return COURSES.filter((c) =>
    (!g || c.grade === g) &&
    (f.grade === 'الكل' || c.grade === f.grade) &&
    (f.term === 'الكل' || c.term === f.term) &&
    (f.lang === 'الكل' || c.lang === f.lang) &&
    (f.type === 'الكل' || c.type === f.type) &&
    (!f.q || (c.title + ' ' + c.desc + ' ' + c.teacher).includes(f.q))
  );
}

/* الكورسات مفصولة واضحة حسب السنة الدراسية: كل صف ليه عنوانه وكروته */
const GRADE_ORDER = ['أولى بكالوريا', 'تانية بكالوريا'];
function courseGridHTML(list) {
  if (!list.length) {
    return `<div class="card" style="grid-column:1/-1">${emptyState({ icon: 'search', title: 'مفيش كورس مطابق للفلتر ده', sub: 'جرّب تشيل الفلاتر أو تدوّر باسم تاني.', action: '<button class="btn btn-outline" id="resetFilters">شيل الفلاتر</button>' })}</div>`;
  }
  const grades = GRADE_ORDER.filter((g) => list.some((c) => c.grade === g));
  if (grades.length < 2) return `<div class="grid courses-grid">${list.map(courseCard).join('')}</div>`;
  return grades.map((g) => {
    const items = list.filter((c) => c.grade === g);
    return `<div class="grade-block">
      <div class="grade-head"><h2 class="grade-title">${esc(g)}</h2><span class="tag">${ar(items.length)} كورس</span><span class="grade-line"></span></div>
      <div class="grid courses-grid">${items.map(courseCard).join('')}</div>
    </div>`;
  }).join('');
}

VIEWS.courses = () => {
  const list = filteredCourses();
  const per = 6;
  const pages = Math.max(1, Math.ceil(list.length / per));
  const page = Math.min(PAGE.page, pages);
  const slice = list.slice((page - 1) * per, page * per);
  const chip = (group, val, label) =>
    `<button class="chip ${PAGE.courseFilter[group] === val ? 'active' : ''}" data-filter="${group}" data-val="${esc(val)}">${label}</button>`;
  return {
    main: `
    <section class="page-head"><div class="wrap">
      <div class="crumbs"><a href="/">الرئيسية</a><span>/</span><span>الكورسات</span></div>
      <div class="row-between wrap-row">
        <div><h1>كل الكورسات</h1><p>اختار الكورس المناسب لسنتك الدراسية وابدأ تطبيق عملي من أول حصة.</p></div>
        <span class="tag pink">${ar(list.length)} كورس متاح</span>
      </div>
    </div></section>

    <section class="section"><div class="wrap">
      <div class="card card-pad" style="margin-bottom:24px">
        <div class="row" style="gap:8px;margin-bottom:16px">
          <input class="input" id="courseSearch" placeholder="ابحث عن كورس بالاسم أو المدرس..." value="${esc(PAGE.courseFilter.q)}">
          <button class="btn btn-primary" id="courseSearchBtn">${ICON.search} ابحث</button>
        </div>
        <div class="row wrap-row" style="gap:12px 16px">
          ${myGrade()
            ? `<div class="row" style="gap:8px"><span class="tiny muted">السنة</span><span class="tag pink">${esc(myGrade())}</span><a class="tiny accent" href="/welcome">تغيير</a></div>`
            : `<div class="row" style="gap:8px"><span class="tiny muted">السنة</span><div class="chips">${chip('grade', 'الكل', 'الكل')}${chip('grade', 'أولى بكالوريا', 'أولى بكالوريا')}${chip('grade', 'تانية بكالوريا', 'تانية بكالوريا')}</div></div>`}
          <div class="row" style="gap:8px"><span class="tiny muted">الترم</span><div class="chips">${chip('term', 'الكل', 'الكل')}${chip('term', 'الترم الأول', 'الأول')}${chip('term', 'الترم الثاني', 'الثاني')}</div></div>
          <div class="row" style="gap:8px"><span class="tiny muted">اللغة</span><div class="chips">${chip('lang', 'الكل', 'الكل')}${chip('lang', 'عربي', 'عربي')}${chip('lang', 'إنجليزي', 'إنجليزي')}</div></div>
          <div class="row" style="gap:8px"><span class="tiny muted">النوع</span><div class="chips">${chip('type', 'الكل', 'الكل')}${chip('type', 'مسجل', 'مسجّل')}${chip('type', 'مباشر', 'مباشر')}</div></div>
        </div>
      </div>

      ${courseGridHTML(slice)}

      ${pages > 1 ? `<div class="row" style="justify-content:center;gap:8px;margin-top:24px">
        ${Array.from({ length: pages }, (_, i) => `<button class="chip ${page === i + 1 ? 'active' : ''}" data-page="${i + 1}">${ar(i + 1)}</button>`).join('')}
      </div>` : ''}
    </div></section>`,
    after() {
      $$('[data-filter]').forEach((b) => b.onclick = () => {
        PAGE.courseFilter[b.dataset.filter] = b.dataset.val;
        PAGE.page = 1;
        render();
      });
      const s = $('#courseSearch');
      if (s) s.oninput = () => { PAGE.courseFilter.q = s.value.trim(); PAGE.page = 1; };
      const sb = $('#courseSearchBtn');
      if (sb) sb.onclick = () => render();
      if (s) s.onkeydown = (e) => { if (e.key === 'Enter') render(); };
      const rf = $('#resetFilters');
      if (rf) rf.onclick = () => { PAGE.courseFilter = { grade: 'الكل', term: 'الكل', lang: 'الكل', type: 'الكل', q: '' }; render(); };
      $$('[data-page]').forEach((b) => b.onclick = () => { PAGE.page = +b.dataset.page; render(); });
    }
  };
};

/* ---------------- course detail ---------------- */
VIEWS.course = ([id]) => {
  const c = courseById(id) || COURSES[0];
  const g = myGrade();
  if (g && c.grade && c.grade !== g) {
    return {
      main: `<section class="page-head"><div class="wrap">
        <div class="crumbs"><a href="/">الرئيسية</a><span>/</span><a href="/courses">الكورسات</a></div>
        <h1>الكورس ده مش لسنتك</h1><p>الكورس ده لـ${esc(c.grade)}، وانت مسجّل في ${esc(g)}.</p>
      </div></section>
      <section class="section"><div class="wrap"><div class="card card-pad" style="max-width:560px">
        <div style="font-weight:800;margin-bottom:8px">شوف كورسات ${esc(g)}</div>
        <p class="small muted">كل طالب بيشوف محتوى سنته بس.</p>
        <div class="row" style="gap:12px;margin-top:16px;flex-wrap:wrap">
          <a class="btn btn-primary" href="/courses">كورسات ${esc(g)}</a>
          <a class="btn btn-outline" href="/welcome">غيّر سنتك</a>
        </div>
      </div></div></section>`,
      after: () => {}
    };
  }
  const lessons = allLessons(c);
  const done = courseProgress(c);
  const open = c.units.map((u, i) => `
    <div class="card" style="margin-bottom:12px;overflow:hidden">
      <button class="row-between" data-unit="${i}" style="width:100%;background:transparent;border:0;padding:16px 16px;cursor:pointer;font-family:inherit;color:inherit">
        <span style="font-weight:800;font-size:16px">${esc(u.title)}</span>
        <span class="tiny muted">${ar(u.lessons.length)} دروس</span>
      </button>
      <div class="unit-body" id="unit-${i}" style="padding:0 16px 12px">
        ${u.lessons.map((l) => {
          const isDone = state.done.includes(c.id + ':' + l.id);
          return `<div class="lesson-item ${isDone ? 'done' : ''}" style="border-bottom:1px solid var(--line-2);border-radius:0">
            <span class="dot">${isDone ? ICON.check : ''}</span>
            <span style="flex:1">${esc(l.title)}</span>
            <span class="dur">${esc(l.dur)}</span>
            <a class="btn btn-sm btn-soft" href="/lesson/${c.id}/${l.id}">${isDone ? 'راجع' : 'ابدأ'}</a>
          </div>`;
        }).join('')}
      </div>
    </div>`).join('');

  return {
    main: `
    <section class="page-head"><div class="wrap">
      <div class="crumbs"><a href="/">الرئيسية</a><span>/</span><a href="/courses">الكورسات</a><span>/</span><span>${esc(c.title)}</span></div>
    </div></section>
    <section class="section"><div class="wrap">
      <div class="grid split-course">
        <div>
          <div class="card card-pad">
            <div class="row" style="gap:8px;margin-bottom:12px"><span class="tag pink">${esc(c.grade)}</span><span class="tag">${esc(c.term)}</span><span class="tag">${esc(c.type)}</span></div>
            <h1>${esc(c.title)}</h1>
            <p class="muted" style="margin-top:12px;font-size:16px">${esc(c.desc)}</p>
            <div class="row wrap-row" style="gap:16px;margin-top:16px;font-size:14px;color:var(--ink-2)">
              ${c.hours ? `<span class="row" style="gap:8px">${ICON.clock}${ar(c.hours)} ساعات</span>` : ''}
              ${lessons.length ? `<span class="row" style="gap:8px">${ICON.play}${ar(lessons.length)} حصة</span>` : ''}
              ${c.students ? `<span class="row" style="gap:8px">${ICON.users}${ar(c.students)} طالب</span>` : ''}
              ${c.votes ? `<span class="row" style="gap:8px;color:var(--primary)">${ICON.star}${ar(c.rating)} (${ar(c.votes)})</span>` : ''}
            </div>
            <div class="row" style="margin-top:24px;gap:12px;flex-wrap:wrap">
              ${lessons.length ? `<a class="btn btn-primary btn-lg" href="/lesson/${c.id}/${lessons[0].id}">${done ? 'كمّل من حيث وقفت' : 'سجّل في الكورس دلوقتي'}</a>` : `<span class="tag pink">الدروس هتتنزّل قريب</span>`}
              <a class="btn btn-outline btn-lg" href="/my-courses">كورساتي</a>
              <a class="btn btn-outline btn-lg" href="/community/${esc(c.id)}">مجتمع الكورس</a>
            </div>
            ${done ? `<div class="progress-row" style="margin-top:16px"><div class="progress"><span style="width:${done}%"></span></div><span class="pct">${ar(done)}٪ مكتمل</span></div>` : ''}
          </div>

          <div class="card card-pad" style="margin-top:16px;display:flex;align-items:center;gap:16px">
            <div class="avatar lg">${esc(c.teacher[0])}</div>
            <div>
              <div style="font-weight:800">م. ${esc(c.teacher)}</div>
              <div class="small muted">${esc((TEACHERS.find((t) => t.name === c.teacher) || {}).bio || 'مدرّس في أكاديمية E.RS')}</div>
            </div>
          </div>

          <h2 class="section-title" style="margin:24px 0 16px">محتوى الكورس</h2>
          ${open || `<div class="card">${emptyState({ icon: 'play', title: 'الدروس هتتنزّل قريب', sub: 'منهج الترم التاني لسه بيتحضّر. أول ما م. رحمة تنزّل أول حصة هتلاقيها هنا، وهتوصلك رسالة في «الرسائل».', action: '<a class="btn btn-outline" href="/messages">شوف الرسائل</a>' })}</div>`}
        </div>

        <aside class="card card-pad course-aside">
          <div class="tiny muted">سعر الكورس</div>
          <div style="font-size:30px;font-weight:800;color:var(--primary)">${c.price ? ar(c.price) + ' ج.م' : 'مجاني'}</div>
          <div class="tiny muted" style="margin-bottom:16px">${c.price ? 'فترة محدودة' : 'مجاني بالكامل للطلبة'}</div>
          <div class="divider"></div>
          <ul style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:12px;font-size:14px">
            <li class="row" style="gap:8px"><span class="accent">${ICON.check}</span>${ar(lessons.length)} حصة فيديو مسجّلة</li>
            <li class="row" style="gap:8px"><span class="accent">${ICON.check}</span>ملخصات ومذكرات قابلة للتحميل</li>
            <li class="row" style="gap:8px"><span class="accent">${ICON.check}</span>تمارين وامتحانات بعد كل وحدة</li>
            <li class="row" style="gap:8px"><span class="accent">${ICON.check}</span>متابعة مباشرة من المدرس</li>
          </ul>
          ${lessons.length ? `<a class="btn btn-primary btn-block" style="margin-top:16px" href="/lesson/${c.id}/${lessons[0].id}">ابدأ الكورس ${c.price ? '' : 'مجانًا'}</a>` : `<div class="btn btn-soft btn-block" style="margin-top:16px;opacity:.75;cursor:default">الدروس هتتنزّل قريب</div>`}
          <button class="btn btn-soft btn-block" style="margin-top:8px" id="shareBtn">شارك الكورس</button>
        </aside>
      </div>
    </div></section>`,
    after() {
      $$('[data-unit]').forEach((b) => b.onclick = () => {
        const body = $('#unit-' + b.dataset.unit);
        body.classList.toggle('hidden');
      });
      const sh = $('#shareBtn');
      if (sh) sh.onclick = () => {
        const url = location.href;
        if (navigator.share) navigator.share({ title: c.title, url }).catch(() => {});
        else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('اتنسخ لينك الكورس'));
        else toast(url);
      };
    }
  };
};

/* ---------------- search ---------------- */
VIEWS.search = () => {
  const q = PAGE.search.trim();
  const courses = q ? COURSES.filter((c) => (c.title + ' ' + c.desc + ' ' + c.teacher + ' ' + c.grade).includes(q)).slice(0, 6) : [];
  const books = q ? BOOKS.filter((b) => (b.title + b.author).includes(q)) : [];
  const teachers = q ? TEACHERS.filter((t) => (t.name + t.role).includes(q)) : [];
  const total = courses.length + books.length + teachers.length;
  return {
    main: `
    <section class="page-head"><div class="wrap">
      <h1>البحث</h1><p>دوّر على كورس، كتاب، أو مدرّس في كل المنصة.</p>
      <div class="card card-pad" style="margin-top:16px">
        <div class="row" style="gap:12px">
          <input class="input" id="q" placeholder="اكتب كلمة... مثل: بايثون، أمن سيبراني، رحمة" value="${esc(PAGE.search)}" style="font-size:16px;padding:16px 16px">
          <button class="btn btn-primary btn-lg" id="go">${ICON.search} ابحث</button>
        </div>
        <div class="chips" style="margin-top:12px">
          ${['بايثون', 'أمن سيبراني', 'ويب', 'رحمة', 'الذكاء الاصطناعي'].map((s) => `<button class="chip" data-s="${esc(s)}">${esc(s)}</button>`).join('')}
        </div>
      </div>
    </div></section>
    <section class="section"><div class="wrap">
      ${q ? `<p class="small muted" style="margin-bottom:16px">${ar(total)} نتيجة لكلمة «${esc(q)}»</p>` : `<p class="small muted" style="margin-bottom:16px">اكتب كلمة وابدأ البحث.</p>`}
      ${courses.length ? `<h2 class="section-title" style="margin-bottom:12px">كورسات</h2><div class="grid courses-grid">${courses.map(courseCard).join('')}</div>` : ''}
      ${books.length ? `<h2 class="section-title" style="margin:24px 0 12px">كتب</h2><div class="grid grid-3">${books.map(bookCard).join('')}</div>` : ''}
      ${teachers.length ? `<h2 class="section-title" style="margin:24px 0 12px">مدرّسين</h2><div class="grid grid-3">${teachers.map((t) => `<div class="card card-pad row" style="gap:12px"><div class="avatar lg">${esc(t.initial)}</div><div><div style="font-weight:800">${esc(t.name)}</div><div class="small muted">${esc(t.role)}</div><div class="tiny muted" style="margin-top:4px">${ar(t.courses)} كورس</div></div></div>`).join('')}</div>` : ''}
      ${q && !total ? `<div class="card card-pad empty-state">${ICON.search}<p>مفيش نتائج للكلمة دي. جرّب كلمة أبسط.</p></div>` : ''}
    </div></section>`,
    after() {
      const run = () => { PAGE.search = $('#q').value; render(); };
      $('#go').onclick = run;
      $('#q').onkeydown = (e) => { if (e.key === 'Enter') run(); };
      $$('[data-s]').forEach((b) => b.onclick = () => { PAGE.search = b.dataset.s; render(); });
    }
  };
};

/* ---------------- library ---------------- */
function bookCard(b) {
  return `<article class="card course-card">
    <div class="course-top" style="height:96px">${ICON[b.icon] || ICON.book}</div>
    <div class="course-body">
      <h3>${esc(b.title)}</h3>
      <p>${esc(b.author)} • ${ar(b.pages)} صفحة</p>
      <div class="course-meta"><span class="tag ok">${esc(b.tag)}</span><span class="tiny">PDF</span></div>
    </div>
    <button class="btn btn-primary" data-book="${esc(b.title)}">تحميل الكتاب</button>
  </article>`;
}

VIEWS.library = () => ({
  main: `
  <section class="page-head"><div class="wrap">
    <div class="crumbs"><a href="/">الرئيسية</a><span>/</span><span>المكتبة</span></div>
    <h1>المكتبة</h1><p>كتب ومذكرات تقدر تذاكر منها في أي وقت.</p>
  </div></section>
  <section class="section"><div class="wrap" style="max-width:760px">
    <div class="card card-pad">
      <div style="font-weight:800;margin-bottom:4px">المكتبة لسه فاضية</div>
      <p class="small muted">م. رحمة بتنزّل المذكرات والملفات بنفسها — أول ما تنزّل حاجة هتلاقيها هنا جاهزة للتحميل.</p>
      <a class="btn btn-outline" style="margin-top:16px" href="/courses">شوف الكورسات</a>
    </div>
  </div></section>`
});

/* ---------------- terms ---------------- */
/* ---------------- terms ---------------- */
VIEWS.terms = () => ({
  main: `
  <section class="page-head"><div class="wrap">
    <div class="crumbs"><a href="/">الرئيسية</a><span>/</span><span>الشروط والأحكام</span></div>
    <h1>الشروط والأحكام</h1><p>آخر تحديث: ٢٠ ديسمبر ٢٠٢٦</p>
  </div></section>
  <section class="section"><div class="wrap" style="max-width:860px">
    <div class="card card-pad">
      ${[
        ['١. استخدام المنصة', 'منصة E.RS مخصّصة لتعليم البرمجة للطلبة. باستخدامك للمنصة أنت توافق على استخدام المحتوى للتعلم الشخصي فقط، ومن غير إعادة نشره أو بيعه.'],
        ['٢. الحساب والمسؤولية', 'أنت مسؤول عن سرية بيانات حسابك. أي نشاط يتم من خلال حسابك يُنسب إليك، ولو لاحظت استخدام غير مصرّح بيه بلّغنا فورًا.'],
        ['٣. المحتوى والملكية الفكرية', 'كل الفيديوهات والمذكرات والتمارين ملك لمنصة E.RS ومدرسيها. يُمنع تحميل المحتوى وإعادة توزيعه خارج المنصة.'],
        ['٤. الدفع والاسترجاع', 'الاشتراكات تُدفع مقدّمًا لكل ترم. يمكن طلب استرجاع كامل خلال ٧ أيام من الدفع لو لم تشاهد أكثر من حصتين.'],
        ['٥. التعديلات على الخدمة', 'قد نضيف أو نعدّل ميزات المنصة أو مواعيد البث. أي تغيير مؤثر بنبلّغ بيه الطلبة قبل تنفيذه.']
      ].map(([t, b]) => `<div style="padding:16px 0;border-bottom:1px solid var(--line-2)"><h3 style="margin-bottom:8px">${t}</h3><p class="small muted">${b}</p></div>`).join('')}
      <p class="form-note" style="margin-top:16px">لو عندك سؤال عن الشروط، كلّمنا على <a href="mailto:${esc(CONTACT.email)}">${esc(CONTACT.email)}</a> أو واتساب <a href="https://wa.me/${CONTACT.whatsapp.replace(/^\+/, '')}" target="_blank" rel="noopener" dir="ltr">${esc(CONTACT.whatsappDisplay)}</a>.</p>
    </div>
  </div></section>`
});


/* ---------------- contact ---------------- */
VIEWS.contact = () => ({
  main: `
  <section class="page-head"><div class="wrap">
    <div class="crumbs"><a href="/">الرئيسية</a><span>/</span><span>تواصل معنا</span></div>
    <h1>تواصل معنا</h1><p>عندك سؤال عن الكورسات أو الاشتراك، أو مشكلة في حسابك؟ إحنا هنا.</p>
  </div></section>
  <section class="section"><div class="wrap" style="max-width:860px">
    <div class="grid grid-2" style="gap:14px">
      <div class="card card-pad">
        <div class="row" style="gap:10px;align-items:center;color:var(--primary);font-weight:800">${ICON.bell} رسائل المنصة</div>
        <p class="small muted" style="margin-top:8px">أسرع طريقة للوصول لنا لو عندك حساب. اكتب رسالتك من صفحة «الرسائل» والرد بيوصلك هناك.</p>
        <a class="btn btn-primary" style="margin-top:12px" href="/messages">افتح الرسائل</a>
      </div>
      <div class="card card-pad" id="contactDirect">
        <div class="row" style="gap:10px;align-items:center;color:var(--primary);font-weight:800">تواصل مباشر</div>
        <p class="small muted" style="margin-top:8px" id="contactDirectBody">لو مش قادر تدخل على حسابك، اكتب لنا وهنرد عليك في أقرب وقت.</p>
        <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap" id="contactBtns"></div>
      </div>
    </div>
    <div class="card card-pad" style="margin-top:14px">
      <h3 style="margin-bottom:8px">قبل ما تبعت</h3>
      <p class="small muted">لو المشكلة في الدخول، اكتب رقم التليفون اللي مسجّل بيه. لو المشكلة في كود التفعيل، ابعته مع الرسالة. ولو سؤالك عن الكورس، اكتب اسم الكورس.</p>
    </div>
  </div></section>`,
  after: async () => {
    const box = $('#contactBtns');
    const body = $('#contactDirectBody');
    if (!box) return;
    let info = null;
    try {
      const r = await api('/public-info', { keepSession: true });
      if (r && !r.error) info = r;
    } catch (e) {}
    const phone = String((info && info.contact_phone) || CONTACT.whatsapp).replace(/[^\d+]/g, '');
    const email = String((info && info.contact_email) || CONTACT.email).trim();
    const btns = [];
    if (phone) btns.push(`<a class="btn btn-primary" href="https://wa.me/${phone.replace(/^\+/, '')}" target="_blank" rel="noopener">واتساب</a>`);
    if (email) btns.push(`<a class="btn btn-soft" href="mailto:${email}">إيميل</a>`);
    if (btns.length) {
      box.innerHTML = btns.join('');
      if (body) body.innerHTML = 'لو مش قادر تدخل على حسابك، كلّمنا على:'
        + `<br><span class="mono" dir="ltr" style="display:inline-block;white-space:nowrap">${esc(CONTACT.email)}</span>`
        + `<br><span class="mono" dir="ltr" style="display:inline-block;white-space:nowrap">${esc(CONTACT.whatsappDisplay)}</span>`;
    }
  }
});

/* ---------------- privacy ---------------- */
VIEWS.privacy = () => ({
  main: `
  <section class="page-head"><div class="wrap">
    <div class="crumbs"><a href="/">الرئيسية</a><span>/</span><span>سياسة الخصوصية</span></div>
    <h1>سياسة الخصوصية</h1><p>آخر تحديث: ٢٧ ديسمبر ٢٠٢٦</p>
  </div></section>
  <section class="section"><div class="wrap" style="max-width:860px">
    <div class="card card-pad">
      <p class="small muted" style="margin-bottom:8px">الصفحة دي بتقول بالتفصيل إيه البيانات اللي منصة E.RS بتجمعها عنك، وليه، ومين بيشوفها، وإزاي تطلب مسحها.</p>
      ${[
        ['١. البيانات اللي بنجمعها',
          'عند إنشاء الحساب: الاسم، رقم التليفون، والباسورد. الباسورد بيتخزّن مشفّر (PBKDF2-SHA256) ومحدش يقدر يقراه — لا إحنا ولا أي حد تاني.\n' +
          'عند إكمال بياناتك: السن، السنة الدراسية (أولى/تانية بكالوريا)، المحافظة، المدرسة، والعنوان.\n' +
          'لو ربطت حسابك بجوجل: الإيميل ومعرّف حساب جوجل بس. مش بنشوف إيميلاتك ولا ملفاتك ولا أي حاجة تانية في حسابك.\n' +
          'تقدّمك على المنصة: الدروس اللي خلّصتها، الأكواد اللي فعّلتها، ومواعيد دخولك.\n' +
          'بيانات تقنية للحماية: نوع المتصفح، ووقت كل محاولة دخول ونتيجتها (نجحت ولا لأ) مع عنوان IP — عشان نحمي حسابك من محاولات الدخول الغلط.'],
        ['٢. ليه بنجمعها',
          'عشان نعرض لك كورساتك وتقدّمك، والمدرسين يتابعوا مستواك، ونأمّن حسابك، ونبلّغك بأي حصة أو درس جديد. مفيش أي استخدام تاني.'],
        ['٣. مين بيشوفها',
          'أنت، ومدرسين وإدارة E.RS من لوحة التحكم الداخلية. مش بنبيع بياناتك ومش بنشاركها مع أي طرف تالت لأغراض الدعاية أو التسويق.\n' +
          'الاستضافة وقاعدة البيانات على Cloudflare (Pages + Workers + D1)، وبتُستخدم لتشغيل المنصة بس.\n' +
          'لما تدخل بحساب جوجل، جوجل بتشارك معانا اسمك وإيميلك — العملية دي بتحصل على سيرفرات جوجل وبتخضع لسياسة خصوصيتهم.'],
        ['٤. مدة الاحتفاظ',
          'بنحتفظ ببياناتك طول ما حسابك شغّال. لو طلبت مسح الحساب، بنمسح بياناتك (التقدّم، الجلسات، الأكواد المفعّلة، وبيانات الحساب) خلال ٧ أيام عمل، ومش بنحتفظ بأي نسخة بعد كده إلا لو في التزام قانوني.'],
        ['٥. مسح الحساب',
          'من داخل حسابك: «لوحتي» ← «حسابك» ← «طلب مسح الحساب». الطلب بيوصل للإدارة وبيتنفّذ خلال ٧ أيام عمل.\n' +
          'ولو مش قادر تدخل على حسابك، كلّم إدارة الأكاديمية من صفحة «تواصل» وهنمسح الحساب بنفس الطريقة.'],
        ['٦. سن المستخدم',
          'المنصة معمولة لطلبة المرحلة الثانوية (أولى وتانية بكالوريا). لو الطالب أقل من ١٥ سنة، لازم موافقة ولي الأمر على إنشاء الحساب.'],
        ['٧. الكوكيز والتخزين المحلي',
          'بنستخدم تخزين المتصفح (localStorage) لحاجتين بس: إنك تفضل مسجّل دخول، وتفضيل الوضع الفاتح/الغامق. مفيش كوكيز إعلانية ولا أدوات تتبّع من طرف تالت.'],
        ['٨. تعديلات السياسة',
          'لو غيّرنا حاجة في السياسة، بنكتبها هنا وبنحدّث تاريخ آخر تعديل فوق. التغييرات المهمة بنبلّغ بيها الطلبة على المنصة.']
      ].map(([t, b]) => `<div style="padding:16px 0;border-bottom:1px solid var(--line-2)"><h3 style="margin-bottom:8px">${t}</h3>${b.split('\n').map((line) => `<p class="small muted" style="margin-bottom:8px">${line}</p>`).join('')}</div>`).join('')}
      <p class="form-note" style="margin-top:16px">لو عندك سؤال عن بياناتك، اكتب لنا من صفحة <a href="/terms" style="color:var(--primary);font-weight:700">تواصل</a>.</p>
    </div>
  </div></section>`
});

/* ---------------- join us ---------------- */
VIEWS.join = () => ({
  main: `
  <section class="hero" style="padding-top:24px"><div class="wrap">
    <span class="eyebrow">${ICON.star} عن E.RS</span>
    <h1 style="max-width:720px">منصة برمجة للطلبة،<br>من أول سطر كود لحد أول مشروع.</h1>
    <p class="lead">E.RS بتعلّم البرمجة والأمن السيبراني لطلبة أولى وتانية بكالوريا بلغة بسيطة وتطبيق عملي، مع متابعة حقيقية من مدرسين متخصصين.</p>
    <div class="hero-cta"><a class="btn btn-primary btn-lg" href="/signup">أنشئ حسابك</a><a class="btn btn-outline btn-lg" href="/courses">استعرض الكورسات</a></div>
  </div></section>

  <section class="section"><div class="wrap"><div class="grid grid-3">
    ${[
      ['شرح مصري واضح', 'بنشرح بالفهم مش بالحفظ، وبأمثلة من حياة الطالب اليومية.', 'grid'],
      ['متابعة مستمرة', 'تقييم بعد كل وحدة وتقارير تقدّم بتوصل لولي الأمر.', 'chart'],
      ['تطبيق عملي', 'كل حصة فيها كود بيتكتب ويتنفّذ قدام الطالب.', 'play']
    ].map(([t, d, ic]) => `<div class="card card-pad"><div style="color:var(--primary);margin-bottom:12px">${ICON[ic]}</div><h3>${t}</h3><p class="small muted" style="margin-top:8px">${d}</p></div>`).join('')}
  </div></div></section>

  <section class="section"><div class="wrap">
    <div class="card card-pad" style="background:var(--surface-2)">
      <h2>جاهز تبدأ معانا؟</h2>
      <div class="grid grid-3" style="margin-top:16px">
        ${[['١', 'أنشئ حسابك', 'برقم موبايلك وكلمة سر بسيطة.'], ['٢', 'اختار كورسك', 'حسب سنتك ومستواك.'], ['٣', 'ابدأ أول حصة', 'فيديو + كود + اختبار.']].map(([n, t, d]) => `<div><div style="font-size:14px;font-weight:800;color:var(--primary)">خطوة ${n}</div><div style="font-weight:800;margin-top:4px">${t}</div><div class="small muted">${d}</div></div>`).join('')}
      </div>
      <a class="btn btn-primary btn-lg" style="margin-top:24px" href="/signup">ابدأ الآن</a>
    </div>
  </div></section>`
});

/* ---------------- auth (real: phone + password on the server) ---------------- */
VIEWS.login = () => ({
  main: `<section class="section"><div class="wrap">
    ${loginCardHTML({ title: 'تسجيل الدخول', subtitle: 'برقم التليفون والباسورد — للطلبة والمدرسين والإدارة.' })}
    <div style="max-width:460px;margin:16px auto 0;text-align:center">
      <div class="tiny muted" style="margin-bottom:12px">أو</div>
      <div id="gBtn" style="display:flex;justify-content:center"></div>
      <p class="tiny muted" id="gNote" style="margin-top:8px"></p>
      <p class="small muted" style="margin-top:16px">مفيش حساب؟ <a href="/signup" style="color:var(--primary);font-weight:700">أنشئ حساب جديد</a></p>
    </div>
  </div></section>`,
  after: () => {
    bindLoginCard(async (u) => {
      await migrateLocalOnce();
      afterAuth(u);
    });
    bindGoogleLogin();
  }
});

function bindGoogleLogin() {
  const box = document.getElementById('gBtn');
  const note = document.getElementById('gNote');
  mountGoogleButton(box, (resp) => {
    if (!resp || !resp.credential) return;
    askPasswordThenGoogle(resp.credential);
  }).then((ok) => {
    if (!ok && note) note.textContent = 'الدخول بجوجل هيتفعّل قريب.';
  });
}

/* Google alone never signs in: the account password is asked too */
function askPasswordThenGoogle(credential) {
  openModal(`
    <h3>خطوة أخيرة</h3>
    <p class="small muted" style="margin:8px 0 16px">اتأكدنا من حساب جوجل. اكتب باسورد حسابك على E.RS عشان ندخّلك.</p>
    <div class="field"><label>الباسورد</label>
      <div class="pass-wrap"><input class="input" type="password" id="gPass" placeholder="الباسورد" autocomplete="current-password"><button type="button" class="pass-toggle" data-eye>${ICON.eye}</button></div>
    </div>
    <p class="form-note" id="gMsg" style="display:none"></p>
    <button class="btn btn-primary btn-block" id="gGo">دخول</button>
    <button class="btn btn-outline btn-block" style="margin-top:8px" onclick="closeModal()">إلغاء</button>`);
  const eye = document.querySelector('#gPass + .pass-toggle, [data-eye]');
  if (eye) eye.onclick = () => { const i = document.getElementById('gPass'); i.type = i.type === 'password' ? 'text' : 'password'; };
  document.getElementById('gGo').onclick = async () => {
    const pass = document.getElementById('gPass').value;
    const msg = document.getElementById('gMsg');
    if (pass.length < 8) { msg.style.display = ''; msg.textContent = 'الباسورد لازم ٨ حروف على الأقل'; return; }
    const btn = document.getElementById('gGo');
    btn.disabled = true;
    const r = await api('/auth/google', { body: { credential, password: pass } });
    btn.disabled = false;
    if (r.error) {
      msg.style.display = '';
      msg.textContent = r.error;
      return;
    }
    AUTH.set(r.token, r.user);
    await migrateLocalOnce();
    closeModal();
    toast('أهلاً ' + (r.user.name || ''));
    afterAuth(r.user);
  };
}

VIEWS.signup = () => ({
  main: `<section class="section"><div class="wrap">
    <div class="card card-pad" style="max-width:520px;margin:0 auto">
      <h1>أنشئ حسابك</h1>
      <p class="small muted" style="margin:8px 0 16px">اسمك ورقم تليفونك وباسورد — وبعدها تكمّل بياناتك وتربط حسابك بجوجل.</p>
      <form id="suForm">
        <div class="field"><label>الاسم</label><input class="input" id="suName" placeholder="اسمك بالكامل" required></div>
        <div class="field"><label>رقم التليفون</label><input class="input mono" id="suPhone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="username" required></div>
        <div class="field"><label>الباسورد</label>
          <div class="pass-wrap"><input class="input" type="password" id="suPass" placeholder="٨ حروف على الأقل" autocomplete="new-password" minlength="8"><button type="button" class="pass-toggle" data-eye>${ICON.eye}</button></div>
        </div>
        <div class="field"><label>تأكيد الباسورد</label>
          <div class="pass-wrap"><input class="input" type="password" id="suPass2" placeholder="نفس الباسورد" minlength="8"><button type="button" class="pass-toggle" data-eye>${ICON.eye}</button></div>
        </div>
        <label class="small muted" style="display:flex;gap:8px;align-items:flex-start;margin:0 0 12px;line-height:24px">
          <input type="checkbox" id="suTerms" style="margin-top:6px;width:16px;height:16px;flex:0 0 auto">
          <span>أوافق على <a href="/terms" style="color:var(--primary);font-weight:700">الشروط والأحكام</a> و<a href="/privacy" style="color:var(--primary);font-weight:700">سياسة الخصوصية</a></span>
        </label>
        <p class="form-note" id="suMsg" style="display:none"></p>
        <button class="btn btn-primary btn-block btn-lg" type="submit" id="suBtn">إنشاء الحساب</button>
      </form>
      <p class="small muted" style="margin-top:16px">عندك حساب؟ <a href="/login" style="color:var(--primary);font-weight:700">سجّل دخول</a></p>
    </div>
  </div></section>`,
  after: () => {
    $$('[data-eye]').forEach((b) => b.onclick = () => {
      const inp = b.parentElement.querySelector('input');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });
    const f = $('#suForm');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const msg = $('#suMsg');
      const say = (t) => { msg.style.display = ''; msg.textContent = t; };
      const name = $('#suName').value.trim();
      const phone = normPhoneInput($('#suPhone').value);
      const pass = $('#suPass').value;
      if (name.length < 2) return say('اكتب اسمك');
      if (!phone) return say('اكتب رقم التليفون صح');
      if (pass.length < 8) return say('الباسورد لازم ٨ حروف على الأقل');
      if (pass !== $('#suPass2').value) return say('الباسورد مش متطابق');
      if (!$('#suTerms').checked) return say('لازم توافق على الشروط والأحكام الأول');
      const btn = $('#suBtn');
      btn.disabled = true;
      const r = await api('/auth/signup', { body: { name, phone, password: pass } });
      btn.disabled = false;
      if (r.error) return say(r.error);
      AUTH.set(r.token, r.user);
      save('user');
      await migrateLocalOnce();
      toast('أهلاً ' + name);
      go('/link-google');
    };
  }
});

/* ---------------- first-time profile ---------------- */
const GOVS = ['القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'البحر الأحمر', 'البحيرة', 'الفيوم', 'الغربية', 'الإسماعيلية', 'المنوفية', 'المنيا', 'القليوبية', 'الوادي الجديد', 'السويس', 'أسوان', 'أسيوط', 'بني سويف', 'بورسعيد', 'دمياط', 'الشرقية', 'جنوب سيناء', 'كفر الشيخ', 'مطروح', 'الأقصر', 'قنا', 'شمال سيناء', 'سوهاج'];

/* ---------------- ربط جوجل الإجباري ---------------- */
VIEWS['link-google'] = () => {
  const u = (typeof AUTH !== 'undefined' && AUTH.user()) || {};
  return {
    main: `<section class="section"><div class="wrap">
      <div class="card card-pad" style="max-width:520px;margin:0 auto">
        <h1>اربط حسابك بجوجل</h1>
        <p class="small muted" style="margin:8px 0 18px">${u.name ? esc(u.name) + '، ' : ''}ربط جوجل خطوة إلزامية قبل ما تدخل الكورسات — بيأمّن حسابك وبيخليك تستعيده بسهولة. اضغط الزر واختار حساب جوجل بتاعك.</p>
        <div id="lgGoogle" style="display:flex;justify-content:center"></div>
        <p class="form-note" id="lgGoogleNote" style="display:none;margin-top:12px"></p>
        <p class="tiny muted" style="margin-top:18px">مش قادر تربط؟ كلّم الدعم على <a href="mailto:${esc(CONTACT.email)}">${esc(CONTACT.email)}</a> أو واتساب <a href="https://wa.me/${CONTACT.whatsapp.replace(/^\+/, '')}" target="_blank" rel="noopener" dir="ltr">${esc(CONTACT.whatsappDisplay)}</a>.</p>
        <div style="margin-top:14px"><a href="/login" id="lgOut" class="small" style="color:var(--primary);font-weight:700">تسجيل الخروج</a></div>
      </div>
    </div></section>`,
    after: () => {
      const note = $('#lgGoogleNote');
      const say = (t) => { note.style.display = ''; note.textContent = t; };
      mountGoogleButton($('#lgGoogle'), async (resp) => {
        if (!resp || !resp.credential) return;
        const r = await api('/me/link-google', { body: { credential: resp.credential } });
        if (r.error) { say(r.error); return; }
        try { await bootSession(); } catch (e) {}
        toast('اتربط بجوجل');
        const nu = AUTH.user() || {};
        go(nextTarget() || (nu.profile_complete === false ? '/welcome' : '/dashboard'));
      }).then((ok) => {
        if (!ok) say('زر جوجل مش بيتحمّل دلوقتي — اتأكد من النت أو جرّب متصفح تاني، وكلّم الدعم لو المشكلة كملت.');
      });
      const out = $('#lgOut');
      if (out) out.onclick = (e) => { e.preventDefault(); AUTH.clear(); go('/login'); };
    }
  };
};

VIEWS.welcome = () => {
  const u = (typeof AUTH !== 'undefined' && AUTH.user()) || state.user || {};
  const p = (u && u.profile) || {};
  return {
    main: `<section class="section"><div class="wrap">
      <div class="card card-pad" style="max-width:620px;margin:0 auto">
        <h1>كمّل بياناتك</h1>
        <p class="small muted" style="margin:8px 0 16px">${u.name ? 'أهلاً ' + esc(u.name) + ' — ' : ''}البيانات دي بتخلّي المدرسة تعرف مستواك وتتابعك صح.</p>
        <form id="pfForm">
          <div class="field"><label>الاسم</label><input class="input" id="pfName" value="${esc(u.name || '')}" required></div>
          <div class="row" style="gap:12px;flex-wrap:wrap">
            <div class="field" style="flex:1;min-width:140px"><label>السن</label><input class="input" id="pfAge" inputmode="numeric" placeholder="١٧" value="${esc(p.age || '')}"></div>
            <div class="field" style="flex:1;min-width:180px"><label>السنة الدراسية</label>
              <select class="input" id="pfYear"><option value="أولى بكالوريا">أولى بكالوريا</option><option value="تانية بكالوريا">تانية بكالوريا</option></select></div>
          </div>
          <div class="row" style="gap:12px;flex-wrap:wrap">
            <div class="field" style="flex:1;min-width:180px"><label>المحافظة</label>
              <select class="input" id="pfGov">${GOVS.map((g) => `<option>${g}</option>`).join('')}</select></div>
          </div>
          <div class="field"><label>المدرسة</label><input class="input" id="pfSchool" placeholder="اسم مدرستك" value="${esc(p.school || '')}"></div>
          <div class="field"><label>العنوان</label><input class="input" id="pfAddress" placeholder="الحي / الشارع" value="${esc(p.address || '')}"></div>
          <p class="form-note" id="pfMsg" style="display:none"></p>
          <button class="btn btn-primary btn-block btn-lg" type="submit" id="pfBtn">حفظ وابدأ</button>
        </form>
        <div style="margin-top:24px;padding-top:16px;border-top:1px solid var(--line-2)">
          <div style="font-weight:800;font-size:16px;margin-bottom:8px">اربط حسابك بجوجل</div>
          <p class="small muted" style="margin-bottom:12px">بعد الربط تقدر تدخل بجوجل — وهنسألك الباسورد كل مرة، عشان محدش يدخل بحسابك.</p>
          <div id="gLink" style="display:flex"></div>
          <p class="tiny muted" id="gLinkNote" style="margin-top:8px"></p>
        </div>
      </div>
    </div></section>`,
    after: () => {
      if (p.year) $('#pfYear').value = p.year;
      if (p.governorate) $('#pfGov').value = p.governorate;
      $('#pfForm').onsubmit = async (e) => {
        e.preventDefault();
        const msg = $('#pfMsg');
        const say = (t) => { msg.style.display = ''; msg.textContent = t; };
        const btn = $('#pfBtn');
        btn.disabled = true;
        const r = await api('/me/profile', {
          body: {
            name: $('#pfName').value.trim(),
            age: $('#pfAge').value.trim(),
            year: $('#pfYear').value,
            governorate: $('#pfGov').value,
            school: $('#pfSchool').value.trim(),
            address: $('#pfAddress').value.trim()
          }
        });
        btn.disabled = false;
        if (r.error) return say(r.error);
        AUTH.set(AUTH.token(), r.user);
        save('user');
        toast('بياناتك اتسجلت');
        go('/dashboard');
      };
      mountGoogleButton($('#gLink'), async (resp) => {
        if (!resp || !resp.credential) return;
        const note = $('#gLinkNote');
        const r = await api('/me/link-google', { body: { credential: resp.credential } });
        if (r.error) { note.textContent = r.error; return; }
        note.textContent = 'تم الربط بـ ' + (r.email || 'جوجل');
        toast('اتربط بجوجل');
      }).then((ok) => {
        if (!ok) { $('#gLink').style.display = 'none'; $('#gLinkNote').textContent = 'الربط بجوجل هيتفعّل قريب.'; }
      });
    }
  };
};

/* ---------------- 404 ---------------- */
VIEWS.notfound = () => ({
  main: `<section class="section"><div class="wrap center">
    <div style="width:84px;margin:0 auto 16px">${ersBadge()}</div>
    <h1>الصفحة مش موجودة</h1>
    <p class="muted" style="margin-top:8px">يمكن اللينك قديم أو مكتوب غلط.</p>
    <a class="btn btn-primary" style="margin-top:16px" href="/">ارجع للرئيسية</a>
  </div></section>`
});
