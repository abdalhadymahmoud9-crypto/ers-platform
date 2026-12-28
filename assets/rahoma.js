/* ============================================================
   رحومة — هوية ونصوص ووضعيات في مكان واحد.
   الواجهة (وبعدين بوت تليجرام) بتقرا من هنا، ومفيش نص متكرر في مكان تاني.
   ============================================================ */
window.RAHOMA = {
  name: 'رحومة',
  role: 'مساعدتك في E.RS',
  voice: 'مصري هادي ونعسان شوية، جمل قصيرة، دافي، مش متحمس ومش بيستخدم علامات تعجب',
  greeting: 'أهلاً بيك في E.RS',
  intro: 'أنا رحومة. اسألني عن الكورسات أو الدروس أو أي حاجة في المنصة.',
  fallback: 'معلش، مش قادرة أرد دلوقتي. جرّب تاني بعد شوية.',
  offline: 'النت قطع عندي. جرّب تبعت تاني.',
  chips: ['إيه الكورسات اللي في المنصة؟', 'الدرس الجاي إيه؟', 'أتواصل مع المهندسة رحمة إزاي؟'],

  poses: {
    hello: '01-hello', sleepy: '02-sleepy', thinking: '03-thinking', celebrate: '04-celebrate',
    walk: '05-walk', thumbs: '06-thumbs-up', writing: '07-writing', listening: '08-listening',
    sad: '09-sad', confused: '10-confused', running: '11-running', camera: '12-camera',
    welcome: '13-welcome', peace: '14-peace', surprised: '15-surprised', goodbye: '16-goodbye'
  },
  map: {
    welcome: '13-welcome',
    notClear: '03-thinking',
    confused: '10-confused',
    remind: '07-writing',
    listening: '08-listening',
    celebrate: '04-celebrate',
    thumbs: '06-thumbs-up',
    peace: '14-peace',
    away: '09-sad',
    walk: '05-walk',
    loading: '11-running',
    empty: '02-sleepy',
    error: '15-surprised',
    support: '12-camera',
    bye: '16-goodbye',
    fallback: '01-hello'
  },
  dir: '/assets/rahouma/',

  copy: {
    welcome: { title: 'أهلاً بيك في E.RS', body: 'أنا رحومة. ابدأ من صفحة الكورسات، أو اسألني أي حاجة عن المنصة.' },
    next: { title: 'فاضل لك درس', body: '' },
    done: { title: 'برافو', body: 'خلصت درس. كمّل على اللي بعده على راحتك.' },
    exam: { title: 'فيه اختبار مستنيك', body: '' },
    streak: { title: 'ثبات', body: 'بقالك كام يوم بتيجي المنصة. كمّل كده.' },
    away: { title: 'وحشتنا', body: 'بقالك كام يوم مبعد. درس واحد صغير النهاردة يكفي.' },
    nope: 'مش فاهم',
    nopeAsk: 'مش فاهم درس «{title}» — اشرحيهولي من محتوى المنصة.',
    notesEmpty: { title: 'مفيش تنبيهات جديدة', text: 'أول ما يحصل حاجة تخصك هتلاقيني هنا.' }
  }
};
