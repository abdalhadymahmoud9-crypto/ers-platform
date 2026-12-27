/* ============================================================
   E.RS — lesson player + code playground
   ============================================================ */

function findLesson(courseId, lessonId) {
  const c = courseById(courseId) || COURSES[0];
  for (let ui = 0; ui < c.units.length; ui++) {
    const u = c.units[ui];
    const l = u.lessons.find((x) => x.id === lessonId);
    if (l) return { course: c, unit: u, unitIndex: ui, lesson: l };
  }
  return null;
}

VIEWS.lesson = ([courseId, lessonId]) => {
  const found = findLesson(courseId, lessonId);
  if (!found) {
    const cc = courseById(courseId);
    return {
      main: `<section class="section"><div class="wrap">${cc ? `<div class="crumb"><a href="/courses">الكورسات</a> / <a href="/course/${cc.id}">${esc(cc.title)}</a></div>` : ''}
        <div class="card card-pad center" style="padding:44px 20px">
          <div style="width:64px;margin:0 auto 12px">${ICON.play}</div>
          <h1>الحصة مش موجودة</h1>
          <p class="muted" style="margin-top:8px">يمكن اللينك قديم، أو الحصة اتشالت. شوف محتوى الكورس من هنا.</p>
          <a class="btn btn-primary" style="margin-top:16px" href="${cc ? '/course/' + cc.id : '/courses'}">${cc ? 'ارجع للكورس' : 'شوف الكورسات'}</a>
        </div></div></section>`
    };
  }
  const { course: c, unit, unitIndex, lesson } = found;
  const isDone = state.done.includes(c.id + ':' + lesson.id);
  const all = allLessons(c);
  const idx = all.findIndex((l) => l.id === lesson.id);
  const next = all[idx + 1];
  /* only the course that actually ships a video shows a player; the rest are text-first */
  const hasVideo = !!lesson.video && !!MEDIA.lessonFile;

  const quizHTML = (lesson.quiz || []).map((q, qi) => `
    <div class="quiz-q" data-q="${qi}">
      <div style="font-weight:800;margin-bottom:4px">${ar(qi + 1)}. ${esc(q.q)}</div>
      ${q.a.map((opt, oi) => `<div class="quiz-opt" data-q="${qi}" data-o="${oi}"><span class="k">${['أ', 'ب', 'ج', 'د'][oi]}</span><span>${esc(opt)}</span></div>`).join('')}
    </div>`).join('');

  return {
    main: `<div class="wrap">
      <div class="crumbs" style="padding-top:16px"><a href="/">الرئيسية</a><span>/</span><a href="/course/${c.id}">${esc(c.title)}</a><span>/</span><span>الحصة ${ar(idx + 1)}</span></div>
      <div class="lesson-grid">
        <aside class="card card-pad lesson-side">
          <div class="row-between" style="margin-bottom:12px">
            <h3>دروس الوحدة</h3>
            <span class="tiny muted">${ar(unitIndex + 1)} / ${ar(c.units.length)}</span>
          </div>
          <div class="lesson-list">
            ${all.map((l, i) => {
              const d = state.done.includes(c.id + ':' + l.id);
              return `<a class="lesson-item ${l.id === lesson.id ? 'active' : ''} ${d ? 'done' : ''}" href="/lesson/${c.id}/${l.id}">
                <span class="num">${ar(i + 1)}</span>
                <span class="dot">${d ? ICON.check : ''}</span>
                <span style="flex:1">${esc(l.title)}</span>
                <span class="dur">${esc(l.dur)}</span>
              </a>`;
            }).join('')}
          </div>
        </aside>

        <div class="lesson-body${hasVideo ? '' : ' no-video'}">
          ${hasVideo ? `<div class="player-shell">
            ${videoPlayer({ src: MEDIA.lessonFile, kicker: esc(c.title), label: esc(lesson.title), vertical: true })}
          </div>` : ''}

          <div class="card card-pad" style="margin-top:16px">
            <div class="row-between wrap-row" style="gap:12px">
              <div>
                <h1>${esc(lesson.title)}</h1>
                <p class="small muted" style="margin-top:4px">${esc(unit.title)} • ${esc(lesson.dur)}</p>
              </div>
              <span class="tag ${isDone ? 'ok' : 'pink'}">${isDone ? 'مكتملة' : 'قيد المشاهدة'}</span>
            </div>

            <div class="tabs" style="margin-top:16px">
              <button class="tab active" data-tab="exp">الشرح</button>
              <button class="tab" data-tab="code">الكود</button>
              <button class="tab" data-tab="quiz">الاختبار</button>
            </div>

            <div id="tab-exp" style="padding-top:16px">
              <p style="font-size:16px;line-height:28px;font-weight:700">${esc(lesson.summary)}</p>
              ${(lesson.body || []).filter((para) => para !== lesson.summary).map((para) => `<p style="font-size:14px;line-height:28px;margin-top:12px">${esc(para)}</p>`).join('')}
              <div class="codewin" style="margin-top:16px">
                <div class="codewin-head"><span>مثال من الحصة</span><span class="dots"><i></i><i></i><i></i></span></div>
                <div class="code-body">${esc(lesson.code)}</div>
              </div>
              ${lesson.homework ? `<div class="card card-pad" style="margin-top:16px;background:var(--surface-2)">
                <div class="row" style="gap:8px;color:var(--primary);font-weight:800;font-size:14px">${ICON.file} واجب الحصة</div>
                <p style="font-size:14px;line-height:21px;margin-top:8px">${esc(lesson.homework)}</p>
              </div>` : ''}
              <div class="row wrap-row" style="margin-top:16px;gap:12px">
                <button class="btn btn-primary" id="markDone">${ICON.check} ${isDone ? 'مكتملة' : 'خلصت الحصة'}</button>
                ${next ? `<a class="btn btn-outline" href="/lesson/${c.id}/${next.id}">الحصة الجاية</a>` : `<a class="btn btn-outline" href="/results">شوف نتائجك</a>`}
                <a class="btn btn-soft" href="/downloads">${ICON.download} مذكرة الحصة</a>
              </div>
            </div>

            <div id="tab-code" class="hidden" style="padding-top:16px">
              <p class="small muted" style="margin-bottom:12px">جرّب الكود بنفسك — عدّل وشغّل وشوف النتيجة.</p>
              <div class="editor">
                <textarea id="ed" spellcheck="false">${esc(lesson.code)}</textarea>
                <div class="editor-bar">
                  ${lesson.runnable === false
                    ? `<span class="tiny muted">المثال ده ${/web-dev/.test(c.id) ? 'HTML و CSS و JavaScript' : 'كود للقراءة والتجربة'} — انسخه في محرر أو المتصفح وجرّبه.</span><button class="btn btn-soft btn-sm" id="copyCode">نسخ المثال</button>`
                    : `<button class="btn btn-primary btn-sm" id="runLesson">${ICON.play} شغّل الكود</button><button class="btn btn-soft btn-sm" id="resetLesson">إرجاع</button>`}
                </div>
              </div>
              <div class="editor-out" id="lessonOut" style="margin-top:12px">${lesson.runnable === false ? 'المثال جاهز للنسخ فوق.' : 'النتيجة هتظهر هنا…'}</div>
            </div>

            <div id="tab-quiz" class="hidden" style="padding-top:16px">
              <p class="small muted" style="margin-bottom:8px">${ar(lesson.quiz.length)} أسئلة على الحصة. لازم تجاوب صح على الكل عشان تتحسب مكتملة.</p>
              ${quizHTML}
              <button class="btn btn-primary" style="margin-top:16px" id="submitQuiz">تسليم الاختبار</button>
              <div id="quizResult" style="margin-top:12px"></div>
            </div>
          </div>
        </div>
      </div>
    </div>`,
    after() {
      $$('[data-tab]').forEach((b) => b.onclick = () => {
        $$('[data-tab]').forEach((x) => x.classList.toggle('active', x === b));
        ['exp', 'code', 'quiz'].forEach((k) => $('#tab-' + k).classList.toggle('hidden', k !== b.dataset.tab));
      });

      $('#markDone').onclick = () => {
        markDone(c.id, lesson.id);
        toast('تمام! الحصة اتسجلت مكتملة');
        render();
      };
      if ($('#runLesson')) $('#runLesson').onclick = () => {
        $('#lessonOut').textContent = runCode($('#ed').value);
      };
      if ($('#resetLesson')) $('#resetLesson').onclick = () => { $('#ed').value = lesson.code; $('#lessonOut').textContent = 'النتيجة هتظهر هنا…'; };
      if ($('#copyCode')) $('#copyCode').onclick = async () => {
        try { await navigator.clipboard.writeText($('#ed').value); toast('اتنسخ المثال'); }
        catch (e) { toast('مش قادر أنسخ — حدد الكود وانسخه'); }
      };

      let picks = {};
      $$('.quiz-opt').forEach((o) => o.onclick = () => {
        const qi = +o.dataset.q;
        picks[qi] = +o.dataset.o;
        $$(`.quiz-opt[data-q="${qi}"]`).forEach((x) => x.classList.toggle('sel', x === o));
      });
      $('#submitQuiz').onclick = () => {
        let right = 0;
        lesson.quiz.forEach((q, qi) => {
          const correct = picks[qi] === q.c;
          if (correct) right++;
          $$(`.quiz-opt[data-q="${qi}"]`).forEach((x) => {
            const oi = +x.dataset.o;
            x.classList.remove('sel');
            if (oi === q.c) x.classList.add('right');
            else if (picks[qi] === oi) x.classList.add('wrong');
          });
        });
        const pct = Math.round((right / lesson.quiz.length) * 100);
        $('#quizResult').innerHTML = `<div class="card card-pad" style="background:var(--surface-2)">
          <div style="font-weight:800">نتيجتك: ${ar(right)} من ${ar(lesson.quiz.length)} (${ar(pct)}٪)</div>
          <p class="small muted" style="margin-top:4px">${pct === 100 ? 'ممتاز! الحصة اتحسبت مكتملة.' : 'راجع الشرح وجرّب تاني — المحاولة مش محدودة.'}</p>
        </div>`;
        if (pct === 100) { markDone(c.id, lesson.id); }
        toast(pct === 100 ? 'درجة كاملة 🎉' : 'راجع الحصة وجرّب تاني');
      };
    }
  };
};

