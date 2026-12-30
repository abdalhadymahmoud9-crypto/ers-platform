/* ============================================================
   E.RS — data layer
   Real content used by the whole site (courses, lessons, teachers…)
   ============================================================ */

/* بيانات التواصل — مكان واحد بس. أي تغيير هنا بيظهر في صفحة «تواصل» والإعدادات والشروط والخصوصية. */
const CONTACT = {
  /* الدعم الفني = صاحب المنصة (عبدالهادي). رحمة مدرّسة الكورسات، مش جهة تواصل. */
  supportLabel: 'الدعم الفني',
  /* مفيش أرقام تليفونات على المنصة. التواصل من رسائل المنصة أو البريد الرسمي. */
  whatsapp: '',
  whatsappDisplay: '',
  /* تليجرام: الحساب مش متسجّل في المشروع. سايبه فاضي عن قصد —
     ممنوع يتحط رقم أو يوزر مخترع. أول ما يوصل الهاندل بيتحط هنا بس. */
  telegram: '',
  telegramDisplay: '',
  telegramPending: 'حساب التليجرام بيتظبط',
  /* إيميل داخلي للإدارة فقط — مش وسيلة تواصل للطلبة */
  adminEmail: 'abdalhadymahmoud9@gmail.com'
};

/* أيقونات التواصل بألوان المنصة (currentColor) مش بألوان واتساب/تليجرام الأصلية */
const SOCIAL = {
  whatsapp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.6a8.4 8.4 0 0 1-12.6 7.3L3.5 20.5l1.6-4.3A8.4 8.4 0 1 1 20.5 11.6z"/><path d="M9 9.2c.2 2.4 2.4 4.6 4.9 4.9l1-1.2 1.7.8v1.4c0 .5-.4.9-.9.9-3.9-.2-6.9-3.2-7.1-7.1 0-.5.4-.9.9-.9h1.3l.8 1.7z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 4.5 2.9 11.2c-.7.3-.7 1.2.1 1.4l4.4 1.3 1.7 5.2c.2.6 1 .7 1.3.2l2.2-2.7 4.2 3.1c.5.4 1.2.1 1.4-.5L22.4 5.4c.2-.7-.6-1.3-1.4-.9z"/><path d="m7.4 13.9 9.9-6.4-6.6 7.9"/></svg>'
};

