/* ============================================================
   E.RS — رحومة: فقاعة شات صغيرة (ويدجت دعم)
   - رسايلها هي: فقاعة + وشّها (وضعية من 16)
   - رسايل المنصة (تنبيه/موعد/تذكير): فقاعة تانية شكلها مختلف
   - النداء بيمر على /assistant على السيرفر — المفتاح مش هنا
   ============================================================ */
(function () {
  'use strict';
  if (document.body && document.body.dataset.app === 'staff') return;

  var R = window.RAHOMA || {};
  var C = R.copy || {};
  var API = (typeof API_BASE !== 'undefined' && API_BASE) ? API_BASE : 'https://bug-api.awwab-ai.workers.dev';
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('ers.rahoma.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ers.rahoma.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var MAX = 40;
  var chat = LS.get('chat', []);
  var notes = LS.get('notes', []);
  var open = false, min = LS.get('min', false), tab = 'chat', busy = false;

  /* ---------- الوضعيات ---------- */
  function file(key) {
    var f = (R.poses || {})[key] || (R.poses || {}).hello;
    return (R.dir || '/assets/rahouma/') + f + '.webp';
  }
  function thumbFile(key) {
    var f = (R.poses || {})[key] || (R.poses || {}).hello;
    return (R.dir || '/assets/rahouma/') + 'thumbs/' + f + '.webp';
  }
  function poseByFn(fn) { return (R.map || {})[fn] || (R.map || {}).fallback || 'hello'; }

  var ERSSalma = {
    pose: function (key, size, cls) {
      var px = size || 32;
      return '<img class="salma-pose ' + (cls || '') + '" data-pose="' + key + '" src="' + file(key) + '" width="' + px + '" height="' + px +
        '" alt="" loading="lazy" decoding="async">';
    },
    thumb: function (key, size, cls) {
      var px = size || 32;
      return '<img class="salma-pose ' + (cls || '') + '" data-pose="' + key + '" src="' + thumbFile(key) + '" width="' + px + '" height="' + px +
        '" alt="" loading="lazy" decoding="async">';
    },
    byFunction: poseByFn,
    /* كل رد بيتاخد وضعيته من وظيفته مش من كلامه */
    poseForReply: function (text) {
      var t = String(text || '');
      if (/مش متأكدة|مش عارفة|مش متأكد/.test(t)) return poseByFn('confused');
      if (/برافو|خلصت|مبروك|تحفة|عاش/.test(t)) return poseByFn('celebrate');
      if (/فاضل|درس|موعد|ميعاد|واجب|تذكير/.test(t)) return poseByFn('remind');
      if (/وحشت|غياب|مبعد/.test(t)) return poseByFn('away');
      if (/سلام|باي|إلى اللقاء/.test(t)) return poseByFn('bye');
      return poseByFn('fallback');
    },
    state: function (kind, o) {
      var x = o || {};
      var k = kind === 'loading' ? poseByFn('loading') : kind === 'error' ? poseByFn('error') : poseByFn('empty');
      return '<div class="salma-state" data-state="' + kind + '">' + ERSSalma.thumb(k, 64) +
        '<div><strong>' + esc(x.title || '') + '</strong>' + (x.text ? '<p>' + esc(x.text) + '</p>' : '') + '</div></div>';
    },
    open: function (q, fn) { toggle(true); if (q) send(q, fn); }
  };
  window.ERSSalma = ERSSalma;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function user() { return (typeof AUTH !== 'undefined' && AUTH.user && AUTH.user()) || null; }

  /* ---------- سياق الطالب ---------- */
  function buildCtx() {
    var u = user(), courses = [], next = null;
    var list = (typeof COURSES !== 'undefined' && COURSES) || [];
    var done = (typeof state !== 'undefined' && state.done) || [];
    list.forEach(function (c) {
      var ls = (typeof allLessons === 'function') ? allLessons(c) : [];
      var d = ls.filter(function (l) { return done.indexOf(c.id + ':' + l.id) > -1; }).length;
      courses.push({ title: c.title, grade: c.grade, term: c.term, lessons: ls.length, done: d });
      if (!next) {
        var nx = ls.filter(function (l) { return done.indexOf(c.id + ':' + l.id) < 0; })[0];
        if (nx) next = { course: c.title, lesson: nx.title };
      }
    });
    var grade = '';
    try { grade = (u && u.profile && (u.profile.grade || u.profile.track)) || ''; } catch (e) {}
    var asked = chat.filter(function (m) { return m.role === 'user'; }).length;
    return { name: (u && u.name) || '', grade: grade, page: location.pathname, courses: courses, next: next, loggedIn: !!u, first: asked <= 1 };
  }

  /* ---------- الستريك والغياب ---------- */
  function visit() {
    var v = LS.get('visit', { last: '', streak: 0 });
    var today = new Date().toISOString().slice(0, 10);
    if (v.last === today) return { gap: 0, streak: v.streak || 1 };
    var gap = v.last ? Math.round((new Date(today) - new Date(v.last)) / 864e5) : 0;
    var streak = gap === 1 ? (v.streak || 0) + 1 : 1;
    LS.set('visit', { last: today, streak: streak });
    return { gap: gap, streak: streak };
  }
  function today() { return new Date().toISOString().slice(0, 10); }

  /* ---------- التنبيهات = رسايل المنصة ---------- */
  function seedNotes() {
    var u = user(), out = notes.slice();
    function add(n) { if (n && n.id && !out.some(function (x) { return x.id === n.id; })) out.push(n); }
    var v = visit();

    if (!LS.get('welcomed', false)) {
      add({ id: 'welcome', kind: 'welcome', sys: false, pose: poseByFn('welcome'), title: (C.welcome || {}).title, body: (u && u.name ? 'يا ' + u.name + '، ' : '') + ((C.welcome || {}).body || ''), at: Date.now(), read: false });
      LS.set('welcomed', true);
    }
    if (v.gap >= 3) add({ id: 'away-' + today(), kind: 'away', pose: poseByFn('away'), title: (C.away || {}).title, body: 'بقالك ' + v.gap + ' أيام مبعد. ' + ((C.away || {}).body || ''), at: Date.now(), read: false });
    if (v.streak >= 3) add({ id: 'streak-' + today(), kind: 'streak', pose: poseByFn('celebrate'), title: ((C.streak || {}).title || 'ثبات') + ' ' + v.streak + ' أيام', body: (C.streak || {}).body || '', at: Date.now(), read: false });

    var list = (typeof COURSES !== 'undefined' && COURSES) || [];
    var done = (typeof state !== 'undefined' && state.done) || [];
    var next = null, leftCourse = null, left = 0;
    list.forEach(function (c) {
      var ls = (typeof allLessons === 'function') ? allLessons(c) : [];
      if (!ls.length) return;
      var rem = ls.filter(function (l) { return done.indexOf(c.id + ':' + l.id) < 0; });
      if (rem.length && !next) { next = rem[0]; leftCourse = c; left = rem.length; }
    });
    if (next && leftCourse) {
      add({ id: 'remind-' + today(), kind: 'next', pose: poseByFn('remind'), title: (C.next || {}).title, body: '«' + next.title + '» في ' + leftCourse.title + (left > 1 ? ' — فاضل لك ' + left + ' دروس.' : ' — آخر درس فاضل.'), at: Date.now(), read: false });
    }
    list.forEach(function (c) {
      var ls = (typeof allLessons === 'function') ? allLessons(c) : [];
      ls.forEach(function (l) {
        if (!/اختبار|امتحان/.test(l.title || '')) return;
        if (done.indexOf(c.id + ':' + l.id) > -1) return;
        add({ id: 'exam-' + c.id + '-' + l.id, kind: 'exam', pose: poseByFn('remind'), title: (C.exam || {}).title, body: '«' + l.title + '» في ' + c.title, at: Date.now(), read: false });
      });
    });

    if (out.length !== notes.length) {
      out.sort(function (a, b) { return b.at - a.at; });
      notes = out.slice(0, 30);
      LS.set('notes', notes);
    }
  }

  function unread() { return notes.filter(function (n) { return !n.read; }).length; }

  function deliver() {
    var sent = LS.get('delivered', []), changed = false;
    notes.forEach(function (n) {
      if (!n.id || sent.indexOf(n.id) > -1) return;
      sent.push(n.id); changed = true;
      chat.push(n.sys === false ? { role: 'her', text: n.title + '. ' + n.body, pose: n.pose } : { role: 'sys', text: n.title + ' — ' + n.body, pose: n.pose });
    });
    if (changed) {
      chat = chat.slice(-MAX);
      LS.set('chat', chat);
      LS.set('delivered', sent.slice(-80));
    }
  }

  function pushNote(n) {
    notes.unshift(n); notes = notes.slice(0, 30); LS.set('notes', notes);
    paintBadge();
    var sent = LS.get('delivered', []);
    if (sent.indexOf(n.id) < 0) {
      sent.push(n.id);
      chat.push({ role: 'sys', text: n.title + ' — ' + n.body, pose: n.pose });
      chat = chat.slice(-MAX); LS.set('chat', chat); LS.set('delivered', sent.slice(-80));
    }
    if (open) paintChat();
  }

  /* ---------- الواجهة ---------- */
  var fab, panel, chatBox, notesBox, input, sendBtn, badge, tabChat, tabNotes, notesDot, typing = null, chipsEl;

  function build() {
    fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'salma-fab';
    fab.setAttribute('aria-label', 'افتح رحومة — مساعدتك في E.RS');
    fab.innerHTML = '<img src="' + thumbFile('hello') + '" alt="" width="56" height="56" loading="eager"><span class="salma-fab-badge" hidden></span>';
    badge = fab.querySelector('.salma-fab-badge');
    fab.addEventListener('click', function () { toggle(true); });

    panel = document.createElement('section');
    panel.className = 'salma-panel' + (min ? ' salma-min' : '');
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'رحومة — مساعدة E.RS');
    panel.innerHTML =
      '<div class="salma-head">' +
        '<span class="salma-ava">' + ERSSalma.pose('welcome', 34) + '</span>' +
        '<span class="salma-id"><span class="salma-name">' + (R.name || 'رحومة') + '</span><span class="salma-role">' + (R.role || '') + '</span></span>' +
        '<button class="salma-min-btn" type="button" aria-label="صغّر">' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 12h12"/></svg>' + '</button>' +
        '<button class="salma-x" type="button" aria-label="اقفل">' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>' + '</button>' +
      '</div>' +
      '<div class="salma-tabs" role="tablist">' +
        '<button class="salma-tab" role="tab" id="salmaTabChat" aria-selected="true">محادثة</button>' +
        '<button class="salma-tab" role="tab" id="salmaTabNotes" aria-selected="false">التنبيهات <span class="salma-dot" hidden></span></button>' +
      '</div>' +
      '<div class="salma-body">' +
        '<div class="salma-chat" id="salmaChat" role="tabpanel"></div>' +
        '<div class="salma-notes" id="salmaNotes" role="tabpanel" hidden></div>' +
      '</div>' +
      '<div class="salma-chips"></div>' +
      '<form class="salma-form"><input type="text" maxlength="400" placeholder="اسأل رحومة…" aria-label="سؤالك" autocomplete="off">' +
        '<button type="submit" aria-label="ابعت"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h13"/><path d="m11 6 6 6-6 6"/></svg></button></form>';

    panel.querySelector('.salma-x').addEventListener('click', function () { toggle(false); });
    panel.querySelector('.salma-min-btn').addEventListener('click', function () {
      min = !min;
      LS.set('min', min);
      panel.classList.toggle('salma-min', min);
      if (!min) paintChat();
    });
    chatBox = panel.querySelector('#salmaChat');
    notesBox = panel.querySelector('#salmaNotes');
    input = panel.querySelector('input');
    sendBtn = panel.querySelector('button[type="submit"]');
    tabChat = panel.querySelector('#salmaTabChat');
    tabNotes = panel.querySelector('#salmaTabNotes');
    notesDot = tabNotes.querySelector('.salma-dot');
    chipsEl = panel.querySelector('.salma-chips');

    tabChat.addEventListener('click', function () { setTab('chat'); });
    tabNotes.addEventListener('click', function () { setTab('notes'); });
    panel.querySelector('.salma-form').addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });

    (R.chips || []).forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'salma-chip'; b.textContent = t;
      b.addEventListener('click', function () { send(t); });
      chipsEl.appendChild(b);
    });

    document.body.appendChild(fab);
    document.body.appendChild(panel);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) toggle(false); });
    paintBadge();
  }

  function paintBadge() {
    var n = unread();
    if (badge) { badge.hidden = n === 0; badge.textContent = n > 9 ? '9+' : String(n); }
    if (notesDot) { notesDot.hidden = n === 0; notesDot.textContent = n > 9 ? '9+' : String(n); }
  }

  function setTab(t) {
    tab = t;
    tabChat.setAttribute('aria-selected', t === 'chat' ? 'true' : 'false');
    tabNotes.setAttribute('aria-selected', t === 'notes' ? 'true' : 'false');
    chatBox.hidden = t !== 'chat';
    notesBox.hidden = t !== 'notes';
    chipsEl.hidden = t !== 'chat';
    if (t === 'notes') {
      notes = notes.map(function (n) { return Object.assign({}, n, { read: true }); });
      LS.set('notes', notes); paintBadge(); paintNotes();
    } else { paintChat(); try { input.focus(); } catch (e) {} }
  }

  function paintChat() {
    chatBox.innerHTML = '';
    if (!chat.length) {
      chatBox.innerHTML = '<div class="salma-msg her">' + ERSSalma.pose(poseByFn('welcome'), 40) +
        '<div class="salma-bub"><strong>' + esc(R.greeting || '') + '</strong><br>' + esc(R.intro || '') + '</div></div>';
    }
    chat.forEach(function (m) { bubble(m.role, m.text, m.pose); });
    if (typing) chatBox.appendChild(typing);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function bubble(role, text, pose) {
    var row = document.createElement('div');
    if (role === 'sys') {
      row.className = 'salma-msg sys';
      row.innerHTML = '<div class="salma-sys"><span class="salma-sys-tag">تنبيه من المنصة</span>' + esc(text) + '</div>';
    } else if (role === 'user') {
      row.className = 'salma-msg me';
      row.innerHTML = '<div class="salma-bub">' + esc(text) + '</div>';
    } else {
      row.className = 'salma-msg her';
      row.innerHTML = ERSSalma.pose(pose || poseByFn('fallback'), 40) + '<div class="salma-bub">' + esc(text) + '</div>';
    }
    chatBox.appendChild(row);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function paintNotes() {
    notesBox.innerHTML = '';
    if (!notes.length) { notesBox.innerHTML = ERSSalma.state('empty', C.notesEmpty || {}); return; }
    notes.forEach(function (n) {
      var card = document.createElement('div');
      card.className = 'salma-note' + (n.read ? '' : ' unread');
      card.innerHTML = '<div class="salma-note-ico">' + ERSSalma.thumb(n.pose || poseByFn('remind'), 30) + '</div>' +
        '<div><h4>' + esc(n.title) + '</h4><p>' + esc(n.body) + '</p></div>';
      notesBox.appendChild(card);
    });
  }

  function toggle(v) {
    open = typeof v === 'boolean' ? v : !open;
    panel.hidden = !open;
    if (open) {
      seedNotes(); deliver(); setTab(tab); paintBadge();
      setTimeout(function () { try { input.focus(); } catch (e) {} }, 30);
    }
  }

  /* ---------- إرسال ---------- */
  function send(text, fn) {
    text = String(text || '').trim();
    if (!text || busy) return;
    busy = true; input.value = ''; sendBtn.disabled = true;
    if (tab !== 'chat') setTab('chat');
    chat.push({ role: 'user', text: text }); chat = chat.slice(-MAX); LS.set('chat', chat);
    bubble('user', text);

    typing = document.createElement('div');
    typing.className = 'salma-msg her';
    typing.innerHTML = ERSSalma.pose(fn || poseByFn('listening'), 40) + '<div class="salma-bub salma-typing"><i></i><i></i><i></i></div>';
    chatBox.appendChild(typing); chatBox.scrollTop = chatBox.scrollHeight;

    var history = chat.filter(function (m) { return m.role !== 'sys'; }).slice(-9).map(function (m) {
      return { role: m.role === 'user' ? 'user' : 'model', text: m.text };
    });
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 25000);

    fetch(API + '/assistant', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history, ctx: buildCtx() }), signal: ctrl.signal
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) {
        var reply = (d && d.reply) ? String(d.reply) : ((d && d.error) ? String(d.error) : (R.fallback || ''));
        finish(reply);
      })
      .catch(function () { finish(R.offline || ''); })
      .then(function () { clearTimeout(timer); busy = false; sendBtn.disabled = false; });
  }

  function finish(reply) {
    if (typing && typing.parentNode) typing.parentNode.removeChild(typing);
    typing = null;
    var pose = ERSSalma.poseForReply(reply);
    chat.push({ role: 'her', text: reply, pose: pose }); chat = chat.slice(-MAX); LS.set('chat', chat);
    bubble('her', reply, pose);
  }

  /* ---------- تهنئة على درس ---------- */
  function hookDone() {
    if (typeof window.markDone !== 'function' || window.markDone.__rahoma) return;
    var orig = window.markDone;
    var wrapped = function (courseId, lessonId) {
      var before = ((typeof state !== 'undefined' && state.done) || []).length;
      var r = orig.apply(this, arguments);
      var after = ((typeof state !== 'undefined' && state.done) || []).length;
      if (after > before) {
        var c = (typeof courseById === 'function') ? courseById(courseId) : null;
        var l = null;
        try { l = c ? allLessons(c).filter(function (x) { return x.id === lessonId; })[0] : null; } catch (e) {}
        pushNote({ id: 'done-' + courseId + '-' + lessonId, kind: 'done', pose: poseByFn('celebrate'), title: (C.done || {}).title || 'برافو', body: '«' + ((l && l.title) || 'الدرس') + '»' + (c ? ' في ' + c.title : '') + '. ' + ((C.done || {}).body || ''), at: Date.now(), read: false });
      }
      return r;
    };
    wrapped.__rahoma = true;
    window.markDone = wrapped;
  }

  /* ---------- زر «مش فاهم» ---------- */
  function lessonTitle() {
    var h = document.querySelector('#app h1') || document.querySelector('#app h2');
    return h ? h.textContent.trim() : '';
  }
  function injectLessonButton() {
    if (location.pathname.indexOf('/lesson/') !== 0) return;
    if (document.querySelector('.salma-nope')) return;
    var host = document.querySelector('#app .page-head') || document.querySelector('#app .wrap');
    if (!host) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn salma-nope';
    b.innerHTML = ERSSalma.thumb(poseByFn('notClear'), 24) + '<span>' + (C.nope || 'مش فاهم') + '</span>';
    b.addEventListener('click', function () {
      var t = lessonTitle();
      var tpl = C.nopeAsk || 'مش فاهم درس «{title}» — اشرحيهولي من محتوى المنصة.';
      ERSSalma.open(t ? tpl.replace('{title}', t) : 'مش فاهم الدرس ده — اشرحيهولي من محتوى المنصة.', poseByFn('notClear'));
    });
    host.appendChild(b);
  }

  /* ---------- حالات الصفحة ---------- */
  function decorateStates() {
    var empties = document.querySelectorAll('#app .empty:not([data-rahoma])');
    for (var i = 0; i < empties.length; i++) {
      empties[i].setAttribute('data-rahoma', '1');
      var slot = document.createElement('div');
      slot.className = 'salma-state-slot';
      slot.innerHTML = ERSSalma.thumb(poseByFn('empty'), 64);
      empties[i].insertBefore(slot, empties[i].firstChild);
    }
  }
  function watch() {
    var app = document.getElementById('app');
    if (!app || !window.MutationObserver) return;
    var t = null;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () { injectLessonButton(); decorateStates(); }, 120);
    }).observe(app, { childList: true, subtree: true });
  }

  /* الزر العايم: بيختفي لو هيركب على أي زر أو شريط تشغيل أو الفوتر */
  function fabGuard() {
    var raf = 0;
    var check = function () {
      raf = 0;
      if (!fab || !fab.isConnected) return;
      var f = fab.getBoundingClientRect();
      var zone = {l: f.left - 6, t: f.top - 6, r: f.right + 6, b: f.bottom + 6};
      var hit = false;
      var els = document.querySelectorAll('a.btn, button.btn, .codewin-foot, .code-run-bar, .salma-nope, .footer, .salma-form, .cta-row');
      for (var i = 0; i < els.length; i++) {
        var r = els[i].getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.left < zone.r && r.right > zone.l && r.top < zone.b && r.bottom > zone.t) { hit = true; break; }
      }
      fab.classList.toggle('salma-fab-away', hit);
    };
    var onScroll = function () { if (!raf) raf = requestAnimationFrame(check); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    var app = document.getElementById('app');
    if (app && window.MutationObserver) new MutationObserver(onScroll).observe(app, { childList: true, subtree: true });
    check();
    window.__rahomaFabCheck = check;
  }

  function boot() {
    build(); seedNotes(); deliver(); paintBadge(); hookDone(); injectLessonButton(); decorateStates(); watch(); fabGuard();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