/* ---------------- playground ---------------- */
const PLAY_EXAMPLES = {
  'مرحبا': 'name = "يوسف"\ngrade = "أولى بكالوريا"\n\ndef welcome(student):\n    return "أهلاً " + student + " في E.RS"\n\nprint(welcome(name))',
  'حلقة': 'for i in range(1, 6):\n    print("الدرس رقم " + str(i))',
  'شرط': 'score = 72\nif score >= 50:\n    print("ناجح")\nelse:\n    print("محتاج مراجعة")',
  'حساب': 'a = 17\nb = 5\nprint("الجمع:", a + b)\nprint("الباقي:", a % b)'
};

VIEWS.playground = () => ({
  main: `<section class="page-head"><div class="wrap">
      <div class="crumbs"><a href="/">الرئيسية</a><span>/</span><span>ساحة الكود</span></div>
      <div class="row-between wrap-row">
        <div><h1>ساحة الكود</h1><p>اكتب كود بايثون وشغّله في المتصفح من غير أي تثبيت.</p></div>
        <button class="btn btn-outline" onclick="go('#/community');toast('شارك كودك في المجتمع')">${ICON.users} شارك في المجتمع</button>
      </div>
    </div></section>
    <section class="section"><div class="wrap">
      <div class="grid split-wide">
        <div class="card card-pad">
          <div class="chips" style="margin-bottom:12px">
            ${Object.keys(PLAY_EXAMPLES).map((k, i) => `<button class="chip ${i === 0 ? 'active' : ''}" data-ex="${k}">${k}</button>`).join('')}
          </div>
          <div class="editor">
            <textarea id="pg" spellcheck="false" style="min-height:280px">${esc(PLAY_EXAMPLES['مرحبا'])}</textarea>
            <div class="editor-bar">
              <button class="btn btn-primary btn-sm" id="pgRun">${ICON.play} شغّل</button>
              <button class="btn btn-soft btn-sm" id="pgClear">مسح</button>
              <span class="tiny" style="color:#9C7C8C;margin-inline-start:auto">بايثون مبسّط — print والحساب والشروط</span>
            </div>
          </div>
        </div>
        <div class="card card-pad">
          <div class="row-between" style="margin-bottom:12px"><h3>المخرجات</h3><span class="tag">terminal</span></div>
          <div class="editor-out" id="pgOut" style="min-height:280px;background:var(--code-bg);color:#BFEBD0">اضغط «شغّل» عشان تشوف النتيجة…</div>
        </div>
      </div>
    </div></section>`,
  after() {
    $('#pgRun').onclick = () => { $('#pgOut').textContent = runCode($('#pg').value); };
    $('#pgClear').onclick = () => { $('#pg').value = ''; $('#pgOut').textContent = ''; };
    $$('[data-ex]').forEach((b) => b.onclick = () => {
      $$('[data-ex]').forEach((x) => x.classList.toggle('active', x === b));
      $('#pg').value = PLAY_EXAMPLES[b.dataset.ex];
      $('#pgOut').textContent = 'اضغط «شغّل» عشان تشوف النتيجة…';
    });
  }
});
