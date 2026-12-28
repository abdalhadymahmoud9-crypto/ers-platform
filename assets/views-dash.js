/* ============================================================
   E.RS — student / staff views
   ============================================================ */

function dashShell(active, content) {
  return `<div class="wrap"><div class="dash">${sidebarHTML(active)}<div class="dash-main">${content}</div></div></div>`;
}

function userName() { return (state.user && state.user.name) ? state.user.name : 'صديقنا'; }


/* صفحات لسه مش متاحة: المسار بيفضل شغّال بحالة فاضية صريحة، واللينكات مخفية من السايدبار */
function soonView(key, title, sub) {
  return {
    main: dashShell(key, `<div class="card card-pad" style="max-width:640px">${emptyState({ icon: 'grid', title: title, sub: sub })}</div>`),
    after: () => {}
  };
}

/* ---------------- settings ---------------- */
VIEWS.settings = () => {
  const u = (typeof AUTH !== 'undefined' && AUTH.user()) || state.user || {};
  const p = u.profile || {};
  const years = ['أولى بكالوريا', 'تانية بكالوريا'];
  const tracks = ['علمي علوم', 'علمي رياضة', 'أدبي'];
  const opt = (list, cur) => list.map((x) => `<option${x === cur ? ' selected' : ''}>${x}</option>`).join('');
  return {
    main: dashShell('settings', `
      ${u.must_change_pw ? `<div class="card card-pad" style="margin-bottom:14px;border-color:#f0c9a0;background:#fff8ef;color:#3a2a12"><b>لازم تغيّر الباسورد.</b> <span class="small">الباسورد اللي بتدخل بيه مؤقت — غيّره دلوقتي من كارت «تغيير الباسورد» اللي تحت.</span></div>` : ''}
      <div class="page-head" style="padding:6px 0 14px"><h1>الإعدادات</h1><p>بياناتك، باسوردك، وربط حسابك بجوجل.</p></div>

      <div class="card card-pad">
        <h3 style="margin-bottom:12px">بياناتك</h3>
        <div class="row" style="gap:12px;flex-wrap:wrap">
          <label class="fld" style="flex:1;min-width:200px"><span>الاسم</span><input class="input" id="stName" value="${esc(u.name || '')}"></label>
          <label class="fld" style="flex:1;min-width:120px"><span>السن</span><input class="input" id="stAge" inputmode="numeric" value="${esc(p.age || '')}"></label>
        </div>
        <div class="row" style="gap:12px;flex-wrap:wrap">
          <label class="fld" style="flex:1;min-width:170px"><span>السنة الدراسية</span><select class="input" id="stYear">${opt(years, p.year)}</select></label>
          <label class="fld" style="flex:1;min-width:170px"><span>المسار</span><select class="input" id="stTrack">${opt(tracks, p.track)}</select></label>
        </div>
        <div class="row" style="gap:12px;flex-wrap:wrap">
          <label class="fld" style="flex:1;min-width:170px"><span>المحافظة</span><select class="input" id="stGov">${opt(GOVS, p.governorate)}</select></label>
          <label class="fld" style="flex:1;min-width:170px"><span>المدرسة</span><input class="input" id="stSchool" value="${esc(p.school || '')}"></label>
        </div>
        <label class="fld"><span>العنوان</span><input class="input" id="stAddress" value="${esc(p.address || '')}"></label>
        <div class="row" style="gap:10px;align-items:center;margin-top:6px">
          <button class="btn btn-primary" id="stSave">حفظ البيانات</button>
          <span class="small muted" id="stMsg"></span>
        </div>
        <p class="tiny muted" style="margin-top:10px">رقم التليفون اللي بتدخل بيه: <span class="mono">${esc(u.phone || '')}</span> — تغييره محتاج كلام مع الإدارة.</p>
      </div>

      <div class="card card-pad" style="margin-top:14px">
        <h3 style="margin-bottom:12px">تغيير الباسورد</h3>
        <label class="fld"><span>الباسورد الحالي</span><input class="input" type="password" id="pwCur" autocomplete="current-password"></label>
        <div class="row" style="gap:12px;flex-wrap:wrap">
          <label class="fld" style="flex:1;min-width:170px"><span>الباسورد الجديد</span><input class="input" type="password" id="pwNew" autocomplete="new-password" placeholder="٨ حروف على الأقل"></label>
          <label class="fld" style="flex:1;min-width:170px"><span>تأكيد الباسورد الجديد</span><input class="input" type="password" id="pwNew2" autocomplete="new-password" placeholder="اكتبه تاني"></label>
        </div>
        <div class="row" style="gap:10px;align-items:center;margin-top:6px">
          <button class="btn btn-primary" id="pwSave">تغيير الباسورد</button>
          <span class="small muted" id="pwMsg"></span>
        </div>
        <p class="tiny muted" style="margin-top:10px">لما تغيّر الباسورد، أي جهاز تاني مسجّل دخول بيتقفل تلقائيًا.</p>
      </div>

      <div class="card card-pad" style="margin-top:14px">
        <h3 style="margin-bottom:8px">الربط بجوجل</h3>
        <p class="small muted" id="gNote">${u.google ? 'حسابك مربوط بجوجل — تقدر تدخل بيه من صفحة الدخول.' : 'اربط حسابك بجوجل عشان تدخل بضغطة واحدة.'}</p>
        <div id="gLink" style="margin-top:10px"></div>
      </div>

      <div class="card card-pad" style="margin-top:14px">
        <h3 style="margin-bottom:8px">محتاج مساعدة؟</h3>
        <p class="small muted">لو فيه مشكلة في حسابك أو في كود التفعيل، كلّمنا مباشرة:</p>
        <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap">
          <a class="btn btn-soft" href="mailto:${esc(CONTACT.email)}">${esc(CONTACT.email)}</a>
          <a class="btn btn-soft" href="https://wa.me/${CONTACT.whatsapp.replace(/^\+/, '')}" target="_blank" rel="noopener" dir="ltr">واتساب ${esc(CONTACT.whatsappDisplay)}</a>
        </div>
      </div>

      <div class="card card-pad" style="margin-top:14px">
        <h3 style="margin-bottom:8px">مسح الحساب</h3>
        <p class="small muted">${u.delete_requested_at ? 'طلب مسح حسابك وصل للإدارة — بيتنفّذ خلال ٧ أيام عمل. لو غيّرت رأيك اضغط «إلغاء الطلب».' : 'لو عايز تسيب المنصة وتمسح بياناتك، ابعت طلب مسح وهننفّذه خلال ٧ أيام عمل.'}</p>
        <button class="btn btn-soft" id="stDelete" style="margin-top:10px">${u.delete_requested_at ? 'إلغاء الطلب' : 'طلب مسح الحساب'}</button>
      </div>`),
    after: () => {
      const msg = $('#stMsg');
      $('#stSave').onclick = async () => {
        const btn = $('#stSave'); btn.disabled = true;
        const r = await api('/me/profile', { body: {
          name: $('#stName').value.trim(),
          age: $('#stAge').value.trim(),
          year: $('#stYear').value,
          track: $('#stTrack').value,
          governorate: $('#stGov').value,
          school: $('#stSchool').value.trim(),
          address: $('#stAddress').value.trim()
        } });
        btn.disabled = false;
        if (r.error) { msg.textContent = r.error; return; }
        AUTH.set(AUTH.token(), r.user);
        save('user');
        msg.textContent = 'اتحفظت';
        toast('بياناتك اتحدّثت');
      };

      const pmsg = $('#pwMsg');
      $('#pwSave').onclick = async () => {
        const cur = $('#pwCur').value, n1 = $('#pwNew').value, n2 = $('#pwNew2').value;
        if (n1.length < 8) { pmsg.textContent = 'الباسورد الجديد لازم ٨ حروف على الأقل'; return; }
        if (n1 !== n2) { pmsg.textContent = 'الباسورد الجديد مش متطابق'; return; }
        const btn = $('#pwSave'); btn.disabled = true;
        const r = await api('/me/password', { body: { current: cur, next: n1 } });
        btn.disabled = false;
        if (r.error) { pmsg.textContent = r.error; return; }
        $('#pwCur').value = ''; $('#pwNew').value = ''; $('#pwNew2').value = '';
        pmsg.textContent = 'اتغيّر';
        toast('الباسورد اتغيّر');
        /* الباسورد المؤقت خلص — البانر لازم يختفي فورًا */
        if (AUTH.user()) {
          const nu = Object.assign({}, AUTH.user(), { must_change_pw: false });
          AUTH.set(AUTH.token(), nu);
          save('user');
          render();
        }
      };

      if (typeof mountGoogleButton === 'function' && !u.google) {
        mountGoogleButton($('#gLink'), async (resp) => {
          if (!resp || !resp.credential) return;
          const note = $('#gNote');
          const r = await api('/me/link-google', { body: { credential: resp.credential } });
          if (r.error) { note.textContent = r.error; return; }
          note.textContent = 'تم الربط بـ ' + (r.email || 'جوجل');
          toast('اتربط بجوجل');
        }).then((ok) => { if (!ok) { $('#gLink').style.display = 'none'; $('#gNote').textContent = 'الربط بجوجل هيتفعّل قريب.'; } });
      } else if (u.google) {
        $('#gLink').style.display = 'none';
      }

      $('#stDelete').onclick = async () => {
        const on = !!u.delete_requested_at;
        if (!on && !confirm('تبعت طلب مسح حسابك وكل بياناتك؟')) return;
        const r = await api('/me/delete-request', { method: on ? 'DELETE' : 'POST', body: {} });
        if (r.error) { toast(r.error); return; }
        toast(on ? 'اتلغى الطلب' : 'الطلب وصل للإدارة');
        await bootSession().catch(() => null);
        render();
      };
    }
  };
};

