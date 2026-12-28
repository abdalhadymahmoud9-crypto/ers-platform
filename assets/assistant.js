/* ============================================================
   E.RS — سلمى: المساعدة التفاعلية (واجهة)
   - بترد من محتوى المنصة بس، والنداء بيمر على دالة السيرفر (المفتاح مش هنا)
   - مفيش مكتبات، تحميل مؤجل لحد أول فتحة، وتشتغل على نت ضعيف
   ============================================================ */
(function () {
  'use strict';
  if (document.body && document.body.dataset.app === 'staff') return;

  var API = (typeof API_BASE !== 'undefined' && API_BASE) ? API_BASE : 'https://bug-api.awwab-ai.workers.dev';
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('ers.salma.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ers.salma.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var NAME = 'سلمى';
  var MAX_HISTORY = 40;
  var chat = LS.get('chat', []);
  var notes = LS.get('notes', []);
  var open = false;
  var tab = 'chat';
  var busy = false;

  var ICONS = {
    bug: '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><g fill="currentColor"><circle cx="20" cy="8.4" r="3.2"/><path d="M19.2 12.2c-4.5.2-7.3 4.1-7.3 9.5 0 5.6 3 10.3 7.3 10.3V12.2z"/><path d="M20.8 12.2c4.5.2 7.3 4.1 7.3 9.5 0 5.6-3 10.3-7.3 10.3V12.2z"/></g><g stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M17.2 6.2 14.8 2.6M22.8 6.2 25.2 2.6"/><path d="M12.9 16.8 7.8 14.2M12.5 21.6h-5M12.9 26.4 7.8 29"/><path d="M27.1 16.8l5.1-2.6M27.5 21.6h5M27.1 26.4l5.1 2.6"/></g></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h13"/><path d="m11 6 6 6-6 6"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9z"/><path d="M10 18.5a2 2 0 0 0 4 0"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M4.5 12h4M15.5 12h4M6.7 6.7l2.8 2.8M14.5 14.5l2.8 2.8M17.3 6.7l-2.8 2.8M9.5 14.5l-2.8 2.8"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 6"/></svg>',
    exam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>'
  };

  function el(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function user() { return (typeof AUTH !== 'undefined' && AUTH.user && AUTH.user()) || null; }
  function token() { return (typeof AUTH !== 'undefined' && AUTH.token && AUTH.token()) || ''; }

  /* ---------- سياق الطالب اللي بيتبعت مع السؤال (صغير: بيوفّر نت) ---------- */
  function buildCtx() {
    var u = user();
    var courses = [];
    var next = null;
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

  /* ---------- التنبيهات: كلها من بيانات حقيقية موجودة على المنصة ---------- */
  function today() { return new Date().toISOString().slice(0, 10); }

  function seedNotes() {
    var u = user();
    var out = notes.slice();

    function add(n) {
      if (!n || !n.id) return;
      if (out.some(function (x) { return x.id === n.id; })) return;
      out.push(n);
    }

    if (!LS.get('welcomed', false)) {
      add({
        id: 'welcome',
        kind: 'welcome',
        title: 'أهلاً بيك في E.RS',
        body: (u && u.name ? 'يا ' + u.name + '، ' : '') + 'أنا ' + NAME + '، مساعدتك هنا. اسألني عن الكورسات أو الدروس أو إزاي تستخدم المنصة.',
        at: Date.now(), read: false
      });
      LS.set('welcomed', true);
    }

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
      var key = 'remind-' + today();
      add({
        id: key,
        kind: 'next',
        title: 'درسك الجاي',
        body: '«' + next.title + '» في ' + leftCourse.title + (left > 1 ? ' — فاضل لك ' + left + ' دروس في الكورس.' : ' — آخر درس فاضل لك في الكورس.'),
        at: Date.now(), read: false
      });
    }

    list.forEach(function (c) {
      var ls = (typeof allLessons === 'function') ? allLessons(c) : [];
      ls.forEach(function (l) {
        if (!/اختبار|امتحان/.test(l.title || '')) return;
        if (done.indexOf(c.id + ':' + l.id) > -1) return;
        add({
          id: 'exam-' + c.id + '-' + l.id,
          kind: 'exam',
          title: 'فيه اختبار مستنيك',
          body: '«' + l.title + '» في ' + c.title + '.',
          at: Date.now(), read: false
        });
      });
    });

    if (out.length !== notes.length) {
      out.sort(function (a, b) { return b.at - a.at; });
      notes = out.slice(0, 30);
      LS.set('notes', notes);
    }
  }

  function unread() { return notes.filter(function (n) { return !n.read; }).length; }

  function pushNote(n) {
    notes.unshift(n);
    notes = notes.slice(0, 30);
    LS.set('notes', notes);
    paintBadge();
    if (open && tab === 'notes') paintNotes();
  }

  /* ---------- الواجهة ---------- */
  var fab, panel, chatBox, notesBox, input, sendBtn, badge, tabChat, tabNotes, notesDot, typingEl = null;

  function build() {
    fab = el('button', 'salma-fab');
    fab.type = 'button';
    fab.setAttribute('aria-label', 'افتح المساعدة ' + NAME);
    fab.innerHTML = ICONS.bug + '<span class="salma-fab-badge" hidden></span>';
    badge = fab.querySelector('.salma-fab-badge');
    fab.addEventListener('click', function () { toggle(true); });

    panel = el('section', 'salma-panel');
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', NAME + ' — مساعدة E.RS');
    panel.innerHTML =
      '<div class="salma-head">' +
        '<div class="salma-ava" aria-hidden="true">س</div>' +
        '<div class="salma-id"><span class="salma-name">' + NAME + '</span><span class="salma-role">مساعدة E.RS</span></div>' +
        '<button class="salma-x" type="button" aria-label="اقفل">' + ICONS.close + '</button>' +
      '</div>' +
      '<div class="salma-tabs" role="tablist">' +
        '<button class="salma-tab" role="tab" id="salmaTabChat" aria-selected="true" aria-controls="salmaChat">محادثة</button>' +
        '<button class="salma-tab" role="tab" id="salmaTabNotes" aria-selected="false" aria-controls="salmaNotes">تنبيهات <span class="salma-dot" hidden></span></button>' +
      '</div>' +
      '<div class="salma-body">' +
        '<div class="salma-chat" id="salmaChat" role="tabpanel" aria-labelledby="salmaTabChat"></div>' +
        '<div class="salma-notes" id="salmaNotes" role="tabpanel" aria-labelledby="salmaTabNotes" hidden></div>' +
      '</div>' +
      '<div class="salma-chips"></div>' +
      '<form class="salma-form"><input type="text" maxlength="400" placeholder="اكتب سؤالك…" aria-label="سؤالك" autocomplete="off"><button type="submit" aria-label="ابعت">' + ICONS.send + '</button></form>' +
      '<div class="salma-foot">بترد من محتوى المنصة بس — مش متأكدة؟ تقولك.</div>';

    panel.querySelector('.salma-x').addEventListener('click', function () { toggle(false); });
    chatBox = panel.querySelector('#salmaChat');
    notesBox = panel.querySelector('#salmaNotes');
    input = panel.querySelector('input');
    sendBtn = panel.querySelector('button[type="submit"]');
    tabChat = panel.querySelector('#salmaTabChat');
    tabNotes = panel.querySelector('#salmaTabNotes');
    notesDot = tabNotes.querySelector('.salma-dot');

    tabChat.addEventListener('click', function () { setTab('chat'); });
    tabNotes.addEventListener('click', function () { setTab('notes'); });
    panel.querySelector('.salma-form').addEventListener('submit', function (e) {
      e.preventDefault();
      send(input.value);
    });

    var chips = panel.querySelector('.salma-chips');
    ['إيه الكورسات اللي في المنصة؟', 'إزاي أبدأ أول درس؟', 'الدرس الجاي إيه؟', 'أتواصل مع المهندسة رحمة إزاي؟'].forEach(function (t) {
      var b = el('button', 'salma-chip');
      b.type = 'button';
      b.textContent = t;
      b.addEventListener('click', function () { send(t); });
      chips.appendChild(b);
    });

    document.body.appendChild(fab);
    document.body.appendChild(panel);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && open) toggle(false);
    });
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
    if (t === 'notes') {
      notes = notes.map(function (n) { return Object.assign({}, n, { read: true }); });
      LS.set('notes', notes);
      paintBadge();
      paintNotes();
    } else {
      paintChat();
      input.focus();
    }
  }

  function paintChat() {
    chatBox.innerHTML = '';
    if (!chat.length) {
      addBubble('bot', 'أهلاً! أنا ' + NAME + '، مساعدتك في E.RS. اسألني عن الكورسات أو الدروس أو أي حاجة في المنصة.');
    }
    chat.forEach(function (m) { addBubble(m.role === 'user' ? 'me' : 'bot', m.text); });
    if (typingEl) chatBox.appendChild(typingEl);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function addBubble(who, text) {
    var row = el('div', 'salma-msg ' + who);
    var b = el('div', 'salma-bub');
    b.textContent = text;
    row.appendChild(b);
    chatBox.appendChild(row);
    chatBox.scrollTop = chatBox.scrollHeight;
    return row;
  }

  function paintNotes() {
    notesBox.innerHTML = '';
    if (!notes.length) {
      notesBox.appendChild(el('div', 'salma-empty', 'مفيش تنبيهات جديدة. أول ما يحصل حاجة تخصك هتلاقيني هنا.'));
      return;
    }
    notes.forEach(function (n) {
      var icon = n.kind === 'welcome' ? ICONS.spark : n.kind === 'exam' ? ICONS.exam : n.kind === 'done' ? ICONS.check : ICONS.book;
      var card = el('div', 'salma-note' + (n.read ? '' : ' unread'));
      card.innerHTML = '<div class="salma-note-ico">' + icon + '</div><div><h4>' + esc(n.title) + '</h4><p>' + esc(n.body) + '</p></div>';
      notesBox.appendChild(card);
    });
  }

  function toggle(v) {
    open = typeof v === 'boolean' ? v : !open;
    panel.hidden = !open;
    if (open) {
      seedNotes();
      setTab(tab);
      paintBadge();
      setTimeout(function () { try { input.focus(); } catch (e) {} }, 30);
    }
  }

  /* ---------- إرسال ---------- */
  function send(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    busy = true;
    input.value = '';
    sendBtn.disabled = true;
    if (tab !== 'chat') setTab('chat');
    chat.push({ role: 'user', text: text });
    chat = chat.slice(-MAX_HISTORY);
    LS.set('chat', chat);
    addBubble('me', text);

    typingEl = el('div', 'salma-msg bot');
    typingEl.innerHTML = '<div class="salma-bub salma-typing"><i></i><i></i><i></i></div>';
    chatBox.appendChild(typingEl);
    chatBox.scrollTop = chatBox.scrollHeight;

    var history = chat.slice(-9).map(function (m) { return { role: m.role === 'user' ? 'user' : 'model', text: m.text }; });
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 25000);

    fetch(API + '/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history, ctx: buildCtx() }),
      signal: ctrl.signal
    }).then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (data) {
        var reply = (data && data.reply) ? String(data.reply) : '';
        if (!reply) reply = (data && data.error) ? String(data.error) : 'معلش، مش قادرة أرد دلوقتي. جرّب تاني بعد شوية.';
        finish(reply);
      })
      .catch(function () {
        finish('النت قطع عندي. جرّب تبعت تاني، ولو فضلت المشكلة كلّم المهندسة رحمة من صفحة «تواصل».');
      })
      .then(function () {
        clearTimeout(timer);
        busy = false;
        sendBtn.disabled = false;
      });
  }

  function finish(reply) {
    if (typingEl && typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);
    typingEl = null;
    chat.push({ role: 'assistant', text: reply });
    chat = chat.slice(-MAX_HISTORY);
    LS.set('chat', chat);
    addBubble('bot', reply);
  }

  /* ---------- تهنئة لما الطالب يخلّص درس (من غير ما نلمس كود الدرس) ---------- */
  function hookDone() {
    if (typeof window.markDone !== 'function' || window.markDone.__salma) return;
    var orig = window.markDone;
    var wrapped = function (courseId, lessonId) {
      var before = ((typeof state !== 'undefined' && state.done) || []).length;
      var r = orig.apply(this, arguments);
      var after = ((typeof state !== 'undefined' && state.done) || []).length;
      if (after > before) {
        var c = (typeof courseById === 'function') ? courseById(courseId) : null;
        var l = null;
        try {
          var ls = c ? allLessons(c) : [];
          l = ls.filter(function (x) { return x.id === lessonId; })[0];
        } catch (e) {}
        pushNote({
          id: 'done-' + courseId + '-' + lessonId,
          kind: 'done',
          title: 'برافو! خلّصت درس',
          body: '«' + ((l && l.title) || 'الدرس') + '»' + (c ? ' في ' + c.title : '') + '. كمّل على الدرس اللي بعده وأنا معاك.',
          at: Date.now(), read: false
        });
      }
      return r;
    };
    wrapped.__salma = true;
    window.markDone = wrapped;
  }

  function boot() {
    build();
    seedNotes();
    paintBadge();
    hookDone();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
