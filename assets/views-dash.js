/* ============================================================
   E.RS — student / staff views
   ============================================================ */

function dashShell(active, content) {
  return `<div class="wrap"><div class="dash">${sidebarHTML(active)}<div class="dash-main">${content}</div></div></div>`;
}

function userName() { return (state.user && state.user.name) ? state.user.name : 'صديقنا'; }


/* ---------------- settings ---------------- */
VIEWS.settings = () => {
  const u = (typeof AUTH !== 'undefined' && AUTH.user()) || state.user || {};
  const p = u.profile || {};
  const years = ['أولى بكالوريا', 'تانية بكالوريا'];
  const tracks = ['علمي علوم', 'علمي رياضة', 'أدبي'];
  const opt = (list, cur) => list.map((x) => `<option${x === cur ? ' selected' : ''}>${x}</option>`).join('');
  return {
    main: dashShell('settings', `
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
          <div class="progress-row" style="margin-top:8px"><div class="progress"><span style="width:${courseProgress(py)}%"></span></div><span class="pct">${ar(doneCount)} من ${ar(pyLessons.length)} درس</span></div>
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
        <a class="btn btn-soft" href="/bookings">احجز حصة فردية</a>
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
          <div class="progress-row" style="margin-top:8px"><div class="progress"><span style="width:${courseProgress(py)}%"></span></div><span class="pct">${ar(state.done.length)} من ${ar(pyLessons.length)} درس</span></div>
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
VIEWS.results = () => {
  const rows = !EXAMS.length ? `<tr><td colspan="5" class="muted small" style="text-align:center;padding:24px">مفيش نتايج لسه.</td></tr>` : EXAMS.map((e) => `<tr>
    <td class="strong">${esc(e.name)}</td>
    <td>${esc(e.course)}</td>
    <td class="nowrap">${esc(e.date)}</td>
    <td class="nowrap">${esc(e.score)} من ${esc(e.total)}</td>
    <td><span class="tag ${e.grade === 'ممتاز' ? 'ok' : 'pink'}">${esc(e.grade)}</span></td>
  </tr>`).join('');
  return {
    main: dashShell('results', `
      <div class="row-between wrap-row" style="margin-bottom:16px">
        <div><h1>نتائجي</h1><p class="small muted">كل امتحاناتك ودرجاتك في مكان واحد.</p></div>
      </div>

      <div class="card card-pad" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
        <div style="width:96px;height:96px;border-radius:18px;background:var(--primary-soft);display:flex;flex-direction:column;align-items:center;justify-content:center;color:var(--primary);flex:0 0 auto"><div style="font-size:25px;font-weight:800;line-height:30px">${ar(87)}٪</div><div class="tiny" style="font-weight:700">المعدل العام</div></div>
        <div style="flex:1;min-width:200px">
          <div style="font-weight:800;font-size:18px">ممتاز! مستواك في تقدّم مستمر</div>
          <div class="progress-row" style="margin-top:12px"><div class="progress"><span style="width:87%"></span></div><span class="pct">${ar(87)}٪ من إجمالي الدرجات</span></div>
        </div>
      </div>

      <div class="grid grid-3" style="margin-top:16px">
        <div class="stat"><div class="label">متوسط الدرجات</div><div class="value">0<small>٪</small></div></div>
        <div class="stat"><div class="label">امتحانات خلصتها</div><div class="value">${ar(14)}</div></div>
        <div class="stat"><div class="label">أعلى درجة</div><div class="value">${ar(98)}</div></div>
      </div>

      <div class="card card-pad" style="margin-top:16px">
        <h3 style="margin-bottom:16px">تقدّمك في الكورسات</h3>
        ${[['أساسيات البرمجة', 92], ['بايثون للمبتدئين', 85], ['مدخل الأمن السيبراني', 78]].map(([t, p]) => `<div class="progress-row" style="margin-bottom:12px"><span class="small" style="min-width:150px">${t}</span><div class="progress"><span style="width:${p}%"></span></div><span class="pct">${ar(p)}٪</span></div>`).join('')}
      </div>

      <div class="card" style="margin-top:16px;overflow:hidden">
        <div style="padding:16px 16px 8px"><h3>سجل الامتحانات</h3></div>
        <div class="table-wrap"><table class="table"><thead><tr><th>الامتحان</th><th>الكورس</th><th>التاريخ</th><th>الدرجة</th><th>التقييم</th></tr></thead><tbody>${rows}</tbody></table></div>
      </div>
    `),
    after: () => {}
  };
};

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
VIEWS.store = () => ({
  main: dashShell('store', `
    <div style="margin-bottom:16px"><h1>المتجر</h1><p class="small muted">كتب ومذكرات وأدوات المذاكرة.</p></div>
    <div class="card card-pad">
      <div style="font-weight:800;margin-bottom:4px">المتجر لسه مش فاتح</div>
      <p class="small muted">مفيش أي حاجة للبيع دلوقتي، ومفيش أي مبلغ بيتحصّل من المنصة. أول ما تتوفّر الكتب والمذكرات هتلاقيها هنا بأسعارها الحقيقية.</p>
      <a class="btn btn-outline" style="margin-top:16px" href="/library">شوف المكتبة</a>
    </div>
  `),
  after: () => {}
});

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
VIEWS.invoices = () => ({
  main: dashShell('invoices', `
    <div style="margin-bottom:16px"><h1>الفواتير</h1><p class="small muted">كل مدفوعاتك وسجل الفواتير.</p></div>
    <div class="grid grid-3" style="margin-bottom:16px">
      <div class="stat"><div class="label">إجمالي المدفوع</div><div class="value">${ar(0)}<small> ج.م</small></div></div>
      <div class="stat"><div class="label">فواتير مدفوعة</div><div class="value">${ar(0)}</div></div>
      <div class="stat"><div class="label">متأخر</div><div class="value" style="color:var(--warn)">${ar(0)}<small> ج.م</small></div></div>
    </div>
    <div class="card" style="overflow:hidden"><div class="table-wrap"><table class="table">
      <thead><tr><th>رقم الفاتورة</th><th>الكورس</th><th>التاريخ</th><th>المبلغ</th><th>الحالة</th><th></th></tr></thead>
      <tbody>${!INVOICES.length ? `<tr><td colspan="6" class="muted small" style="text-align:center;padding:24px">مفيش فواتير لسه.</td></tr>` : INVOICES.map((v) => `<tr>
        <td class="mono">${esc(v.no)}</td><td class="strong">${esc(v.course)}</td><td class="nowrap">${esc(v.date)}</td>
        <td>${esc(v.amount)}</td><td><span class="tag ${v.status === 'مدفوع' ? 'ok' : 'warn'}">${esc(v.status)}</span></td>
        <td><button class="btn btn-sm btn-soft" data-inv="${esc(v.no)}">عرض</button></td>
      </tr>`).join('')}</tbody>
    </table></div></div>
  `),
  after() {
    $$('[data-inv]').forEach((b) => b.onclick = () => {
      const v = INVOICES.find((x) => x.no === b.dataset.inv);
      openModal(`<h3>فاتورة ${esc(v.no)}</h3><p class="small muted" style="margin:8px 0 16px">${esc(v.date)}</p>
        <div class="list-row"><span class="muted small">الكورس</span><span class="spacer"></span><span style="font-weight:700">${esc(v.course)}</span></div>
        <div class="list-row"><span class="muted small">المبلغ</span><span class="spacer"></span><span style="font-weight:700">${esc(v.amount)}</span></div>
        <div class="list-row"><span class="muted small">الحالة</span><span class="spacer"></span><span class="tag ${v.status === 'مدفوع' ? 'ok' : 'warn'}">${esc(v.status)}</span></div>
        <button class="btn btn-primary btn-block" style="margin-top:16px" onclick="toast('بدأ تحميل الفاتورة');closeModal()">تحميل PDF</button>`);
    });
  }
});

/* ---------------- downloads ---------------- */
VIEWS.downloads = () => ({
  main: dashShell('downloads', `
    <div style="margin-bottom:16px"><h1>التحميلات</h1><p class="small muted">مذكرات وشيتات وكود المشاريع.</p></div>
    <div class="card" style="overflow:hidden"><div class="table-wrap"><table class="table">
      <thead><tr><th>الملف</th><th>النوع</th><th>الكورس</th><th>التاريخ</th><th>الحجم</th><th></th></tr></thead>
      <tbody>${!DOWNLOADS.length ? `<tr><td colspan="6" class="muted small" style="text-align:center;padding:24px">مفيش ملفات لسه.</td></tr>` : DOWNLOADS.map((d) => `<tr>
        <td><div class="row" style="gap:12px"><span class="ico" style="width:34px;height:34px;border-radius:9px;background:var(--surface-3);color:var(--primary);display:grid;place-items:center">${ICON.file}</span><span class="strong">${esc(d.name)}</span></div></td>
        <td><span class="tag">${esc(d.type)}</span></td><td>${esc(d.course)}</td><td class="nowrap">${esc(d.date)}</td><td class="mono">${esc(d.size)}</td>
        <td><button class="btn btn-sm btn-soft" data-dl="${esc(d.file)}">${ICON.download} تحميل</button></td>
      </tr>`).join('')}</tbody>
    </table></div></div>
  `),
  after() {
    $$('[data-dl]').forEach((b) => b.onclick = () => downloadFile(b.dataset.dl));
  }
});

function downloadFile(name) {
  const body = 'E.RS — أكاديمية البرمجة\n' + name + '\n\n' + 'هذا ملف تجريبي من منصة E.RS.\nالمحتوى الكامل متاح داخل الحصة على المنصة.\n';
  const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name.replace(/\.(md|txt)$/, '') + '.txt';
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast('بدأ التحميل');
}

/* ---------------- bookings ---------------- */
VIEWS.bookings = () => {
  const list = state.bookings || BOOKINGS;
  return {
    main: dashShell('bookings', `
      <div class="row-between wrap-row" style="margin-bottom:16px">
        <div><h1>حجوزاتي</h1><p class="small muted">حصص فردية مع المدرسين.</p></div>
        <button class="btn btn-primary" id="newBooking">${ICON.plus} احجز حصة</button>
      </div>
      <div class="grid grid-3">
        ${!list.length ? `<div class="card card-pad" style="grid-column:1/-1"><div style="font-weight:800;margin-bottom:4px">مفيش حجوزات لسه</div><p class="small muted">اختار ميعاد مع م. رحمة من الزرار اللي تحت.</p></div>` : ''}
        ${list.map((b, i) => `<article class="card card-pad">
          <div class="row" style="gap:12px;margin-bottom:12px"><div class="avatar">${esc(b.teacher[0])}</div><div><div style="font-weight:800">${esc(b.teacher)}</div><div class="tiny muted">${esc(b.mode)}</div></div></div>
          <div class="list-row" style="padding:8px 0"><span class="tiny muted">الحصة</span><span class="spacer"></span><span class="small" style="font-weight:700">${esc(b.subject)}</span></div>
          <div class="list-row" style="padding:8px 0"><span class="tiny muted">التاريخ</span><span class="spacer"></span><span class="small">${esc(b.date)}</span></div>
          <div class="list-row" style="padding:8px 0;border-bottom:0"><span class="tiny muted">الوقت</span><span class="spacer"></span><span class="small">${esc(b.time)}</span></div>
          <button class="btn btn-danger btn-block" style="margin-top:12px" data-cancel="${i}">إلغاء الحجز</button>
        </article>`).join('')}
        <button class="dashed" id="newBooking2">${ICON.cal}<div style="margin-top:8px;font-weight:800">احجز حصة</div></button>
      </div>
    `),
    after() {
      const open = () => openModal(`
        <h3>احجز حصة</h3><p class="small muted" style="margin:8px 0 16px">اختار المدرس والموعد المناسب.</p>
        <div class="field"><label>المدرس</label><select class="input" id="bTeacher">${TEACHERS.map((t) => `<option>${t.name}</option>`).join('')}</select></div>
        <div class="field"><label>الموضوع</label><input class="input" id="bSubject" placeholder="مثال: مراجعة الشروط"></div>
        <div class="field"><label>اليوم</label><select class="input" id="bDate"><option>السبت ٢ يناير</option><option>الاثنين ٤ يناير</option><option>الأربعاء ٦ يناير</option></select></div>
        <div class="field"><label>الوقت</label><select class="input" id="bTime"><option>٤:٠٠ م — ٥:٠٠ م</option><option>٥:٣٠ م — ٦:٣٠ م</option><option>٧:٠٠ م — ٨:٠٠ م</option></select></div>
        <button class="btn btn-primary btn-block" id="saveBooking">تأكيد الحجز</button>`);
      $('#newBooking').onclick = open;
      $('#newBooking2').onclick = open;
      const bind = () => {
        const b = $('#saveBooking');
        if (!b) return;
        b.onclick = () => {
          const item = { teacher: $('#bTeacher').value, subject: $('#bSubject').value.trim() || 'حصة مراجعة', date: $('#bDate').value, time: $('#bTime').value, mode: 'أونلاين' };
          state.bookings = [item].concat(state.bookings || BOOKINGS);
          save('bookings'); closeModal(); render(); toast('تم تأكيد الحجز');
        };
      };
      $('#newBooking').onclick = () => { open(); bind(); };
      $('#newBooking2').onclick = () => { open(); bind(); };
      $$('[data-cancel]').forEach((b) => b.onclick = () => {
        const i = +b.dataset.cancel;
        const cur = state.bookings || BOOKINGS.slice();
        cur.splice(i, 1);
        state.bookings = cur;
        save('bookings'); render(); toast('اتلغى الحجز');
      });
    }
  };
};

/* ---------------- live ---------------- */
VIEWS.live = () => ({
  main: dashShell('live', `
    <div style="margin-bottom:16px"><h1>البث المباشر</h1><p class="small muted">حصص مباشرة مع المدرسين — اسأل في الوقت الحقيقي.</p></div>
    <div class="live-grid">
      <div>
        <div class="player-shell vertical">
          ${videoPlayer({ src: MEDIA.liveFile, label: 'إعادة آخر بث', vertical: true })}
        </div>
        <div class="card card-pad" style="margin-top:16px">
          <div class="row" style="gap:8px;margin-bottom:8px"><span class="tag">${ICON.live} بث مباشر</span></div>
          <h2>مفيش بث شغّال دلوقتي</h2>
          <p class="small muted" style="margin-top:8px">لما يبدأ بث جديد هتلاقيه هنا، وهنبعتلك تنبيه.</p>
        </div>
      </div>
      <aside>
        <div class="card card-pad">
          <h3 style="margin-bottom:12px">بثوث قادمة</h3>
          ${LIVE.slice(1).map((l) => `<div class="list-row"><div class="ico">${ICON.video}</div><div style="flex:1"><div style="font-weight:700;font-size:14px">${esc(l.title)}</div><div class="tiny muted">${esc(l.when)}</div></div></div>`).join('') || '<p class="small muted" style="padding:8px 0">مفيش بثوث مجدولة.</p>'}
          <button class="btn btn-soft btn-block" style="margin-top:12px" onclick="toast('هنبعتلك تنبيه قبل البث')">${ICON.bell} ذكّرني</button>
        </div>
      </aside>
    </div>
  `),
  after: () => {}
});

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
VIEWS.school = () => ({
  main: dashShell('school', `
    <div class="row-between wrap-row" style="margin-bottom:16px">
      <div><h1>داشبورد المدرسة</h1><p class="small muted">نظرة عامة على الطلبة والمدرسين والاشتراكات.</p></div>
      <button class="btn btn-outline" onclick="toast('التقرير بيتبني… هيتحمّل PDF')">${ICON.download} تقرير الشهر</button>
    </div>
    <div class="grid grid-4">
      <div class="stat"><div class="label">الطلبة</div><div class="value">${ar(typeof STAFF_STUDENTS !== 'undefined' ? STAFF_STUDENTS.length : 0)}</div></div>
      <div class="stat"><div class="label">المدرسين</div><div class="value">${ar(TEACHERS.length)}</div></div>
      <div class="stat"><div class="label">الصفوف</div><div class="value">${ar(GRADES.length)}</div></div>
      <div class="stat"><div class="label">الكورسات</div><div class="value">${ar(COURSES.length)}</div></div>
    </div>

    <div class="card" style="margin-top:16px;overflow:hidden">
      <div style="padding:16px 16px 4px"><h3>الصفوف ونسبة التقدم</h3></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>الصف</th><th>الطلبة</th><th>الكورسات</th><th style="width:40%">التقدم</th></tr></thead>
        <tbody>${GRADES.map((g) => `<tr><td class="strong">${esc(g.name)}</td><td>${ar(g.students)}</td><td>${ar(g.courses)}</td>
          <td><div class="progress-row"><div class="progress"><span style="width:${g.progress}%"></span></div><span class="pct">${ar(g.progress)}٪</span></div></td></tr>`).join('')}</tbody>
      </table></div>
    </div>

    <div class="card card-pad" style="margin-top:16px">
      <h3 style="margin-bottom:8px">أحدث الاشتراكات</h3>
      ${[['سلمى محمود', 'أساسيات البرمجة', 'منذ ساعة', '١٤٠ ج.م'], ['يوسف عادل', 'بايثون للمبتدئين', 'منذ ٣ ساعات', '١٢٠ ج.م'], ['عمر حسن', 'باقة الطالب المتكاملة', 'أمس', '٣٩٠ ج.م']].map(([n, c, w, p]) => `<div class="list-row"><div class="avatar">${esc(n[0])}</div><div style="flex:1"><div style="font-weight:700">${esc(n)}</div><div class="tiny muted">${esc(c)} • ${esc(w)}</div></div><span class="tag ok">${esc(p)}</span></div>`).join('')}
    </div>
  `),
  after: () => {}
});

/* ---------------- staff panels (teacher + admin) ---------------- */
const TCH = TEACHERS[0];
const TCH_COURSES = COURSES.filter((c) => c.teacher === TCH.name);
const TCH_STUDENTS = [
  ['آدم محمد', 'أولى بكالوريا', 92, 'النهاردة'],
  ['سلمى محمود', 'أولى بكالوريا', 78, 'أمس'],
  ['يوسف عادل', 'تانية بكالوريا', 64, 'منذ ٣ أيام'],
  ['عمر حسن', 'تانية بكالوريا', 41, 'منذ أسبوع'],
  ['مريم سيد', 'أولى بكالوريا', 88, 'أمس'],
  ['كريم فؤاد', 'تانية بكالوريا', 55, 'منذ ٤ أيام']
];
const TCH_RESULTS = [
  ['آدم محمد', 'أساسيات البرمجة', 92, 'ممتاز'], ['سلمى محمود', 'أساسيات البرمجة', 78, 'جيد جدًا'],
  ['يوسف عادل', 'بايثون للمبتدئين', 64, 'جيد'], ['مريم سيد', 'أساسيات البرمجة', 88, 'ممتاز'],
  ['كريم فؤاد', 'بايثون للمبتدئين', 55, 'محتاج مراجعة'], ['عمر حسن', 'أساسيات البرمجة', 41, 'محتاج مراجعة']
];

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
function tchOverview() {
  const lessons = allLessons(COURSES[0]);
  return `${panelHead('لوحة المدرس', 'إدارة كورساتك وحصصك وطلابك.', `<a class="btn btn-primary" href="/teacher/new">${ICON.plus} حصة جديدة</a>`)}
    ${panelTabs('teacher', 'overview')}
    <div class="card card-pad" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      <div class="avatar lg">${esc(TCH.initial)}</div>
      <div style="flex:1;min-width:200px"><div style="font-weight:800;font-size:18px">${esc(TCH.name)}</div><p class="small muted">${esc(TCH.role)} • ${ar(TCH.courses)} كورس</p></div>
      <a class="btn btn-outline" href="/teacher/students">${ICON.users} طلابي</a>
    </div>
    <div class="grid grid-3" style="margin-top:16px">
      <div class="stat"><div class="label">طلبة عندي</div><div class="value">${ar(148)}</div></div>
      <div class="stat"><div class="label">حصص منشورة</div><div class="value">${ar(lessons.length)}</div></div>
      <div class="stat"><div class="label">متوسط التقييم</div><div class="value">${ar(4.9)}</div></div>
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      ${quickCard('#/teacher/courses', 'book', 'كورساتي', ar(TCH_COURSES.length) + ' كورس تحت إشرافك')}
      ${quickCard('#/teacher/lessons', 'video', 'الحصص', 'تعديل وترتيب حصص الكورسات')}
      ${quickCard('#/teacher/students', 'users', 'طلابي', ar(TCH_STUDENTS.length) + ' طالب في قوائمك')}
      ${quickCard('#/teacher/results', 'chart', 'النتايج', 'درجات الاختبارات والامتحانات')}
    </div>
    <div class="card" style="margin-top:16px;overflow:hidden">
      <div style="padding:16px 16px 4px"><h3>آخر الحصص</h3></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>الحصة</th><th>الكورس</th><th>المدة</th><th>الحالة</th><th></th></tr></thead>
      <tbody>${lessons.slice(0, 5).map((l) => `<tr><td class="strong">${esc(l.title)}</td><td>${esc(COURSES[0].title)}</td><td class="mono">${esc(l.dur)}</td><td><span class="tag ok">منشورة</span></td><td><a class="btn btn-sm btn-soft" href="/teacher/lesson/${COURSES[0].id}/${l.id}">تعديل</a></td></tr>`).join('')}</tbody></table></div>
    </div>`;
}

function tchCourses() {
  return `${panelHead('كورساتي', ar(TCH_COURSES.length) + ' كورس تحت إشرافك.', `<a class="btn btn-outline" href="/teacher/lessons">${ICON.video} الحصص</a>`)}
    ${panelTabs('teacher', 'courses')}
    <div class="grid grid-2">
      ${TCH_COURSES.map((c) => `<div class="card card-pad">
        <div class="row-between" style="gap:12px;align-items:flex-start">
          <div><div style="font-weight:800">${esc(c.title)}</div><div class="tiny muted" style="margin-top:4px">${esc(c.grade)} • ${esc(c.term)} • ${ar(allLessons(c).length)} حصة</div></div>
          <span class="tag pink">${esc(c.type)}</span>
        </div>
        <div class="row" style="gap:8px;margin-top:16px;flex-wrap:wrap">
          <a class="btn btn-sm btn-soft" href="/course/${c.id}">صفحة الكورس</a>
          <a class="btn btn-sm btn-soft" href="/teacher/lessons">تعديل الحصص</a>
        </div>
      </div>`).join('')}
    </div>`;
}

function tchLessons() {
  const c = COURSES[0];
  const lessons = allLessons(c);
  return `${panelHead('حصص الكورس', esc(c.title) + ' • ' + ar(lessons.length) + ' حصة.', `<a class="btn btn-primary" href="/teacher/new">${ICON.plus} حصة جديدة</a>`)}
    ${panelTabs('teacher', 'lessons')}
    <div class="card" style="overflow:hidden">
      <div class="table-wrap"><table class="table"><thead><tr><th>#</th><th>الحصة</th><th>الوحدة</th><th>المدة</th><th>الحالة</th><th></th></tr></thead>
      <tbody>${lessons.map((l, i) => {
        const unit = c.units.find((u) => u.lessons.some((x) => x.id === l.id));
        return `<tr><td class="mono">${ar(i + 1)}</td><td class="strong">${esc(l.title)}</td><td class="muted">${esc(unit ? unit.title : '')}</td><td class="mono">${esc(l.dur)}</td><td><span class="tag ok">منشورة</span></td>
        <td><div class="row" style="gap:8px"><a class="btn btn-sm btn-soft" href="/teacher/lesson/${c.id}/${l.id}">تعديل</a><a class="btn btn-sm btn-soft" href="/lesson/${c.id}/${l.id}">معاينة</a></div></td></tr>`;
      }).join('')}</tbody></table></div>
    </div>`;
}

function tchLessonEditor(params) {
  const c = courseById(params[1]) || COURSES[0];
  const l = allLessons(c).find((x) => x.id === params[2]) || allLessons(c)[0];
  const edits = LS.get('lessonEdits', {});
  const key = c.id + ':' + l.id;
  const saved = edits[key] || {};
  const title = saved.title || l.title;
  return `${panelHead('تعديل حصة', esc(c.title) + ' • ' + esc(l.dur), `<a class="btn btn-outline" href="/teacher/lessons">رجوع للحصص</a>`)}
    ${panelTabs('teacher', 'lessons')}
    <div class="grid split-wide">
      <div class="card card-pad">
        <label class="fld"><span>عنوان الحصة</span><input class="input" id="lesTitle" value="${esc(title)}"></label>
        <label class="fld"><span>المدة</span><input class="input" id="lesDur" value="${esc(l.dur)}"></label>
        <label class="fld"><span>وصف الحصة</span><textarea class="input" id="lesDesc" style="min-height:110px">${esc(saved.desc || l.summary || '')}</textarea></label>
        <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap">
          <button class="btn btn-primary" id="lesSave">حفظ التعديلات</button>
          <a class="btn btn-soft" href="/lesson/${c.id}/${l.id}">معاينة الحصة</a>
          <button class="btn btn-soft" id="lesReset">إرجاع الأصلي</button>
        </div>
        <p class="tiny muted" style="margin-top:12px">التعديلات بتتحفظ على الجهاز ده (نسخة تجريبية بدون سيرفر).</p>
      </div>
      <div>
        ${videoPlayer({ src: MEDIA.lessonFile, label: 'معاينة فيديو الحصة', vertical: true })}
        <div class="card card-pad" style="margin-top:12px">
          <div class="tiny muted">كود الحصة</div>
          <pre class="mono" style="margin:8px 0 0;white-space:pre-wrap;font-size:12px;line-height:18px">${esc(l.code || '')}</pre>
        </div>
      </div>
    </div>`;
}

function tchNewLesson() {
  const c = COURSES[0];
  return `${panelHead('حصة جديدة', 'ضيف حصة لكورس ' + esc(c.title) + '.', `<a class="btn btn-outline" href="/teacher/lessons">رجوع</a>`)}
    ${panelTabs('teacher', 'lessons')}
    <div class="card card-pad" style="max-width:720px">
      <label class="fld"><span>عنوان الحصة</span><input class="input" id="nlTitle" placeholder="مثال: المتغيرات وأنواع البيانات"></label>
      <label class="fld"><span>الوحدة</span><select class="input" id="nlUnit">${c.units.map((u) => `<option>${esc(u.title)}</option>`).join('')}</select></label>
      <label class="fld"><span>المدة</span><input class="input" id="nlDur" value="12:00"></label>
      <label class="fld"><span>شرح الحصة</span><textarea class="input" id="nlDesc" style="min-height:110px" placeholder="اكتب شرح مبسّط للحصة..."></textarea></label>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn btn-primary" id="nlSave">حفظ الحصة</button><a class="btn btn-soft" href="/teacher/lessons">إلغاء</a></div>
    </div>`;
}

function tchStudents() {
  return `${panelHead('طلابي', ar(TCH_STUDENTS.length) + ' طالب متسجل في كورساتك.', `<a class="btn btn-outline" href="/teacher/results">${ICON.chart} النتايج</a>`)}
    ${panelTabs('teacher', 'students')}
    <div class="card" style="overflow:hidden"><div class="table-wrap"><table class="table"><thead><tr><th>الطالب</th><th>الصف</th><th>التقدم</th><th>آخر نشاط</th><th></th></tr></thead>
    <tbody>${TCH_STUDENTS.map(([n, g, p, w]) => `<tr><td class="strong">${esc(n)}</td><td>${esc(g)}</td>
      <td><div class="progress-row" style="max-width:160px"><div class="progress"><span style="width:${p}%"></span></div><span class="pct">${ar(p)}٪</span></div></td>
      <td class="muted">${esc(w)}</td><td><a class="btn btn-sm btn-soft" href="/teacher/results">النتايج</a></td></tr>`).join('')}</tbody></table></div></div>`;
}

function tchResults() {
  return `${panelHead('النتايج', 'درجات اختبارات الطلبة في حصصك.', `<a class="btn btn-outline" href="/teacher/students">${ICON.users} الطلاب</a>`)}
    ${panelTabs('teacher', 'results')}
    <div class="card" style="overflow:hidden"><div class="table-wrap"><table class="table"><thead><tr><th>الطالب</th><th>الكورس</th><th>الدرجة</th><th>التقدير</th></tr></thead>
    <tbody>${TCH_RESULTS.map(([n, c, s, g]) => `<tr><td class="strong">${esc(n)}</td><td>${esc(c)}</td>
      <td><div class="progress-row" style="max-width:160px"><div class="progress"><span style="width:${s}%"></span></div><span class="pct">${ar(s)}٪</span></div></td>
      <td><span class="tag ${s >= 85 ? 'ok' : s >= 60 ? 'pink' : 'warn'}">${esc(g)}</span></td></tr>`).join('')}</tbody></table></div></div>`;
}

VIEWS.teacher = (params) => {
  const sub = params[0] || 'overview';
  let body;
  if (sub === 'lesson') body = tchLessonEditor(params);
  else if (sub === 'new') body = tchNewLesson();
  else if (sub === 'courses') body = tchCourses();
  else if (sub === 'lessons') body = tchLessons();
  else if (sub === 'students') body = tchStudents();
  else if (sub === 'results') body = tchResults();
  else body = tchOverview();
  return {
    main: dashShell('teacher', body),
    after: () => {
      const save = $('#lesSave');
      if (save) {
        save.onclick = () => {
          const edits = LS.get('lessonEdits', {});
          const key = (params[1] || COURSES[0].id) + ':' + (params[2] || '');
          edits[key] = { title: $('#lesTitle').value.trim(), dur: $('#lesDur').value.trim(), desc: $('#lesDesc').value.trim() };
          LS.set('lessonEdits', edits);
          toast('تم حفظ تعديلات الحصة');
        };
      }
      const reset = $('#lesReset');
      if (reset) reset.onclick = () => {
        const edits = LS.get('lessonEdits', {});
        delete edits[(params[1] || COURSES[0].id) + ':' + (params[2] || '')];
        LS.set('lessonEdits', edits);
        toast('رجعت الحصة للأصل');
        render();
      };
      const nl = $('#nlSave');
      if (nl) nl.onclick = () => {
        if (!$('#nlTitle').value.trim()) { toast('اكتب عنوان الحصة الأول'); return; }
        toast('تم حفظ الحصة — ظهرت في قائمة الحصص');
        go('#/teacher/lessons');
      };
    }
  };
};

/* ---- admin ---- */
const ADMIN_USERS = [
  ['رحمة سامح', 'مدرس', '—', 'نشط'], ['أحمد سالم', 'مدرس', '—', 'نشط'], ['مريم فتحي', 'مدرس', '—', 'نشط'],
  ['آدم محمد', 'طالب', 'أولى بكالوريا', 'نشط'], ['سلمى محمود', 'طالب', 'أولى بكالوريا', 'نشط'],
  ['يوسف عادل', 'طالب', 'تانية بكالوريا', 'موقوف'], ['عمر حسن', 'طالب', 'تانية بكالوريا', 'نشط'],
  ['مريم سيد', 'طالب', 'أولى بكالوريا', 'نشط'], ['كريم فؤاد', 'طالب', 'تانية بكالوريا', 'نشط']
];

function admOverview() {
  return `${panelHead('لوحة الأدمن', 'إدارة المنصة والطلبة والمحتوى والمدفوعات.', `<a class="btn btn-primary" href="/admin/students">${ICON.users} المستخدمين</a>`)}
    ${panelTabs('admin', 'overview')}
    <div class="grid grid-4">
      <div class="stat"><div class="label">المستخدمين</div><div class="value">${ar(659)}</div></div>
      <div class="stat"><div class="label">الكورسات</div><div class="value">${ar(COURSES.length)}</div></div>
      <div class="stat"><div class="label">الحصص</div><div class="value">${ar(COURSES.reduce((a, c) => a + allLessons(c).length, 0))}</div></div>
      <div class="stat"><div class="label">إيرادات الشهر</div><div class="value">${ar(18400)}<small> ج.م</small></div></div>
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      ${quickCard('#/admin/students', 'users', 'الطلاب', 'إدارة حسابات الطلبة وحالتهم')}
      ${quickCard('#/admin/teachers', 'shield', 'المدرسين', ar(TEACHERS.length) + ' مدرس على المنصة')}
      ${quickCard('#/admin/payments', 'file', 'المدفوعات', 'الفواتير والاشتراكات')}
      ${quickCard('#/admin/settings', 'gear', 'الإعدادات', 'بيانات المنصة والتواصل')}
    </div>
    <div class="card" style="margin-top:16px;overflow:hidden">
      <div style="padding:16px 16px 4px"><h3>أحدث الاشتراكات</h3></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>الطالب</th><th>الكورس</th><th>المبلغ</th><th>الحالة</th></tr></thead>
      <tbody>${[['سلمى محمود', 'أساسيات البرمجة', '١٤٠ ج.م', 'مدفوع'], ['يوسف عادل', 'بايثون للمبتدئين', '١٢٠ ج.م', 'مدفوع'], ['عمر حسن', 'باقة الطالب المتكاملة', '٣٩٠ ج.م', 'متأخر']].map(([n, c, p, s]) => `<tr><td class="strong">${esc(n)}</td><td>${esc(c)}</td><td class="mono">${esc(p)}</td><td>${statusTag(s)}</td></tr>`).join('')}</tbody></table></div>
    </div>`;
}

function admStudents() {
  const students = ADMIN_USERS.filter((u) => u[1] === 'طالب');
  return `${panelHead('الطلاب', ar(students.length) + ' طالب مسجل.', `<a class="btn btn-outline" href="/admin/teachers">${ICON.shield} المدرسين</a>`)}
    ${panelTabs('admin', 'students')}
    <div class="card" style="overflow:hidden"><div class="table-wrap"><table class="table"><thead><tr><th>الاسم</th><th>الصف</th><th>الحالة</th><th></th></tr></thead>
    <tbody>${students.map(([n, r, g, s], i) => `<tr><td class="strong">${esc(n)}</td><td>${esc(g)}</td><td>${statusTag(s)}</td>
      <td><button class="btn btn-sm btn-soft" data-user="${i}" data-name="${esc(n)}" data-state="${esc(s)}">تعديل</button></td></tr>`).join('')}</tbody></table></div></div>`;
}

function admTeachers() {
  return `${panelHead('المدرسين', ar(TEACHERS.length) + ' مدرس على المنصة.', `<a class="btn btn-outline" href="/admin/students">${ICON.users} الطلاب</a>`)}
    ${panelTabs('admin', 'teachers')}
    <div class="grid grid-3">
      ${TEACHERS.map((t) => `<div class="card card-pad">
        <div class="row" style="gap:12px;align-items:center"><div class="avatar lg">${esc(t.initial)}</div><div><div style="font-weight:800">${esc(t.name)}</div><div class="tiny muted">${esc(t.role)}</div></div></div>
        <p class="small muted" style="margin-top:12px">${esc(t.bio)}</p>
        <div class="row-between" style="margin-top:12px"><span class="tag pink">${ar(t.courses)} كورس</span><a class="btn btn-sm btn-soft" href="/teacher">لوحة المدرس</a></div>
      </div>`).join('')}
    </div>`;
}

function admPayments() {
  return `${panelHead('المدفوعات', 'فواتير واشتراكات الطلبة.', `<a class="btn btn-outline" href="/admin/settings">${ICON.gear} الإعدادات</a>`)}
    ${panelTabs('admin', 'payments')}
    <div class="grid grid-3" style="margin-bottom:16px">
      <div class="stat"><div class="label">إيرادات الشهر</div><div class="value">${ar(18400)}<small> ج.م</small></div></div>
      <div class="stat"><div class="label">فواتير مدفوعة</div><div class="value">${ar(INVOICES.filter((i) => i.status === 'مدفوع').length)}</div></div>
      <div class="stat"><div class="label">فواتير متأخرة</div><div class="value">${ar(INVOICES.filter((i) => i.status !== 'مدفوع').length)}</div></div>
    </div>
    <div class="card" style="overflow:hidden"><div class="table-wrap"><table class="table"><thead><tr><th>رقم الفاتورة</th><th>الكورس</th><th>التاريخ</th><th>المبلغ</th><th>الحالة</th></tr></thead>
    <tbody>${INVOICES.map((v) => `<tr><td class="mono">${esc(v.no)}</td><td class="strong">${esc(v.course)}</td><td class="muted">${esc(v.date)}</td><td class="mono">${esc(v.amount)}</td><td>${statusTag(v.status)}</td></tr>`).join('')}</tbody></table></div></div>`;
}

function admCodes() {
  const codes = LS.get('genCodes', []);
  return `${panelHead('أكواد التفعيل', ar(128) + ' كود متاح • ' + ar(42) + ' مستخدم.', `<button class="btn btn-primary" id="genCodes">${ICON.plus} توليد ١٠ أكواد</button>`)}
    ${panelTabs('admin', 'codes')}
    <div class="card card-pad">
      <p class="small muted">الأكواد بتتولد على الجهاز ده في النسخة التجريبية، وجاهزة للربط بسيرفر بعدين.</p>
      <div class="codes" id="codeList">${codes.length ? codes.map((c) => `<span class="code-chip mono">${esc(c)}</span>`).join('') : '<span class="tiny muted">مفيش أكواد مولّدة لحد دلوقتي.</span>'}</div>
    </div>`;
}

function admSettings() {
  const s = LS.get('settings', { name: 'E.RS', email: 'hello@ers.academy', phone: '+201554336448', notify: true });
  return `${panelHead('الإعدادات', 'بيانات المنصة والتواصل.', `<a class="btn btn-outline" href="/admin">${ICON.grid} نظرة عامة</a>`)}
    ${panelTabs('admin', 'settings')}
    <div class="card card-pad" style="max-width:720px">
      <label class="fld"><span>اسم المنصة</span><input class="input" id="stName" value="${esc(s.name)}"></label>
      <label class="fld"><span>إيميل التواصل</span><input class="input" id="stEmail" value="${esc(s.email)}"></label>
      <label class="fld"><span>رقم الدعم</span><input class="input" id="stPhone" value="${esc(s.phone)}"></label>
      <label class="fld row" style="gap:12px;align-items:center"><input type="checkbox" id="stNotify" ${s.notify ? 'checked' : ''} style="width:18px;height:18px"><span>إرسال إشعار للطلبة عند نشر حصة جديدة</span></label>
      <button class="btn btn-primary" id="stSave">حفظ الإعدادات</button>
    </div>`;
}

VIEWS.admin = (params) => {
  const sub = params[0] || 'overview';
  let body;
  if (sub === 'students') body = admStudents();
  else if (sub === 'teachers') body = admTeachers();
  else if (sub === 'payments') body = admPayments();
  else if (sub === 'codes') body = admCodes();
  else if (sub === 'settings') body = admSettings();
  else body = admOverview();
  return {
    main: dashShell('admin', body),
    after: () => {
      $$('[data-user]').forEach((b) => b.onclick = () => {
        const on = b.dataset.state === 'نشط';
        openModal(`<h3 style="margin-bottom:8px">${esc(b.dataset.name)}</h3>
          <p class="small muted" style="margin-bottom:16px">الدور: طالب • الحالة الحالية: ${esc(b.dataset.state)}</p>
          <div class="row" style="gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary" data-do="${on ? 'إيقاف' : 'تفعيل'}">${on ? 'إيقاف الحساب' : 'تفعيل الحساب'}</button>
            <button class="btn btn-soft" onclick="closeModal()">إلغاء</button>
          </div>`);
        $$('[data-do]').forEach((x) => x.onclick = () => {
          b.dataset.state = x.dataset.do === 'إيقاف' ? 'موقوف' : 'نشط';
          b.textContent = 'تعديل';
          closeModal();
          toast('تم تحديث حالة ' + b.dataset.name);
          render();
        });
      });
      const gen = $('#genCodes');
      if (gen) gen.onclick = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const list = [];
        for (let i = 0; i < 10; i++) {
          let s = '';
          for (let k = 0; k < 8; k++) s += chars[Math.floor(Math.random() * chars.length)];
          list.push('BUG-' + s);
        }
        LS.set('genCodes', list);
        toast('اتولّدت ١٠ أكواد');
        render();
      };
      const st = $('#stSave');
      if (st) st.onclick = () => {
        LS.set('settings', { name: $('#stName').value.trim(), email: $('#stEmail').value.trim(), phone: $('#stPhone').value.trim(), notify: $('#stNotify').checked });
        toast('تم حفظ الإعدادات');
      };
    }
  };
};