/* ---------------- dashboard ---------------- */
VIEWS.dashboard = () => {
  const mine = coursesForMe(COURSES);
  const py = mine[0] || COURSES[0];
  const doneCount = state.done.length;
  const courses = mine.slice(0, 3);
  const pyLessons = allLessons(py);
  return {
    main: dashShell('dashboard', `
      <div id="msgBanner"></div>
      <div class="page-head" style="padding:8px 0 16px">
        <h1>أهلاً يا ${esc(userName())}</h1>
        <p>${pyLessons.length ? `عندك ${ar(Math.max(pyLessons.length - doneCount, 0))} دروس مستنية.` : 'الدروس هتتنزّل قريب — تابعنا.'}</p>
      </div>

      <div class="card card-pad" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
        <div style="width:52px;height:52px;border-radius:14px;background:var(--primary-soft);display:grid;place-items:center;color:var(--primary)">${ICON.code}</div>
        <div style="flex:1;min-width:200px">
          <div class="tiny muted">كمّل اللي بدأته</div>
          <div style="font-weight:800;font-size:18px">${esc(py.title)}</div>
          <div class="progress-row" style="margin-top:8px"><div class="progress"><span style="width:${courseProgress(py)}%"></span></div><span class="pct">${pyLessons.length ? ar(doneCount) + ' من ' + ar(pyLessons.length) + ' درس' : 'مفيش دروس لسه'}</span></div>
        </div>
        <a class="btn btn-primary" href="${pyLessons.length ? '/lesson/' + py.id + '/' + pyLessons[0].id : '/course/' + py.id}">${pyLessons.length ? 'كمّل الدرس' : 'شوف الكورس'}</a>
      </div>

      <div class="grid grid-3" style="margin-top:16px">
        <div class="stat"><div class="label">الكورسات</div><div class="value">${mine.length}</div></div>
        <div class="stat"><div class="label">الدروس المخلّصة</div><div class="value">${doneCount}</div></div>
        <div class="stat"><div class="label">متوسط الدرجات</div><div class="value">0<small>٪</small></div></div>
      </div>

      <div class="card card-pad" style="margin-top:16px;display:flex;align-items:center;gap:16px;flex-wrap:wrap">
        <div style="flex:1;min-width:200px">
          <div class="tag pink" style="margin-bottom:8px">${ICON.live} الحصة الجاية</div>
          <div style="font-weight:800;font-size:18px">مفيش حصة مجدولة دلوقتي</div>
          <div class="small muted">أول ما م. رحمة تنزّل حصة جديدة هتلاقيها هنا.</div>
        </div>
      </div>

      <div class="section-head" style="margin-top:24px"><h2 class="section-title">كورساتي</h2><a class="link small" href="/my-courses">عرض الكل ←</a></div>
      <div class="grid courses-grid">${courses.map(courseCard).join('')}</div>

      <div class="card card-pad" style="margin-top:24px" id="acctCard">
        <h3 style="margin-bottom:8px">حسابك</h3>
        <p class="small muted" id="acctNote" style="margin-bottom:12px">${(state.user && state.user.delete_requested_at) ? 'طلب مسح حسابك وصل للإدارة — بيتنفّذ خلال ٧ أيام عمل. لو غيّرت رأيك اضغط «إلغاء الطلب».' : 'لو عايز تسيب المنصة وتمسح بياناتك، ابعت طلب مسح وهننفّذه خلال ٧ أيام عمل.'}</p>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn btn-soft" id="delReq">${(state.user && state.user.delete_requested_at) ? 'إلغاء الطلب' : 'طلب مسح الحساب'}</button>
          <a class="btn btn-outline" href="/privacy">سياسة الخصوصية</a>
        </div>
      </div>
    `),
    after: () => {
      /* رسايل جديدة من الإدارة تبان فوق على طول */
      (async () => {
        const box = $('#msgBanner');
        if (!box) return;
        const r = await api('/messages', { keepSession: true });
        if (r.error || !r.unread) return;
        box.innerHTML = `<a class="card card-pad" href="/messages" style="display:flex;align-items:center;gap:16px;margin-bottom:16px;border-color:var(--primary);text-decoration:none;color:inherit">
          <div style="width:44px;height:44px;border-radius:12px;background:var(--primary-soft);display:grid;place-items:center;color:var(--primary)">${ICON.bell}</div>
          <div style="flex:1"><div style="font-weight:800">عندك ${ar(r.unread)} رسالة جديدة من الإدارة</div><div class="tiny muted">اضغط هنا تشوفها</div></div>
          ${ICON.arrow}
        </a>`;
      })();
      const b = $('#delReq');
      if (!b) return;
      b.onclick = async () => {
        const already = !!(state.user && state.user.delete_requested_at);
        b.disabled = true;
        const r = already
          ? await api('/me/delete-request', { method: 'DELETE' })
          : await api('/me/delete-request', { body: {} });
        b.disabled = false;
        if (r.error) return toast(r.error);
        state.user = Object.assign({}, state.user || {}, { delete_requested_at: already ? '' : (r.delete_requested_at || '1') });
        AUTH.set(AUTH.token(), state.user);
        save('user');
        go('/dashboard');
        toast(already ? 'الطلب اتلغى' : 'طلب المسح وصل للإدارة');
      };
    }
  };
};

