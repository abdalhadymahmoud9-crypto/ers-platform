/* ============================================================
   E.RS — طبقة الحركة (JS) — صغيرة، من غير مكتبات
   بتشتغل على أي محتوى بيترندر: بتلاقي العناصر، تدّيها دخول
   عند التمرير، وبتعيد الحركة مع كل تنقّل بين الصفحات.
   لو JS وقع أو المستخدم طالب تقليل الحركة: المحتوى بيظهر عادي.
   ============================================================ */
(function () {
  'use strict';

  var root = document.documentElement;
  var MQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduced() { return !!(MQ && MQ.matches); }

  /* العناصر اللي بتاخد حركة دخول */
  var SEL = [
    '.hero .eyebrow',
    '.hero h1',
    '.hero .lead',
    '.hero-cta',
    '.codewin',
    '.page-head .wrap > *',
    '.section-head',
    '.section > .wrap > .section-title',
    '.grid > *',
    '.section > .wrap > .card',
    '.dash-main > .card',
    '.dash-main > .page-head > *',
    '.stat',
    '.lesson-grid > *'
  ].join(',');

  /* حاجات ممنوع نلمسها */
  var SKIP = '.toast, .modal-back, #intro, .codewin .out, [data-nomotion]';

  var io = ('IntersectionObserver' in window)
    ? new IntersectionObserver(onHit, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 })
    : null;
  var waiting = [];

  function onHit(list) {
    for (var i = 0; i < list.length; i++) {
      if (!list[i].isIntersecting) continue;
      show(list[i].target);
      if (io) io.unobserve(list[i].target);
    }
  }

  /* تشغيل حركة الدخول لعنصر */
  function show(el) {
    if (!el || el.classList.contains('mv-in')) return;
    el.classList.add('mv-in');
    var d = parseInt(el.style.getPropertyValue('--mv-d'), 10) || 0;
    var done = function () {
      el.classList.remove('mv-hide', 'mv-in');
      el.style.removeProperty('--mv-d');
      el.removeEventListener('animationend', done);
    };
    el.addEventListener('animationend', done);
    setTimeout(done, 1400 + d);
  }

  /* كشف أي عنصر اتخبّى وما اتعرضش (شبكة أمان) */
  function sweep() {
    for (var i = waiting.length - 1; i >= 0; i--) {
      var el = waiting[i];
      if (!document.body.contains(el)) { waiting.splice(i, 1); continue; }
      var r = el.getBoundingClientRect();
      if (r.top < (window.innerHeight || 0) && r.bottom > 0) {
        show(el);
        if (io) io.unobserve(el);
        waiting.splice(i, 1);
      }
    }
  }

  function clearAll() {
    var all = document.querySelectorAll('.mv-hide, .mv-in, .mv-enter');
    for (var i = 0; i < all.length; i++) {
      all[i].classList.remove('mv-hide', 'mv-in', 'mv-enter');
    }
    waiting.length = 0;
  }

  /* فحص الشاشة: العناصر اللي في النص تظهر على طول، واللي تحت تظهر عند التمرير */
  function scan() {
    if (reduced()) { clearAll(); return; }
    var nodes = document.querySelectorAll(SEL);
    var groups = [];
    var counts = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.hasAttribute('data-mv')) continue;
      if (el.closest(SKIP)) continue;
      /* لو الأب نفسه بيتحرك، سيب الأب هو اللي يعمل المجموعة */
      var anc = el.parentElement ? el.parentElement.closest(SEL) : null;
      if (anc && !anc.hasAttribute('data-mv')) continue;
      var r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;

      el.setAttribute('data-mv', '1');
      var p = el.parentElement || document.body;
      var gi = groups.indexOf(p);
      if (gi < 0) { groups.push(p); counts.push(0); gi = groups.length - 1; }
      var n = counts[gi]++;
      var d = Math.min(n, 7) * 60;
      if (d) el.style.setProperty('--mv-d', d + 'ms');

      if (r.top < (window.innerHeight || 0) * 0.92) {
        show(el);
      } else if (io) {
        el.classList.add('mv-hide');
        io.observe(el);
        waiting.push(el);
      }
    }
  }

  /* دخول الصفحة عند كل تنقّل (بدون ما نعيدها مرتين ورا بعض) */
  var lastIn = 0;
  function pageIn(el) {
    if (!el || reduced()) return;
    var now = Date.now();
    if (now - lastIn < 500) return;
    lastIn = now;
    el.classList.remove('mv-enter');
    void el.offsetWidth;
    el.classList.add('mv-enter');
    var off = function () {
      el.classList.remove('mv-enter');
      el.removeEventListener('animationend', off);
    };
    el.addEventListener('animationend', off);
    setTimeout(off, 700);
  }

  var timer = null;
  function schedule() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { timer = null; scan(); }, 90);
  }

  function watch(el) {
    if (!el || !window.MutationObserver) return;
    new MutationObserver(function (muts) {
      var full = false;
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].target === el && muts[i].addedNodes && muts[i].addedNodes.length) full = true;
      }
      if (full) pageIn(el);
      schedule();
    }).observe(el, { childList: true, subtree: true });
  }

  /* شريط التقدّم + حالة الهيدر */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.pageYOffset || root.scrollTop || 0;
      if (y > 6) root.classList.add('mv-scrolled');
      else root.classList.remove('mv-scrolled');
      var h = root.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, y / h)) : 0;
      root.style.setProperty('--mv-p', p.toFixed(4));
    });
  }

  function boot() {
    if (reduced()) return;
    var app = document.getElementById('app');
    var main = document.getElementById('stMain');
    if (app) { watch(app); pageIn(app); }
    if (main) { watch(main); pageIn(main); }
    scan();
    onScroll();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('load', sweep);
  var rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(sweep, 200);
  });
  setTimeout(sweep, 1200);

  if (MQ && MQ.addEventListener) {
    MQ.addEventListener('change', function () {
      if (reduced()) clearAll();
      else { lastIn = 0; scan(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
