/* ============================================================
   E.RS — سلمى: المساعدة التفاعلية (واجهة)
   - مكوّن واحد قابل لإعادة الاستخدام، متحرّك باسم «بوز» (pose)
   - الماسكوت (الصور المتحركة) مش منشور لحد ما الملفات المعتمدة توصل:
     كل بوز بيقع على بديل SVG بنفس الهوية، وأول ما الملفات توصل
     بتتحط في ERSSalma.POSES من غير أي تغيير في باقي الكود.
   - النداء بيمر على دالة السيرفر (/assistant) — المفتاح مش هنا.
   ============================================================ */
(function () {
  'use strict';
  if (document.body && document.body.dataset.app === 'staff') return;

  var API = (typeof API_BASE !== 'undefined' && API_BASE) ? API_BASE : 'https://bug-api.awwab-ai.workers.dev';
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('ers.salma.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('ers.salma.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var R = window.RAHOMA || {};
  var NAME = R.name || 'رحومة';
  var C = R.copy || {};
  var MAX_HISTORY = 40;
  var chat = LS.get('chat', []);
  var notes = LS.get('notes', []);
  var open = false;
  var tab = 'chat';
  var busy = false;

  /* ---------- المكوّن: بوز واحد لكل حالة ---------- */
  var POSES = {
    welcome: 'ترحيب أول زيارة',
    think: 'بتفكر / مش فاهم',
    nudge: 'تذكير بمهمة ناقصة',
    celebrate: 'تهنئة وإنجاز',
    away: 'رجوع بعد غياب',
    loading: 'تحميل',
    empty: 'فاضي',
    error: 'خطأ',
    sticker_hi: 'ستيكر ترحيب',
    sticker_ok: 'ستيكر تمام',
    sticker_think: 'ستيكر تفكير',
    sticker_love: 'ستيكر حب',
    sticker_sad: 'ستيكر زعلان',
    sticker_win: 'ستيكر نجاح'
  };

  var ERSSalma = {
    POSES: POSES,
    /* مسارات الصور المتحركة — بتتظبط مرة واحدة أول ما الملفات المعتمدة توصل */
    SRC: {},
    setPoses: function (map) { Object.assign(ERSSalma.SRC, map || {}); ERSSalma.refresh(); },
    pose: function (name, size) {
      var n = POSES[name] ? name : 'welcome';
      var px = size || 40;
      var src = ERSSalma.SRC[n];
      if (src) {
        return '<img class="salma-pose" data-pose="' + n + '" width="' + px + '" height="' + px +
          '" src="' + src + '" alt="" loading="lazy" decoding="async">';
      }
      return '<span class="salma-pose salma-pose-fallback" data-pose="' + n + '" data-temp="1" title="صورة مؤقتة — الماسكوت المتحرك لسه مش منشور" style="width:' + px + 'px;height:' + px +
        'px">' + fallbackFace(n) + '</span>';
    },
    state: function (kind, o) {
      var x = o || {};
      return '<div class="salma-state" data-state="' + kind + '">' + ERSSalma.pose(kind, 56) +
        '<div><strong>' + esc(x.title || '') + '</strong>' + (x.text ? '<p>' + esc(x.text) + '</p>' : '') + '</div></div>';
    },
    open: function (q) { toggle(true); if (q) send(q); },
    refresh: function () {
      var slots = document.querySelectorAll('.salma-pose[data-pose]');
      for (var i = 0; i < slots.length; i++) {
        var n = slots[i].getAttribute('data-pose');
        if (!ERSSalma.SRC[n]) continue;
        var img = document.createElement('img');
        img.className = 'salma-pose';
        img.setAttribute('data-pose', n);
        img.src = ERSSalma.SRC[n];
        img.alt = '';
        img.width = slots[i].offsetWidth || 40;
        img.height = slots[i].offsetHeight || 40;
        slots[i].parentNode.replaceChild(img, slots[i]);
      }
    }
  };
  window.ERSSalma = ERSSalma;

  function fallbackFace(n) {
    var mood = {
      welcome: 'M14 26c2.6 2.6 8.4 2.6 11 0',
      think: 'M15 27h9',
      nudge: 'M15 27c1.6 1.6 6.4 1.6 8 0',
      celebrate: 'M13 25c3.4 3.4 10.6 3.4 14 0',
      away: 'M15 27c1.6-1.4 6.4-1.4 8 0',
      loading: 'M16 27h8',
      empty: 'M16 27h8',
      error: 'M15 28c1.6-1.6 6.4-1.6 8 0'
    }[n] || 'M15 27c1.6 1.6 6.4 1.6 8 0';
    return '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true">' +
      '<rect x="1.5" y="1.5" width="37" height="37" rx="12" fill="#FCE3EE" stroke="#E82B80" stroke-width="1.6"/>' +
      '<path d="M11 15.5c0-2.2 1.8-4 4-4h10c2.2 0 4 1.8 4 4v8c0 2.2-1.8 4-4 4H11z" fill="#E82B80" opacity=".12"/>' +
      '<circle cx="15.5" cy="19" r="1.7" fill="#2A0D1B"/><circle cx="24.5" cy="19" r="1.7" fill="#2A0D1B"/>' +
      '<path d="' + mood + '" stroke="#2A0D1B" stroke-width="1.8" stroke-linecap="round"/>' +
      '<text x="20" y="35" text-anchor="middle" font-family="Almarai, sans-serif" font-size="7" font-weight="800" fill="#B3155C">" + (R.initial || "ر") + "</text></svg>';
  }

  var ICONS = {
    bug: '<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><g fill="currentColor"><circle cx="20" cy="8.4" r="3.2"/><path d="M19.2 12.2c-4.5.2-7.3 4.1-7.3 9.5 0 5.6 3 10.3 7.3 10.3V12.2z"/><path d="M20.8 12.2c4.5.2 7.3 4.1 7.3 9.5 0 5.6-3 10.3-7.3 10.3V12.2z"/></g><g stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M17.2 6.2 14.8 2.6M22.8 6.2 25.2 2.6"/><path d="M12.9 16.8 7.8 14.2M12.5 21.6h-5M12.9 26.4 7.8 29"/><path d="M27.1 16.8l5.1-2.6M27.5 21.6h5M27.1 26.4l5.1 2.6"/></g></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h13"/><path d="m11 6 6 6-6 6"/></svg>',
    sticker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7z"/><path d="M14 3v7h7"/><path d="M9 14c1.5 1.5 4.5 1.5 6 0"/></svg>'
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

  /* ---------- سياق الطالب ---------- */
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

  /* ---------- الستريك والغياب ---------- */
  function visit() {
    var v = LS.get('visit', { last: '', streak: 0 });
    var today = new Date().toISOString().slice(0, 10);
    if (v.last === today) return { gap: 0, streak: v.streak || 1, fresh: false };
    var gap = 1;
    if (v.last) {
      gap = Math.round((new Date(today) - new Date(v.last)) / 864e5);
    }
    var streak = gap === 1 ? (v.streak || 0) + 1 : 1;
    LS.set('visit', { last: today, streak: streak });
    return { gap: v.last ? gap : 0, streak: streak, fresh: !v.last };
  }

  /* ---------- التنبيهات ---------- */
  function today() { return new Date().toISOString().slice(0, 10); }

  function seedNotes() {
    var u = user();
    var out = notes.slice();
    function add(n) {
      if (!n || !n.id) return;
      if (out.some(function (x) { return x.id === n.id; })) return;
      out.push(n);
    }

    var v = visit();

    if (!LS.get('welcomed', false)) {
      add({
        id: 'welcome', kind: 'welcome', pose: 'welcome',
        title: (C.welcome || {}).title || 'أهلاً بيك في E.RS',
        body: (u && u.name ? 'يا ' + u.name + '، ' : '') + ((C.welcome || {}).body || ''),
        at: Date.now(), read: false
      });
      LS.set('welcomed', true);
    }

    if (v.gap >= 3) {
      add({
        id: 'away-' + today(), kind: 'away', pose: 'away',
        title: (C.away || {}).title || 'وحشتنا',
        body: 'بقالك ' + v.gap + ' أيام مبعد. ' + ((C.away || {}).body || ''),
        at: Date.now(), read: false
      });
    }

    if (v.streak >= 3) {
      add({
        id: 'streak-' + today(), kind: 'streak', pose: 'celebrate',
        title: ((C.streak || {}).title || 'ثبات') + ' ' + v.streak + ' أيام',
        body: (C.streak || {}).body || '',
        at: Date.now(), read: false
      });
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
      add({
        id: 'remind-' + today(), kind: 'next', pose: 'nudge',
        title: (C.next || {}).title || 'فاضل لك درس',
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
          id: 'exam-' + c.id + '-' + l.id, kind: 'exam', pose: 'nudge',
          title: (C.exam || {}).title || 'فيه اختبار مستنيك',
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

  /* كل تنبيه بيوصل للطالب كرسالة من رحومة في الشات، مش إشعار نظام */
  function deliverToChat(list) {
    var sent = LS.get('delivered', []);
    var changed = false;
    list.forEach(function (n) {
      if (!n || !n.id || sent.indexOf(n.id) > -1) return;
      sent.push(n.id);
      changed = true;
      chat.push({ role: 'assistant', text: n.title + ' — ' + n.body, pose: n.pose });
    });
    if (changed) {
      chat = chat.slice(-MAX_HISTORY);
      LS.set('chat', chat);
      LS.set('delivered', sent.slice(-80));
      if (open && tab === 'chat') paintChat();
    }
  }

  function pushNote(n) {
    notes.unshift(n);
    notes = notes.slice(0, 30);
    LS.set('notes', notes);
    paintBadge();
    deliverToChat([n]);
    if (open && tab === 'notes') paintNotes();
  }

  /* ---------- الواجهة ---------- */
  var fab, panel, chatBox, notesBox, input, sendBtn, badge, tabChat, tabNotes, notesDot, typingEl = null, stickerBar = null;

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
        '<div class="salma-ava">' + ERSSalma.pose('welcome', 40) + '</div>' +
        '<div class="salma-id"><span class="salma-name">' + NAME + '</span><span class="salma-role">' + (R.role || 'مساعدتك في E.RS') + '</span></div>' +
        '<button class="salma-x" type="button" aria-label="اقفل">' + ICONS.close + '</button>' +
      '</div>' +
      '<div class="salma-tabs" role="tablist">' +
        '<button class="salma-tab" role="tab" id="salmaTabChat" aria-selected="true" aria-controls="salmaChat">محادثة</button>' +
        '<button class="salma-tab" role="tab" id="salmaTabNotes" aria-selected="false" aria-controls="salmaNotes">التنبيهات <span class="salma-dot" hidden></span></button>' +
      '</div>' +
      '<div class="salma-body">' +
        '<div class="salma-chat" id="salmaChat" role="tabpanel" aria-labelledby="salmaTabChat"></div>' +
        '<div class="salma-notes" id="salmaNotes" role="tabpanel" aria-labelledby="salmaTabNotes" hidden></div>' +
      '</div>' +
      '<div class="salma-stickers" hidden></div>' +
      '<div class="salma-chips"></div>' +
      '<form class="salma-form"><input type="text" maxlength="400" placeholder="اكتب سؤالك…" aria-label="سؤالك" autocomplete="off"><button type="button" class="salma-st-btn" aria-label="ستيكرز">' + ICONS.sticker + '</button><button type="submit" aria-label="ابعت">' + ICONS.send + '</button></form>' +
      '<div class="salma-foot">بترد من محتوى المنصة بس — مش متأكدة؟ تقولك.</div>';

    panel.querySelector('.salma-x').addEventListener('click', function () { toggle(false); });
    chatBox = panel.querySelector('#salmaChat');
    notesBox = panel.querySelector('#salmaNotes');
    input = panel.querySelector('input');
    sendBtn = panel.querySelector('button[type="submit"]');
    tabChat = panel.querySelector('#salmaTabChat');
    tabNotes = panel.querySelector('#salmaTabNotes');
    notesDot = tabNotes.querySelector('.salma-dot');
    stickerBar = panel.querySelector('.salma-stickers');

    tabChat.addEventListener('click', function () { setTab('chat'); });
    tabNotes.addEventListener('click', function () { setTab('notes'); });
    panel.querySelector('.salma-form').addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
    panel.querySelector('.salma-st-btn').addEventListener('click', function () { toggleStickers(); });

    var chips = panel.querySelector('.salma-chips');
    (R.chips || []).forEach(function (t) {
      var b = el('button', 'salma-chip');
      b.type = 'button';
      b.textContent = t;
      b.addEventListener('click', function () { send(t); });
      chips.appendChild(b);
    });

    buildStickers();

    document.body.appendChild(fab);
    document.body.appendChild(panel);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) toggle(false); });
    paintBadge();
  }

  function buildStickers() {
    ['sticker_hi', 'sticker_ok', 'sticker_think', 'sticker_love', 'sticker_sad', 'sticker_win'].forEach(function (p) {
      var b = el('button', 'salma-sticker');
      b.type = 'button';
      b.setAttribute('aria-label', POSES[p]);
      b.innerHTML = ERSSalma.pose(p, 44);
      b.addEventListener('click', function () {
        chat.push({ role: 'user', text: '[' + POSES[p] + ']', pose: p });
        chat = chat.slice(-MAX_HISTORY);
        LS.set('chat', chat);
        addBubble('me', '', p);
        stickerBar.hidden = true;
      });
      stickerBar.appendChild(b);
    });
  }

  function toggleStickers() { stickerBar.hidden = !stickerBar.hidden; }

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
      try { input.focus(); } catch (e) {}
    }
  }

  function paintChat() {
    chatBox.innerHTML = '';
    if (!chat.length) {
      chatBox.appendChild(el('div', 'salma-intro',
        ERSSalma.pose('welcome', 56) + '<div><strong>' + (R.greeting || 'أهلاً بيك') + '</strong><p>' + (R.intro || '') + '</p></div>'));
    }
    chat.forEach(function (m) { addBubble(m.role === 'user' ? 'me' : 'bot', m.text, m.pose); });
    if (typingEl) chatBox.appendChild(typingEl);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function addBubble(who, text, pose) {
    var row = el('div', 'salma-msg ' + who);
    if (pose) {
      var st = el('div', 'salma-bub salma-bub-sticker');
      st.innerHTML = ERSSalma.pose(pose, 88);
      row.appendChild(st);
    } else {
      var b = el('div', 'salma-bub');
      b.textContent = text;
      row.appendChild(b);
    }
    chatBox.appendChild(row);
    chatBox.scrollTop = chatBox.scrollHeight;
    return row;
  }

  function paintNotes() {
    notesBox.innerHTML = '';
    if (!notes.length) {
      notesBox.innerHTML = ERSSalma.state('empty', (C.notesEmpty || {}));
      return;
    }
    notes.forEach(function (n) {
      var card = el('div', 'salma-note' + (n.read ? '' : ' unread'));
      card.innerHTML = '<div class="salma-note-ico">' + ERSSalma.pose(n.pose || 'nudge', 32) + '</div>' +
        '<div><h4>' + esc(n.title) + '</h4><p>' + esc(n.body) + '</p></div>';
      notesBox.appendChild(card);
    });
  }

  function toggle(v) {
    open = typeof v === 'boolean' ? v : !open;
    panel.hidden = !open;
    if (open) {
      seedNotes();
      deliverToChat(notes);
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
    stickerBar.hidden = true;
    if (tab !== 'chat') setTab('chat');
    chat.push({ role: 'user', text: text });
    chat = chat.slice(-MAX_HISTORY);
    LS.set('chat', chat);
    addBubble('me', text);

    typingEl = el('div', 'salma-msg bot');
    typingEl.innerHTML = '<div class="salma-bub salma-typing"><i></i><i></i><i></i></div>';
    chatBox.appendChild(typingEl);
    chatBox.scrollTop = chatBox.scrollHeight;

    var history = chat.filter(function (m) { return !m.pose; }).slice(-9).map(function (m) {
      return { role: m.role === 'user' ? 'user' : 'model', text: m.text };
    });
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
        if (!reply) reply = (data && data.error) ? String(data.error) : (R.fallback || 'معلش، مش قادرة أرد دلوقتي.');
        finish(reply);
      })
      .catch(function () {
        finish(R.offline || 'النت قطع عندي. جرّب تبعت تاني.');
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

  /* ---------- تهنئة لما الطالب يخلّص درس ---------- */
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
          id: 'done-' + courseId + '-' + lessonId, kind: 'done', pose: 'celebrate',
          title: (C.done || {}).title || 'برافو',
          body: '«' + ((l && l.title) || 'الدرس') + '»' + (c ? ' في ' + c.title : '') + '. ' + ((C.done || {}).body || ''),
          at: Date.now(), read: false
        });
      }
      return r;
    };
    wrapped.__salma = true;
    window.markDone = wrapped;
  }

  /* ---------- زر «مش فاهم» جنب أي درس ---------- */
  function lessonTitle() {
    var h = document.querySelector('#app h1') || document.querySelector('#app h2');
    return h ? h.textContent.trim() : '';
  }

  function injectLessonButton() {
    if (location.pathname.indexOf('/lesson/') !== 0) return;
    if (document.querySelector('.salma-nope')) return;
    var host = document.querySelector('#app .page-head') || document.querySelector('#app .wrap');
    if (!host) return;
    var b = el('button', 'btn salma-nope');
    b.type = 'button';
    b.innerHTML = ERSSalma.pose('think', 24) + '<span>' + (C.nope || 'مش فاهم') + '</span>';
    b.addEventListener('click', function () {
      var t = lessonTitle();
      var tpl = C.nopeAsk || 'مش فاهم درس «{title}» — اشرحيهولي من محتوى المنصة.';
      ERSSalma.open(t ? tpl.replace('{title}', t) : 'مش فاهم الدرس ده — اشرحيهولي من محتوى المنصة.');
    });
    host.appendChild(b);
  }

  /* ---------- حالة الصفحة: تحميل / فاضي / خطأ ---------- */
  function decorateStates() {
    var empties = document.querySelectorAll('#app .empty:not([data-salma])');
    for (var i = 0; i < empties.length; i++) {
      empties[i].setAttribute('data-salma', '1');
      var slot = el('div', 'salma-state-slot');
      slot.innerHTML = ERSSalma.pose('empty', 64);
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

  function boot() {
    build();
    seedNotes();
    paintBadge();
    hookDone();
    injectLessonButton();
    decorateStates();
    watch();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