/* ---------------- my courses ---------------- */
VIEWS['my-courses'] = () => {
  const courses = coursesForMe(COURSES).slice(0, 3);
  const py = courses[0];
  const pyLessons = allLessons(py);
  return {
    main: dashShell('mycourses', `
      <div class="row-between wrap-row" style="margin-bottom:16px">
        <div><h1>كورساتي</h1><p class="small muted">تابع تقدّمك في كل الكورسات المشترك فيها.</p></div>
        <div class="chips"><button class="chip active">الجارية</button><button class="chip">المخلّصة</button><button class="chip">المحفوظة</button></div>
      </div>

      <div class="card card-pad" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:16px">
        <div style="width:52px;height:52px;border-radius:14px;background:var(--primary-soft);display:grid;place-items:center;color:var(--primary)">${ICON.play}</div>
        <div style="flex:1;min-width:200px">
          <div class="tiny muted">كمّل مشاهدة</div>
          <div style="font-weight:800;font-size:18px">${esc(py.title)}</div>
          <div class="progress-row" style="margin-top:8px"><div class="progress"><span style="width:${courseProgress(py)}%"></span></div><span class="pct">${pyLessons.length ? ar(state.done.length) + ' من ' + ar(pyLessons.length) + ' درس' : 'مفيش دروس لسه'}</span></div>
        </div>
        <a class="btn btn-primary" href="${pyLessons.length ? '/lesson/' + py.id + '/' + pyLessons[0].id : '/course/' + py.id}">${pyLessons.length ? 'كمّل الحصة' : 'شوف الكورس'}</a>
      </div>

      <div class="grid courses-grid">${courses.map(courseCard).join('')}</div>

      <div class="card card-pad" style="margin-top:16px">
        <h3 style="margin-bottom:12px">الخطوة الجاية</h3>
        <p class="small muted" style="padding:8px 0">مفيش ملفات أو حصص لسه — أول ما الدروس تنزل هتلاقي هنا الخطوة اللي بعدها.</p>
      </div>
    `),
    after: () => {}
  };
};