/* زرار تواصل جاهز: واتساب لو في رقم متسجّل، وتليجرام لو الحساب متسجّل */
function supportButtons(opts) {
  const o = opts || {};
  const wa = String(CONTACT.whatsapp || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  const cls = o.cls || 'btn btn-primary';
  const small = o.small ? ' btn-sm' : '';
  let out = wa ? `<a class="${cls}${small}" href="https://wa.me/${wa}" target="_blank" rel="noopener">${SOCIAL.whatsapp}<span>واتساب</span></a>` : '';
  if (CONTACT.telegram) {
    out += `<a class="btn btn-outline${small}" href="https://t.me/${String(CONTACT.telegram).replace(/^@/, '')}" target="_blank" rel="noopener">${SOCIAL.telegram}<span>تليجرام</span></a>`;
  } else {
    out += `<span class="btn btn-outline${small} is-placeholder" aria-disabled="true" title="${esc(CONTACT.telegramPending)}">${SOCIAL.telegram}<span>تليجرام</span><span class="tag-soon">قريبًا</span></span>`;
  }
  return out;
}

const ICON = {
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/><path d="m13.5 4-3 16"/></svg>',
  python: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-2.8 0-4.5 1-4.5 3v2h5v1.5H6C4 9.5 3 11 3 13.5S4 18 6 18h1.5v-2.5c0-2 1.2-3.5 3.5-3.5h4c1.8 0 3-1.2 3-3V6c0-2-1.7-3-4-3z"/><path d="M9.6 5.6h.01"/><path d="M12 21c2.8 0 4.5-1 4.5-3v-2h-5v-1.5H18c2 0 3-1.5 3-4S20 7 18 7h-1.5v2.5c0 2-1.2 3.5-3.5 3.5h-4c-1.8 0-3 1.2-3 3v3c0 2 1.7 3 4 3z"/><path d="M14.4 18.4h.01"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z"/><path d="m9.5 12 1.8 1.8 3.4-3.6"/></svg>',
  ai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 7V4"/><circle cx="9" cy="13" r="1.1" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1.1" fill="currentColor" stroke="none"/><path d="M2 12v3M22 12v3"/></svg>',
  math: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5h14l-7 7 7 7H5"/></svg>',
  web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 9h18"/><path d="M7 21h10"/><path d="M12 18v3"/></svg>',
  db: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
  bugIcon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 8h8v6a4 4 0 0 1-8 0z"/><path d="M12 8V5"/><path d="M4 10h4M16 10h4M4 16h4M16 16h4M6 5l2 3M18 5l-2 3"/></svg>',
  mobile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>',
  game: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="10" rx="4"/><path d="M7 12h3M8.5 10.5v3"/><circle cx="16" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="18" cy="13.5" r="1" fill="currentColor" stroke="none"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/></svg>',
  notebook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18"/><path d="M12.5 8h4M12.5 12h4"/></svg>',
  ticket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9V6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5V9a3 3 0 0 0 0 6v2.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5V15a3 3 0 0 0 0-6z"/><path d="M12 8v8" stroke-dasharray="2 2"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2.5h8.5A1.5 1.5 0 0 1 21 10v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 6"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="m15.5 10.5 6-3v9l-6-3z"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11.2A2 2 0 0 0 9.4 17h8.2a2 2 0 0 0 2-1.6L21 8H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M17 5.2a3 3 0 0 1 0 5.6M18.5 20c0-2.3-.7-4-2-5.2"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 13 6 9z"/><path d="M10 18.5a2 2 0 0 0 4 0"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H1a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 2.6 7a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 7 2.6h.1A1.6 1.6 0 0 0 8.2 1V1a2 2 0 1 1 4 0v.1A1.6 1.6 0 0 0 15 2.6a1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.6 1.6 0 0 0 19.4 7v.1a1.6 1.6 0 0 0 1.5 1.1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.1z"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M9 8l-4 4 4 4"/><path d="M5 12h10"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="m12 3.6 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.8-5.1 2.8 1-5.7-4.1-4 5.7-.8z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z"/><path d="M13 3v6h6"/></svg>',
  live: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 16.2a6 6 0 0 0 0-8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 19.1a10 10 0 0 0 0-14.2"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>'
};

/* ---------- flagship course with full lesson content ---------- */
const COURSE_PY = {
  id: 'python-basics',
  title: 'أساسيات البرمجة',
  icon: 'code',
  desc: 'ابني أول برنامج ليك وافهم المنطق البرمجي من الصفر: المتغيرات، الشروط، الحلقات، والدوال — بمشاريع صغيرة كل أسبوع.',
  stage: 'بكالوريا', grade: 'أولى بكالوريا', term: 'الترم الأول', lang: 'عربي',
  type: 'مسجل', price: 0, hours: 6, rating: 4.9, votes: 5, students: 1284,
  teacher: 'رحمة سامح',
  hasVideo: true,
  units: [
    {
      title: 'الوحدة الأولى: مدخل إلى البرمجة',
      lessons: [
        {
          id: 'l1', title: 'يعني إيه برمجة وإزاي الكمبيوتر بيفهمنا؟', dur: '12:30',
          summary: 'الكمبيوتر مش بيفهم عربي ولا إنجليزي — بيفهم أوامر مرتّبة خطوة بخطوة. في الحصة دي هتعرف إيه هي البرمجة، وإزاي بنحوّل فكرة في دماغك لمجموعة أوامر الجهاز ينفّذها بالترتيب.',
          code: 'print("أهلاً بيك في E.RS")',
          quiz: [
            { q: 'إيه اللي الكمبيوتر بيفهمه فعلًا؟', a: ['أوامر مرتّبة خطوة بخطوة', 'الكلام العادي', 'الصور بس'], c: 0 },
            { q: 'إيه أول حاجة بيعملها البرنامج؟', a: ['آخر سطر', 'أول سطر', 'السطر اللي فيه رقم'], c: 1 }
          ]
        },
        {
          id: 'l2', title: 'كتابة وتشغيل أول سطر كود', dur: '15:00',
          summary: 'هنكتب أول سطر برمجي ونشغّله، ونشوف إزاي أي غلطة صغيرة في علامة التنصيص بتوقف البرنامج — وده طبيعي جدًا وأول درس في القراءة الصح للأخطاء.',
          code: 'print("مرحبا")\nprint(7 + 3)',
          quiz: [
            { q: 'الدالة اللي بتطبع على الشاشة اسمها إيه؟', a: ['print', 'echo', 'show'], c: 0 },
            { q: 'لو نسيت علامة التنصيص حوالين النص، إيه اللي يحصل؟', a: ['يشتغل عادي', 'البرنامج يطلع خطأ', 'النص يتحوّل رقم'], c: 1 }
          ]
        }
      ]
    },
    {
      title: 'الوحدة الثانية: المتغيرات وأنواع البيانات',
      lessons: [
        {
          id: 'l3', title: 'المتغيرات وأنواع البيانات', dur: '14:20',
          summary: 'المتغير هو صندوق بنحفظ فيه قيمة نقدر نستخدمها أو نغيّرها بعدين. في بايثون مش بنحتاج نكتب نوع المتغير، اللغة بتحدده تلقائيًا حسب القيمة.',
          code: 'score = 95\nstudent_name = "آدم"\nprint(student_name + " جاب " + str(score))',
          quiz: [
            { q: 'المتغير في البرمجة أقرب لإيه؟', a: ['صندوق بنحفظ فيه قيمة', 'زر في الكيبورد', 'ملف على النت'], c: 0 },
            { q: 'القيمة "آدم" نوعها إيه؟', a: ['رقم صحيح', 'نص', 'منطقي'], c: 1 }
          ]
        },
        {
          id: 'l4', title: 'العمليات الحسابية', dur: '11:40',
          summary: 'الجمع والطرح والقسمة والباقي — ونسبة الأولوية بين العمليات. الباقي (%) أداة مهمة جدًا هتحتاجها في مسائل كتير زي معرفة إذا كان الرقم زوجي أو فردي.',
          code: 'a = 17\nb = 5\nprint(a + b)\nprint(a % b)',
          quiz: [
            { q: 'ناتج 17 % 5 كام؟', a: ['3', '2', '12'], c: 1 },
            { q: 'الأقواس بتغيّر ترتيب الحساب؟', a: ['أيوه', 'لأ'], c: 0 }
          ]
        },
        {
          id: 'l5', title: 'جمل الشرط if / else', dur: '15:10',
          summary: 'الشرط هو أول قرار حقيقي في البرنامج: لو الدرجة أكبر من أو تساوي ٥٠ يبقى ناجح، غير كده راسب. المسافة البادئة (indentation) في بايثون مش تزيين — هي جزء من اللغة.',
          code: 'score = 72\nif score >= 50:\n    print("ناجح")\nelse:\n    print("محتاج مراجعة")',
          quiz: [
            { q: 'إيه اللي بيحدد الكود اللي جوّه الشرط؟', a: ['المسافة البادئة', 'الأقواس', 'الفاصلة المنقوطة'], c: 0 },
            { q: 'else بتتنفّذ امتى؟', a: ['دايمًا', 'لما الشرط يبقى غلط', 'لما الشرط يبقى صح'], c: 1 }
          ]
        },
        {
          id: 'l6', title: 'اختبار الوحدة الأولى والثانية', dur: '10:00',
          summary: 'اختبار قصير على المتغيرات والعمليات والشروط — ١٠ أسئلة، والنجاح من ٦. المحاولة متاحة أكتر من مرة وبنحتفظ بأعلى درجة.',
          code: '# راجع قبل الاختبار\nprint(10 // 3)',
          quiz: [
            { q: 'ناتج 10 // 3 كام؟', a: ['3.33', '3', '1'], c: 1 },
            { q: 'القسمة الصحيحة بترجع الجزء العشري؟', a: ['أيوه', 'لأ'], c: 1 }
          ]
        }
      ]
    },
    {
      title: 'الوحدة الثالثة: الشروط والقرارات',
      lessons: [
        {
          id: 'l7', title: 'الشروط المركّبة and / or', dur: '13:00',
          summary: 'لما القرار بيتوقف على أكتر من شرط: and يعني الاتنين لازم يتحققوا، و or يعني واحد يكفي. هنبني نظام تقييم درجات بثلاث حالات.',
          code: 'score = 88\nif score >= 85 and score <= 100:\n    print("ممتاز")',
          quiz: [
            { q: 'and بتتحقق لما؟', a: ['شرط واحد صح', 'الشرطين صح', 'مفيش شرط صح'], c: 1 }
          ]
        },
        {
          id: 'l8', title: 'elif وسلّم القرارات', dur: '12:15',
          summary: 'elif بتخليك تختبر بدائل بالترتيب من غير ما تكتب شروط متداخلة. الترتيب مهم: أول شرط يتحقق هو اللي بينفّذ.',
          code: 'score = 65\nif score >= 85:\n    print("ممتاز")\nelif score >= 65:\n    print("جيد جدًا")\nelse:\n    print("محتاج مراجعة")',
          quiz: [
            { q: 'لو الدرجة ٩٠، هيتنفّذ إيه؟', a: ['أول شرط', 'آخر شرط', 'كل الشروط'], c: 0 }
          ]
        }
      ]
    },
    {
      title: 'الوحدة الرابعة: الحلقات والتكرار',
      lessons: [
        {
          id: 'l9', title: 'حلقة for والمدى range', dur: '14:05',
          summary: 'بدل ما تكرر نفس السطر عشر مرات، الحلقة بتعمله لوحدها. هنطبع جدول الضرب ونجمع الأرقام من ١ لـ ١٠.',
          code: 'total = 0\nfor i in range(1, 11):\n    total = total + i\nprint(total)',
          quiz: [
            { q: 'range(1, 11) بتعدّي على كام رقم؟', a: ['10', '11', '9'], c: 0 }
          ]
        },
        {
          id: 'l10', title: 'حلقة while والحلقة اللانهائية', dur: '13:30',
          summary: 'while بتفضل تلف طول ما الشرط صح. أشهر خطأ للمبتدئين إنه ينسى يغيّر المتغير اللي بيوقف الحلقة، فالبرنامج ما بيخلصش.',
          code: 'counter = 3\nwhile counter > 0:\n    print(counter)\n    counter = counter - 1',
          quiz: [
            { q: 'إيه اللي بيوقف حلقة while؟', a: ['الشرط يبقى غلط', 'الكمبيوتر يزهق', 'بعد ١٠ لفات'], c: 0 }
          ]
        }
      ]
    },
    {
      title: 'الوحدة الخامسة: الدوال',
      lessons: [
        {
          id: 'l11', title: 'تعريف الدوال والبارامترات', dur: '16:00',
          summary: 'الدالة قطعة كود ليها اسم بتنفّذ مهمة محددة وترجع نتيجة. بتخلي البرنامج أقصر وأسهل في القراءة والتصحيح.',
          code: 'def average(a, b):\n    return (a + b) / 2\n\nprint(average(80, 90))',
          quiz: [
            { q: 'الكلمة اللي بتعرّف دالة في بايثون؟', a: ['def', 'func', 'make'], c: 0 }
          ]
        }
      ]
    },
    {
      title: 'الوحدة السادسة: مشروع صغير',
      lessons: [
        {
          id: 'l12', title: 'مشروع: حاسبة درجات', dur: '18:40',
          summary: 'نجمع كل اللي اتعلمناه في برنامج واحد: بياخد درجات الطالب، يحسب المتوسط، ويطبع التقدير. ده أول مشروع تحطه في بورتفوليو.',
          code: 'grades = [80, 90, 75]\ntotal = sum(grades)\navg = total / len(grades)\nprint("المتوسط:", avg)',
          quiz: [
            { q: 'إيه فايدة len؟', a: ['تجمع القيم', 'تعدّ العناصر', 'ترتّب القائمة'], c: 1 }
          ]
        }
      ]
    }
  ]
};

/* ---------- the rest of the catalogue ---------- */
const COURSE_SPECS = [
  ['python-mid', 'بايثون للمبتدئين', 'python', 'من المتغيرات لحد المشاريع الصغيرة: قوائم، قاموس، ملفات، ومكتبات جاهزة.', 'إعدادي', 'تانية بكالوريا', 'الترم الأول', 'عربي', 'مسجل', 0, 8, 4.8, 4, 'رحمة سامح'],
  ['cyber-intro', 'مدخل الأمن السيبراني', 'shield', 'إزاي تحمي حساباتك وتفهم أساسيات أمان الشبكات من غير تعقيد.', 'إعدادي', 'تانية بكالوريا', 'الترم الثاني', 'عربي', 'مسجل', 0, 6, 4.7, 6, 'رحمة سامح'],
  ['ai-projects', 'مشاريع الذكاء الاصطناعي', 'ai', 'تطبيقات عملية للذكاء الاصطناعي بلغة بايثون من غير رياضيات معقّدة.', 'ثانوي', 'ثانية ثانوي', 'الترم الثاني', 'عربي', 'مباشر', 250, 9, 4.9, 8, 'رحمة سامح'],
  ['functions', 'الدوال وحل المشكلات', 'math', 'اكتب كود منظّم وحل مسائل برمجية خطوة بخطوة بمنهجية واضحة.', 'ثانوي', 'ثانية ثانوي', 'الترم الأول', 'عربي', 'مسجل', 0, 7, 4.6, 3, 'رحمة سامح'],
  ['web-design', 'تصميم مواقع الويب', 'web', 'ابني صفحات ويب كاملة ومتجاوبة من الصفر بأسلوب عملي.', 'ثانوي', 'أولى ثانوي', 'الترم الأول', 'عربي', 'مسجل', 0, 7, 4.8, 5, 'رحمة سامح'],
  ['html-css', 'HTML و CSS من الصفر', 'web', 'أول خطوة في تطوير الويب: الهيكل والشكل والتجاوب مع الموبايل.', 'إعدادي', 'أولى إعدادي', 'الترم الثاني', 'عربي', 'مسجل', 0, 5, 4.7, 4, 'رحمة سامح'],
  ['js-interactive', 'جافاسكريبت التفاعلي', 'code', 'خلي صفحتك تتفاعل مع المستخدم: أزرار، نماذج، وأحداث.', 'إعدادي', 'تانية بكالوريا', 'الترم الثاني', 'عربي', 'مسجل', 0, 6, 4.5, 2, 'رحمة سامح'],
  ['databases', 'قواعد البيانات للمبتدئين', 'db', 'تخزين البيانات واسترجاعها: جداول، علاقات، وأساسيات SQL.', 'إعدادي', 'تانية بكالوريا', 'الترم الأول', 'عربي', 'مسجل', 0, 6, 4.6, 3, 'رحمة سامح'],
  ['algorithms', 'الخوارزميات والترتيب', 'grid', 'خوارزميات الترتيب والبحث بشرح مرئي خطوة بخطوة.', 'إعدادي', 'تانية بكالوريا', 'الترم الثاني', 'عربي', 'مسجل', 0, 7, 4.7, 3, 'رحمة سامح'],
  ['data-path', 'مسار تحليل البيانات', 'chart', 'من جدول بيانات لمعلومة مفيدة: تنظيف، تحليل، ورسم بياني.', 'ثانوي', 'ثانية ثانوي', 'الترم الثاني', 'عربي', 'مباشر', 320, 10, 4.8, 7, 'رحمة سامح'],
  ['flutter', 'تطبيقات الموبايل بـ Flutter', 'mobile', 'تطبيق أندرويد وiOS من كود واحد، من الفكرة للنشر.', 'ثانوي', 'ثالثة ثانوي', 'الترم الأول', 'عربي', 'مسجل', 0, 11, 4.9, 9, 'رحمة سامح'],
  ['computational', 'التفكير الحاسوبي', 'grid', 'تحليل المشكلة وتقسيمها لخطوات قبل ما تكتب أي كود.', 'ابتدائي', 'رابعة ابتدائي', 'الترم الأول', 'عربي', 'مسجل', 0, 4, 4.6, 3, 'رحمة سامح'],
  ['scratch', 'سكراتش للأطفال', 'game', 'برمجة بالبلوكات: قصص وألعاب من غير كتابة كود.', 'ابتدائي', 'رابعة ابتدائي', 'الترم الثاني', 'عربي', 'مسجل', 0, 4, 4.9, 12, 'رحمة سامح'],
  ['ai-intro', 'مقدمة في الذكاء الاصطناعي', 'ai', 'إزاي بتتعلم الآلة، وإيه اللي وراء أدوات الذكاء الاصطناعي اللي بتستخدمها.', 'ثانوي', 'ثالثة ثانوي', 'الترم الثاني', 'عربي', 'مسجل', 0, 6, 4.7, 4, 'رحمة سامح'],
  ['digital-safety', 'الأمن الرقمي الشخصي', 'shield', 'كلمات سر قوية، تحقق بخطوتين، وحماية نفسك من الاحتيال.', 'ثانوي', 'أولى ثانوي', 'الترم الثاني', 'عربي', 'مسجل', 0, 4, 4.5, 2, 'رحمة سامح'],
  ['git', 'Git وإدارة المشاريع', 'folder', 'إدارة نسخ الكود والعمل مع فريق من غير ما تضيّع شغلك.', 'ثانوي', 'ثانية ثانوي', 'الترم الأول', 'عربي', 'مسجل', 0, 5, 4.8, 3, 'رحمة سامح'],
  ['uiux', 'واجهات المستخدم UI/UX', 'grid', 'تصميم واجهات مفهومة وجميلة: تخطيط، ألوان، وتجربة استخدام.', 'ثانوي', 'ثالثة ثانوي', 'الترم الأول', 'عربي', 'مباشر', 200, 6, 4.6, 3, 'رحمة سامح'],
  ['python-data', 'بايثون للبيانات', 'chart', 'قوائم وقواميس ومكتبة pandas لتحليل بيانات حقيقية.', 'إعدادي', 'تانية بكالوريا', 'الترم الثاني', 'عربي', 'مسجل', 0, 7, 4.7, 3, 'رحمة سامح'],
  ['api', 'بناء واجهات API', 'db', 'خلي برنامجك يتكلم مع تطبيقات تانية عبر واجهات برمجية.', 'ثانوي', 'ثالثة ثانوي', 'الترم الثاني', 'عربي', 'مسجل', 0, 8, 4.5, 2, 'رحمة سامح'],
  ['networks', 'أساسيات الشبكات', 'grid', 'إزاي البيانات بتوصل من جهاز لجهاز، وإيه معنى IP و DNS.', 'ثانوي', 'أولى ثانوي', 'الترم الأول', 'عربي', 'مسجل', 0, 5, 4.4, 2, 'رحمة سامح'],
  ['shop-project', 'مشروع تخرج: متجر إلكتروني', 'cart', 'مشروع كامل من الصفر: منتجات، سلة، ودفع تجريبي.', 'ثانوي', 'ثالثة ثانوي', 'الترم الثاني', 'عربي', 'مباشر', 400, 12, 4.9, 11, 'رحمة سامح'],
  ['competitive', 'البرمجة التنافسية', 'math', 'مسائل الأولمبياد وحلولها بأسرع وأوضح طريقة.', 'ثانوي', 'ثانية ثانوي', 'الترم الثاني', 'عربي', 'مسجل', 0, 8, 4.6, 3, 'رحمة سامح'],
  ['cyber-kids', 'أمان الإنترنت للأطفال', 'shield', 'معلوماتك الشخصية، الغرباء على الإنترنت، وإيه اللي تشاركه.', 'ابتدائي', 'خامسة ابتدائي', 'الترم الأول', 'عربي', 'مسجل', 0, 3, 4.7, 4, 'رحمة سامح'],
  ['english-code', 'English for Coders', 'code', 'مصطلحات البرمجة بالإنجليزي اللي هتقابلها في كل توثيق ومقال.', 'إعدادي', 'تانية بكالوريا', 'الترم الثاني', 'إنجليزي', 'مسجل', 0, 4, 4.5, 2, 'رحمة سامح']
];

/* generic unit generator: 4 units x 2 lessons = 8 lessons per course */
function buildUnits(spec, perCourse) {
  const [id, title] = spec;
  const n = perCourse || 8;
  const themes = [
    ['الوحدة الأولى: الأساسيات', ['مقدمة وخطة الكورس', 'أول تطبيق عملي']],
    ['الوحدة الثانية: المفاهيم', ['المفاهيم الأساسية بالتطبيق', 'تمارين موجّهة']],
    ['الوحدة الثالثة: التطبيق', ['بناء جزء حقيقي من المشروع', 'مراجعة الأخطاء الشائعة']],
    ['الوحدة الرابعة: المشروع', ['المشروع خطوة بخطوة', 'التسليم والمراجعة النهائية']]
  ];
  const units = [];
  let k = 1;
  themes.forEach((t) => {
    const lessons = t[1].map((lt) => {
      const id2 = `${id}-l${k++}`;
      return {
        id: id2, title: lt,
        dur: ['12:40', '15:20', '10:55', '14:10', '17:30', '11:25', '13:15', '16:05'][(k - 2) % 8],
        summary: `حصة من كورس «${title}»: ${lt}.`,
        code: 'print("ابدأ من هنا")',
        quiz: [{ q: `إيه أهم حاجة في «${lt}»؟`, a: ['التطبيق العملي', 'الحفظ', 'القراءة بس'], c: 0 }]
      };
    });
    units.push({ title: t[0], lessons });
    if (k > n) return;
  });
  /* trim to the requested number of lessons */
  const flat = [];
  units.forEach((u) => u.lessons.forEach((l) => flat.push(l)));
  const keep = flat.slice(0, n).map((l) => l.id);
  return units
    .map((u) => ({ title: u.title, lessons: u.lessons.filter((l) => keep.includes(l.id)) }))
    .filter((u) => u.lessons.length);
}

/* ---------- the six courses (this is the whole catalogue) ---------- */
const SIX_SPECS = [
  ['web-dev', 'تطوير الويب', 'web', 'ابنِ صفحات ومواقع حقيقية بـ HTML و CSS و JavaScript: من أول هيكل صفحة لحد موقع كامل يشتغل على الموبايل.', 'بكالوريا', 'أولى بكالوريا', 'الترم الأول', 'عربي', 'مسجل', 0, 8, 4.8, 9, 'رحمة سامح'],
  ['python-advanced', 'بايثون متقدم', 'python', 'بعد الأساسيات: القوائم والقواميس، الملفات، الأخطاء، والبرمجة الكائنية — بمشاريع حقيقية.', 'بكالوريا', 'أولى بكالوريا', 'الترم الثاني', 'عربي', 'مسجل', 0, 10, 4.8, 7, 'رحمة سامح'],
  ['databases', 'قواعد البيانات', 'grid', 'إزاي البيانات بتتخزن وتترتّب وتُستخرج: تصميم الجداول، SQL، والعلاقات بين البيانات.', 'بكالوريا', 'تانية بكالوريا', 'الترم الأول', 'عربي', 'مسجل', 0, 8, 4.7, 6, 'رحمة سامح'],
  ['algorithms', 'الخوارزميات وحل المسائل', 'math', 'تفكير حل المشكلة خطوة بخطوة: البحث، الترتيب، وتحليل الوقت — بمسائل من الامتحانات.', 'بكالوريا', 'تانية بكالوريا', 'الترم الثاني', 'عربي', 'مسجل', 0, 9, 4.9, 8, 'رحمة سامح'],
  ['ai-intro', 'الذكاء الاصطناعي', 'ai', 'إزاي الآلة بتتعلم من البيانات: مقدمة عملية بأمثلة بايثون، من غير رياضيات معقّدة.', 'بكالوريا', 'تانية بكالوريا', 'الترم الثاني', 'عربي', 'مسجل', 0, 8, 4.7, 5, 'رحمة سامح']
];

/* ---------- courses: real curriculum only ----------
   الكورسات بتبدأ من كورس الترم الثاني (خطة المدرسة). الترم الثاني لسه بدون دروس،
   وأول ما المحتوى يوصل بيتضاف هنا أو من لوحة التحكم. */
const COURSES = [
  {
    id: 'term-2-g1',
    title: 'كورس الترم الثاني — أولى بكالوريا',
    icon: 'code',
    desc: 'منهج الترم الثاني لأولى بكالوريا من خطة E.RS — الدروس والتمارين بتتنزّل هنا أول بأول.',
    stage: 'بكالوريا', grade: 'أولى بكالوريا', term: 'الترم الثاني', lang: 'عربي',
    type: 'مسجل', price: 0, hours: 0, rating: 0, votes: 0, students: 0,
    teacher: 'رحمة سامح',
    units: []
  },
  {
    id: 'term-2-g2',
    title: 'كورس الترم الثاني — تانية بكالوريا',
    icon: 'math',
    desc: 'منهج الترم الثاني لتانية بكالوريا من خطة E.RS — الدروس والتمارين بتتنزّل هنا أول بأول.',
    stage: 'بكالوريا', grade: 'تانية بكالوريا', term: 'الترم الثاني', lang: 'عربي',
    type: 'مسجل', price: 0, hours: 0, rating: 0, votes: 0, students: 0,
    teacher: 'رحمة سامح',
    units: []
  }
];

/* روابط قديمة لازم تفضل شغالة: كورس واحد كان اسمه term-2 وبيغطي الصفين،
   فبقى بيودّي على صفحة الكورسات اللي فيها الاتنين مفصولين. */
const COURSE_ALIASES = { 'term-2': '/courses' };

/* ---------- media ---------- */
const MEDIA = {
  lessonFile: '/assets/media/lesson.mp4',
  lessonPoster: '/assets/media/lesson-cover.jpg',
  liveFile: '/assets/media/lesson.mp4',
  channel: 'https://www.youtube.com/@awwab2009'
};

/* ---------- teachers, books, store, notes, invoices ---------- */
const TEACHERS = [
  { name: 'رحمة سامح', role: 'مدرسة البرمجة', bio: 'مدرسة برمجة للمرحلة الثانوية (بكالوريا) بخبرة ٦ سنين في تبسيط المفاهيم للطلبة.', initial: 'ر' }
];

const BOOKS = [];

const STORE = [];

const NOTES = [];

const INVOICES = [];

const EXAMS = [];

const LIVE = [];

const BOOKINGS = [];

const DOWNLOADS = [];

const COMMUNITY = [];

const GRADES = [
  { name: 'أولى بكالوريا' },
  { name: 'تانية بكالوريا' }
];

const DEMO = {
  student: { name: 'آدم', email: 'adam@ers.academy' },
  stats: { courses: 3, doneLessons: 11, avg: 87 },
  liveCode: 'name = "يوسف"\ngrade = "أولى بكالوريا"\n\ndef welcome(student):\n    return "أهلاً " + student + " في E.RS"\n\nprint(welcome(name))'
};