/* ---------------- results ---------------- */
VIEWS.results = () => soonView('results', 'النتائج لسه مش متاحة',
  'درجاتك في امتحانات المنصة هتظهر هنا أول ما أول امتحان يتصحّح. لحد ساعتها تقدر تتابع تقدّمك من «كورساتي».');

/* ---------------- community (per course) ---------------- */
function fmtDay(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
}

VIEWS.community = (params) => {
  const tabs = [{ id: 'general', title: 'المجتمع العام' }].concat(coursesForMe(COURSES).map((c) => ({ id: c.id, title: c.title })));
  const active = (params && params[0]) || 'general';
  const cur = tabs.filter((t) => t.id === active)[0] || tabs[0];
  return {
    main: dashShell('community', `
      <div style="margin-bottom:16px"><h1>المجتمع</h1><p class="small muted">كل كورس ليه مجتمعه — اسأل، جاوب زمايلك، وشارك مشروعك.</p></div>
      <div class="chips" style="margin-bottom:16px">
        ${tabs.map((t) => `<a class="chip ${t.id === cur.id ? 'active' : ''}" href="/community${t.id === 'general' ? '' : '/' + t.id}">${esc(t.title)}</a>`).join('')}
      </div>
      <div class="card card-pad" style="margin-bottom:16px">
        <div class="tiny muted" style="margin-bottom:8px">بتكتب في: <span style="color:var(--primary);font-weight:800">${esc(cur.title)}</span></div>
        <textarea class="input" id="postText" placeholder="اكتب سؤالك أو شارك مشروعك..." style="min-height:90px"></textarea>
        <div class="row-between" style="margin-top:12px"><span class="tiny muted">كن محترم ومفيد — الإجابة الصح بتساعد غيرك.</span><button class="btn btn-primary" id="postBtn">انشر</button></div>
      </div>
      <div id="feed">${skeletonCard(2)}</div>
    `),
    after() {
      const feed = $('#feed');
      const courseId = cur.id;

      const postHTML = (p) => `<div class="card card-pad" style="margin-bottom:16px">
        <div class="row" style="gap:12px;align-items:flex-start">
          <div class="avatar">${esc((p.name || 'ط')[0])}</div>
          <div style="flex:1;min-width:0">
            <div class="row-between"><div><span style="font-weight:800">${esc(p.name || 'طالب')}</span> <span class="tiny muted">• ${esc(fmtDay(p.created_at))}</span></div></div>
            <p style="margin-top:8px;font-size:14px;white-space:pre-wrap">${esc(p.text)}</p>
            <button class="btn btn-sm btn-soft" data-reply="${esc(p.id)}" style="margin-top:12px">رد</button>
            <div id="rf-${esc(p.id)}" style="display:none;margin-top:12px">
              <textarea class="input" id="rt-${esc(p.id)}" placeholder="اكتب ردك..." style="min-height:70px"></textarea>
              <div class="row" style="gap:8px;margin-top:8px"><button class="btn btn-sm btn-primary" data-send-reply="${esc(p.id)}">ابعت الرد</button></div>
            </div>
            ${(p.replies || []).length ? `<div style="margin-top:12px;padding-inline-start:16px;border-inline-start:2px solid var(--line)">
              ${(p.replies || []).map((r) => `<div style="padding:8px 0">
                <div class="tiny"><span style="font-weight:800">${esc(r.name || 'طالب')}</span> <span class="muted">• ${esc(fmtDay(r.created_at))}</span></div>
                <p style="font-size:14px;margin-top:4px;white-space:pre-wrap">${esc(r.text)}</p>
              </div>`).join('')}
            </div>` : ''}
          </div>
        </div>
      </div>`;

      const load = async () => {
        const r = await api('/community?course=' + encodeURIComponent(courseId));
        if (r.error) { feed.innerHTML = `<div class="card">${emptyState({ icon: 'close', title: 'مش قادرين نحمّل المشاركات', sub: esc(r.error) })}</div>`; return; }
        const posts = r.posts || [];
        if (!posts.length) {
          feed.innerHTML = `<div class="card">${emptyState({ icon: 'users', title: 'مفيش مشاركات في ' + esc(cur.title) + ' لسه', sub: 'كن أول واحد يسأل سؤال أو يشارك مشروعه — أي حد في الكورس هيشوفه.' })}</div>`;
          return;
        }
        feed.innerHTML = posts.map(postHTML).join('');
        $$('[data-reply]').forEach((b) => b.onclick = () => {
          const f = $('#rf-' + b.dataset.reply);
          f.style.display = f.style.display === 'none' ? '' : 'none';
        });
        $$('[data-send-reply]').forEach((b) => b.onclick = async () => {
          const id = b.dataset.sendReply;
          const ta = $('#rt-' + id);
          const v = (ta.value || '').trim();
          if (!v) { toast('اكتب ردك الأول'); return; }
          b.disabled = true;
          const r = await api('/community', { body: { text: v, courseId: courseId, parentId: id } });
          b.disabled = false;
          if (r.error) { toast(r.error); return; }
          toast('اتنشر الرد');
          load();
        });
      };
      load();

      $('#postBtn').onclick = async () => {
        const el = $('#postText');
        const v = (el.value || '').trim();
        if (!v) { toast('اكتب حاجة الأول'); return; }
        const b = $('#postBtn');
        b.disabled = true;
        const r = await api('/community', { body: { text: v, courseId: courseId } });
        b.disabled = false;
        if (r.error) { toast(r.error); return; }
        el.value = '';
        toast('اتنشر في ' + cur.title);
        load();
      };
    }
  };
};

/* ---------------- messages from the admin ---------------- */
VIEWS.messages = () => ({
  main: dashShell('messages', `
    <div style="margin-bottom:16px"><h1>الرسائل</h1><p class="small muted">رسايل إدارة E.RS ليك — الحصص، المواعيد، وأي حاجة تخصك.</p></div>
    <div id="msgList">${skeletonCard(2)}</div>
  `),
  after() {
    const box = $('#msgList');
    (async () => {
      const r = await api('/messages');
      if (r.error) { box.innerHTML = `<div class="card">${emptyState({ icon: 'close', title: 'مش قادرين نحمّل الرسائل', sub: esc(r.error) })}</div>`; return; }
      const list = r.messages || [];
      if (!list.length) {
        box.innerHTML = `<div class="card">${emptyState({ icon: 'bell', title: 'مفيش رسائل لسه', sub: 'أول ما الإدارة تبعتلك رسالة (حصة، ميعاد، أو أي حاجة تخصك) هتلاقيها هنا.' })}</div>`;
        return;
      }
      box.innerHTML = list.map((m) => `<div class="card card-pad" style="margin-bottom:12px${m.read_at ? '' : ';border-color:var(--primary)'}">
        <div class="row-between" style="gap:12px">
          <div style="font-weight:800">${esc(m.title || 'رسالة من الإدارة')}</div>
          ${m.read_at ? '<span class="tag">مقروءة</span>' : '<span class="tag pink">جديدة</span>'}
        </div>
        <p style="margin-top:8px;font-size:14px;white-space:pre-wrap">${esc(m.body)}</p>
        <div class="tiny muted" style="margin-top:12px">${esc(m.from_name || 'إدارة E.RS')} • ${esc(fmtDay(m.created_at))}</div>
      </div>`).join('');
      list.filter((m) => !m.read_at).forEach((m) => api('/messages/read', { body: { id: m.id } }));
    })();
  }
});

/* ---------------- store ---------------- */
/* ---------------- store ---------------- */
VIEWS.store = () => soonView('store', 'المتجر لسه مش فاتح',
  'مفيش أي حاجة للبيع دلوقتي، ومفيش أي مبلغ بيتحصّل من المنصة. أول ما الكتب والمذكرات تتوفّر هتلاقيها هنا بأسعارها الحقيقية.');

/* ---------------- activate ---------------- */
VIEWS.activate = () => ({
  main: dashShell('activate', `
    <div style="margin-bottom:16px"><h1>كود التفعيل</h1><p class="small muted">ادخل الكود اللي على كارت الاشتراك لفتح الكورس.</p></div>
    <div class="card card-pad" style="max-width:560px">
      <div class="field"><label>كود التفعيل</label><input class="input mono" id="code" placeholder="ERS-XXXX-XXXX" style="text-align:center;letter-spacing:2px;font-size:18px"></div>
      <button class="btn btn-primary btn-block btn-lg" id="actBtn">تفعيل الكود</button>
      <p class="form-note center" style="margin-top:12px">الكود بيجي من الدعم أو مع كارت الاشتراك.</p>
    </div>
    <div class="card card-pad" style="margin-top:16px;max-width:560px">
      <h3 style="margin-bottom:12px">إزاي بيشتغل؟</h3>
      ${[['١', 'اشتري الكارت من المتجر أو من السنتر'], ['٢', 'اكشط الجزء الفضي وهتلاقي الكود'], ['٣', 'ادخل الكود هنا وهيتفتح الكورس على حسابك']].map(([n, t]) => `<div class="list-row"><div class="ico" style="font-weight:800">${n}</div><div style="flex:1">${t}</div></div>`).join('')}
    </div>
    ${state.activated.length ? `<div class="card card-pad" style="margin-top:16px;max-width:560px"><h3 style="margin-bottom:8px">الأكواد المفعّلة</h3>${state.activated.map((c) => `<span class="tag ok" style="margin:4px 4px 0 0">${esc(c)}</span>`).join('')}</div>` : ''}
  `),
  after() {
    $('#actBtn').onclick = async () => {
      const v = $('#code').value.trim().toUpperCase();
      if (!v) { toast('ادخل الكود الأول'); return; }
      if (!AUTH.token()) { toast('سجّل دخول الأول عشان نربط الكود بحسابك'); go('#/login'); return; }
      const btn = $('#actBtn'); btn.disabled = true;
      const r = await api('/activate', { body: { code: v } });
      btn.disabled = false;
      if (r.error) { toast(r.error); return; }
      const a = r.activation || {};
      LS.set('activation', { code: a.code, type: a.type, days: a.days, at: a.at, expires: a.expires || '' });
      state.activated.push(a.code); save('activated');
      toast('تم التفعيل — ' + a.type + (a.days ? ' لمدة ' + a.days + ' يوم' : ' مدى الحياة'));
      render();
    };
  }
});

/* ---------------- notes ---------------- */
VIEWS.notes = () => {
  const fmt = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
  };
  return {
    main: dashShell('notes', `
      <div class="row-between wrap-row" style="margin-bottom:16px">
        <div><h1>مذكراتي</h1><p class="small muted">مذكراتك محفوظة على حسابك — تفتحها من أي جهاز.</p></div>
        <button class="btn btn-primary" id="newNote">${ICON.plus} مذكرة جديدة</button>
      </div>
      <div id="notesGrid" class="grid grid-3">${skeletonCard(2)}</div>
    `),
    after() {
      const grid = $('#notesGrid');
      const load = async () => {
        const r = await api('/notes');
        if (r.error) { grid.innerHTML = `<div class="card">${emptyState({ icon: 'close', title: 'مش قادرين نحمّل المذكرات', sub: esc(r.error) })}</div>`; return; }
        const list = r.notes || [];
        grid.innerHTML = (list.length ? list.map((n) => `<article class="card card-pad" style="display:flex;flex-direction:column;gap:8px">
          <span class="tag pink" style="align-self:flex-start">${esc(n.tag || 'مذكرة')}</span>
          <h3>${esc(n.title)}</h3>
          <p class="small muted" style="flex:1;white-space:pre-wrap">${esc(n.body || '')}</p>
          <div class="row-between" style="margin-top:8px"><span class="tiny muted">${esc(fmt(n.created_at))}</span><button class="link tiny" data-del-note="${esc(n.id)}" style="background:none;border:0;font-family:inherit">مسح</button></div>
        </article>`).join('')
          : `<div class="card" style="grid-column:1/-1">${emptyState({ icon: 'notebook', title: 'مفيش مذكرات لسه', sub: 'اضغط «مذكرة جديدة» واكتب أول ملاحظة من الحصة — بتتخزن في حسابك.' })}</div>`)
          + `<button class="dashed" id="newNote2">${ICON.plus}<div style="margin-top:8px;font-weight:800">مذكرة جديدة</div></button>`;
        $$('[data-del-note]').forEach((b) => b.onclick = async () => {
          b.disabled = true;
          const rr = await api('/notes/' + encodeURIComponent(b.dataset.delNote), { method: 'DELETE' });
          if (rr.error) { toast(rr.error); b.disabled = false; return; }
          toast('اتمسحت المذكرة');
          load();
        });
        const n2 = $('#newNote2');
        if (n2) n2.onclick = open;
      };
      const open = () => {
        openModal(`
          <h3>مذكرة جديدة</h3>
          <div class="field" style="margin-top:12px"><label>العنوان</label><input class="input" id="nTitle" placeholder="مثال: الفرق بين == و ="></div>
          <div class="field"><label>الكورس</label><select class="input" id="nTag"><option>كورس الترم الثاني</option><option>عام</option></select></div>
          <div class="field"><label>المحتوى</label><textarea class="input" id="nBody" placeholder="اكتب ملاحظاتك..."></textarea></div>
          <button class="btn btn-primary btn-block" id="saveNote">حفظ المذكرة</button>`);
        $('#saveNote').onclick = async () => {
          const t = ($('#nTitle').value || '').trim();
          if (!t) { toast('اكتب عنوان للمذكرة'); return; }
          const b = $('#saveNote');
          b.disabled = true;
          const r = await api('/notes', { body: { title: t, tag: $('#nTag').value, body: ($('#nBody').value || '').trim() } });
          b.disabled = false;
          if (r.error) { toast(r.error); return; }
          closeModal();
          toast('اتحفظت المذكرة');
          load();
        };
      };
      $('#newNote').onclick = open;
      load();
    }
  };
};

/* ---------------- invoices ---------------- */
/* ---------------- invoices ---------------- */
VIEWS.invoices = () => soonView('invoices', 'الفواتير لسه مش متاحة',
  'سجل المدفوعات هيتعرض هنا أول ما يبقى فيه مدفوعات على حسابك.');

/* ---------------- downloads ---------------- */
VIEWS.downloads = () => soonView('downloads', 'التحميلات لسه مش متاحة',
  'ملفات الحصص والمذكرات هتتاح للتحميل من هنا أول ما م. رحمة تنزّلها.');

/* ---------------- bookings ---------------- */
VIEWS.bookings = () => soonView('bookings', 'حجز الحصص لسه مش متاح أونلاين',
  'الحجز أونلاين بيتجهّز دلوقتي. لحد ساعتها كلّم م. رحمة مباشرة عشان تظبط ميعاد حصة فردية.');

/* ---------------- live ---------------- */
VIEWS.live = () => soonView('live', 'البث المباشر لسه مش متاح',
  'لما يبدأ بث جديد هيوصلك تنبيه في «الرسائل»، وهتلاقي لينك الحضور هنا.');

/* ---------------- grades / tracks ---------------- */
VIEWS.grades = () => {
  const stageBlock = (stage, grades) => `
    <div style="margin-bottom:24px">
      <div class="section-head"><h2 class="section-title">${stage}</h2><span class="tag">${ar(grades.length)} صفوف</span></div>
      <div class="grid grid-3">
        ${grades.map((g) => `<article class="card card-pad">
          <div class="row-between"><span class="tag pink">${stage}</span></div>
          <h3 style="margin-top:12px">${esc(g.name)}</h3>
          <p class="small muted" style="margin-top:4px">${ar(COURSES.length)} كورس متاح</p>
          <a class="btn btn-outline btn-block" style="margin-top:16px" href="/courses">شوف الكورسات</a>
        </article>`).join('')}
        <button class="dashed" onclick="toast('قريبًا — إضافة صف جديد')">${ICON.plus}<div style="margin-top:8px;font-weight:800">أضف صف</div></button>
      </div>
    </div>`;
  return {
    main: `<section class="page-head"><div class="wrap">
      <div class="crumbs"><a href="/">الرئيسية</a><span>/</span><span>السنوات والصفوف</span></div>
      <h1>السنوات والصفوف</h1><p>اختار سنتك الدراسية وشوف الكورسات المتاحة ليك.</p>
    </div></section>
    <section class="section"><div class="wrap">
      ${stageBlock('بكالوريا', GRADES)}
    </div></section>`
  };
};

/* ---------------- school dashboard ---------------- */
/* ---------------- staff panels (teacher + admin) ---------------- */

function panelHead(title, sub, action) {
  return `<div class="row-between wrap-row" style="margin-bottom:16px;gap:12px">
    <div><h1>${title}</h1>${sub ? `<p class="small muted">${sub}</p>` : ''}</div>
    <div class="row" style="gap:8px;flex-wrap:wrap">${action || ''}</div>
  </div>`;
}
function panelTabs(role, active) {
  const items = role === 'teacher'
    ? [['', 'نظرة عامة'], ['courses', 'كورساتي'], ['lessons', 'الحصص'], ['students', 'طلابي'], ['results', 'النتايج']]
    : [['', 'نظرة عامة'], ['students', 'الطلاب'], ['teachers', 'المدرسين'], ['payments', 'المدفوعات'], ['codes', 'أكواد التفعيل'], ['settings', 'الإعدادات']];
  return `<div class="ptabs">${items.map(([k, l]) => `<a class="ptab ${active === (k || 'overview') ? 'on' : ''}" href="/${role}${k ? '/' + k : ''}">${l}</a>`).join('')}</div>`;
}
function quickCard(href, icon, title, sub) {
  return `<a class="card card-pad quick-card" href="${href}"><span class="qc-ic">${ICON[icon] || ICON.grid}</span><span><span class="qc-t">${title}</span><span class="qc-s">${sub}</span></span></a>`;
}
function statusTag(s) { return `<span class="tag ${s === 'نشط' || s === 'مدفوع' ? 'ok' : 'warn'}">${esc(s)}</span>`; }

/* ---- teacher ---- */







