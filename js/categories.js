/**
 * categories.js
 * 3 Official Game Modes + 8 Collapsible Category Sections (49 rich categories).
 * Strictly preserves ALL 15 official transparent PNG icons inside `assets/icons/`:
 *  - Modes: mode_top10.png, mode_qa.png, mode_charades.png
 *  - Categories: ucl.png, onepiece.png, saudi.png, nba.png, anime.png, naruto.png,
 *                bleach.png, epl.png, games.png, worldcup.png, charades.png, dragonball.png
 */
window.GAME_MODES = {
  top10: {
    id: 'top10',
    name: 'توب 10',
    image: 'assets/icons/mode_top10.png',
    badge: 'الوضع الأساسي',
    description: 'مباراة من 6 جولات — في كل جولة قائمة من 10 إجابات مخفية مرتبة من 1 إلى 10 مع المؤقت والإحصائيات!',
    subtitle: 'تحدي العشرة الأوائل — نسخة الاستراحة',
    hintText: 'اختر 6 فئات لخوض مباراة من 6 جولات توب 10 مستقلة',
    folder: 'top10',
    gamesPerCategory: 20
  },
  seen_jeem: {
    id: 'seen_jeem',
    name: 'سؤال وجواب',
    image: 'assets/icons/mode_qa.png',
    badge: 'لوحة 200 / 400 / 600',
    description: 'لوحة الـ 6 فئات × 6 أسئلة (36 سؤالاً بقيم 200 / 400 / 600) مع وسائل المساعدة الكاملة لكل فريق!',
    subtitle: 'سؤال وجواب — لوحة 36 سؤالاً ووسائل المساعدة',
    hintText: 'اختر 6 فئات لبناء لوحة 36 سؤالاً (200 / 400 / 600)',
    folder: 'seen_jeem',
    gamesPerCategory: 20
  },
  charades: {
    id: 'charades',
    name: 'ولا كلمة',
    image: 'assets/icons/mode_charades.png',
    badge: 'الباركود السري QR',
    description: 'جولات تمثيل صامت من 6 فئات بنظام الباركود QR — يظهر التحدي للممثل وحده في صفحة reveal.html!',
    subtitle: 'ولا كلمة — التمثيل الصامت بنظام الباركود السري QR',
    hintText: 'اختر 6 فئات لجولات التمثيل الصامت بنظام الباركود QR',
    folder: 'charades',
    gamesPerCategory: 20
  }
};

window.LIFELINE_CATALOG = [
  {
    id: 'double',
    name: 'دبل النقاط ×2',
    icon: '⚡',
    desc: 'يضاعف نقاط السؤال أو الخانة الحالية إلى الضعف عند الإجابة الصحيحة.'
  },
  {
    id: 'pit',
    name: 'حفرة الخصم',
    icon: '🕳️',
    desc: 'عند إجابتك الصحيحة يُخصم 50% من قيمة السؤال/الجولة من نقاط الفريق المنافس!'
  },
  {
    id: 'call',
    name: 'تلميح / اتصال بصديق',
    icon: '📞',
    desc: 'يمنح فريقك +30 ثانية إضافية على المؤقت أو يفتح التلميح فوراً.'
  },
  {
    id: 'two_answers',
    name: 'جاوب جوابين',
    icon: '✌️',
    desc: 'يسمح لفريقك بمحاولتين للإجابة في نفس الدور بدون خسارة الدور عند الخطأ الأول!'
  }
];

window.CATEGORY_SECTIONS = [
  {
    id: 'saudi',
    title: 'السعودية',
    emoji: '🇸🇦',
    defaultOpen: true,
    categories: [
      { id: 'saudi-general', name: 'السعودية', emoji: '🇸🇦', color: '#D3F2E7', totalGames: 20, keywords: ['السعودية', 'المملكة', 'الوطن', 'مدن'] },
      { id: 'haramain', name: 'الحرمين الشريفين', emoji: '🕋', color: '#FCE6A6', totalGames: 20, keywords: ['الحرمين', 'مكة', 'المدينة', 'الكعبة', 'المسجد النبوي'] },
      { id: 'saudi-regions', name: 'مناطق السعودية', emoji: '🗺️', color: '#E3F0FF', totalGames: 20, keywords: ['الوسطى', 'الغربية', 'الشرقية', 'الجنوب', 'الشمال', 'مناطق'] },
      { id: 'saudi-restaurants', name: 'مطاعم السعودية', emoji: '🍽️', color: '#FFE5DF', totalGames: 20, keywords: ['مطاعم', 'البيك', 'أكل', 'السعودية', 'كبسة'] },
      { id: 'riyadh-season', name: 'موسم الرياض', emoji: '🎡', color: '#EFE1FF', totalGames: 20, keywords: ['موسم الرياض', 'بوليفارد', 'الرياض', 'ترفيه'] },
      { id: 'saudi-brands', name: 'شعارات ومشاريع سعودية', emoji: '🏗️', color: '#DFF5ED', totalGames: 20, keywords: ['شعارات سعودية', 'رؤية 2030', 'أرامكو', 'نيوم', 'شركات'] },
      { id: 'saudi-dialect', name: 'لهجات وأمثال سعودية', emoji: '🗣️', color: '#FFF0C8', totalGames: 20, keywords: ['لهجات', 'أمثال', 'شعبي', 'سعودي'] },
      { id: 'saudi-heritage', name: 'التراث السعودي', emoji: '☕', color: '#F5E4D0', totalGames: 20, keywords: ['التراث', 'القهوة السعودية', 'الدرعية', 'الجنادرية'] }
    ]
  },
  {
    id: 'islamic',
    title: 'إسلاميات',
    emoji: '🕌',
    defaultOpen: true,
    categories: [
      { id: 'quran', name: 'القرآن الكريم', emoji: '📖', color: '#D8F3E5', totalGames: 20, keywords: ['القرآن', 'سور', 'آيات', 'إسلاميات'] },
      { id: 'seerah', name: 'السيرة النبوية', emoji: '🌙', color: '#FCE9B6', totalGames: 20, keywords: ['السيرة', 'الرسول', 'غزوات', 'إسلاميات'] },
      { id: 'sahaba', name: 'الصحابة رضي الله عنهم', emoji: '⚔️', color: '#E6ECFA', totalGames: 20, keywords: ['الصحابة', 'العشرة المبشرون', 'إسلاميات'] },
      { id: 'prophets', name: 'قصص الأنبياء', emoji: '📜', color: '#F8E3D4', totalGames: 20, keywords: ['الأنبياء', 'قصص', 'معجزات', 'إسلاميات'] },
      { id: 'islamic-history', name: 'تاريخ إسلامي', emoji: '🕌', color: '#DFF2EC', totalGames: 20, keywords: ['تاريخ إسلامي', 'الأندلس', 'الخلفاء', 'فتوحات'] }
    ]
  },
  {
    id: 'football',
    title: 'كرة القدم',
    emoji: '⚽',
    defaultOpen: true,
    categories: [
      { id: 'ucl', name: 'دوري أبطال أوروبا', icon: 'assets/icons/ucl.png', totalGames: 20, keywords: ['دوري أبطال أوروبا', 'الشامبيونز', 'ريال مدريد', 'برشلونة', 'ucl'] },
      { id: 'saudi-league', name: 'الدوري السعودي', icon: 'assets/icons/saudi.png', totalGames: 20, keywords: ['الدوري السعودي', 'روشن', 'كرة قدم'] },
      { id: 'premier-league', name: 'الدوري الإنجليزي', icon: 'assets/icons/epl.png', totalGames: 20, keywords: ['الدوري الإنجليزي', 'البريميرليغ', 'ليفربول', 'سيتي', 'أرسنال'] },
      { id: 'world-cup', name: 'كأس العالم', icon: 'assets/icons/worldcup.png', totalGames: 20, keywords: ['كأس العالم', 'المونديال', 'فيفا', 'الأرجنتين', 'البرازيل'] },
      { id: 'al-hilal', name: 'نادي الهلال', emoji: '🔵', color: '#DCEBFF', totalGames: 20, keywords: ['الهلال', 'الزعيم', 'سالم الدوسري', 'السعودية'] },
      { id: 'al-nassr', name: 'نادي النصر', emoji: '🟡', color: '#FFF2B8', totalGames: 20, keywords: ['النصر', 'العالمي', 'ماجد عبدالله', 'رونالدو'] },
      { id: 'al-ittihad', name: 'نادي الاتحاد', emoji: '🐯', color: '#FFE8B0', totalGames: 20, keywords: ['الاتحاد', 'العميد', 'النمور', 'محمد نور'] },
      { id: 'al-ahli', name: 'نادي الأهلي', emoji: '🟢', color: '#D4F5DF', totalGames: 20, keywords: ['الأهلي', 'الراقي', 'الملكي', 'السومة'] }
    ]
  },
  {
    id: 'other-sports',
    title: 'رياضات أخرى',
    emoji: '🏀',
    defaultOpen: true,
    categories: [
      { id: 'nba', name: 'NBA كرة السلة', icon: 'assets/icons/nba.png', totalGames: 20, keywords: ['nba', 'كرة السلة', 'ليبرون', 'جوردان', 'سلة'] },
      { id: 'wrestling', name: 'مصارعة WWE', emoji: '🤼', color: '#FFE0DB', totalGames: 20, keywords: ['مصارعة', 'wwe', 'أندرتيكر', 'جون سينا', 'رومان رينز'] },
      { id: 'ufc', name: 'قتال UFC', emoji: '🥊', color: '#FCDCD8', totalGames: 20, keywords: ['ufc', 'mma', 'خبيب', 'إسلام مخاتشيف', 'فنون قتالية'] },
      { id: 'formula1', name: 'فورمولا 1', emoji: '🏎️', color: '#FFE3E3', totalGames: 20, keywords: ['formula 1', 'f1', 'فورمولا', 'سباقات', 'فيرستابن', 'هاميلتون'] },
      { id: 'tennis', name: 'التنس الأرضي', emoji: '🎾', color: '#E8F7C8', totalGames: 20, keywords: ['تنس', 'فيدرر', 'نادال', 'ديوكوفيتش', 'غراند سلام'] },
      { id: 'padel', name: 'البادل', emoji: '🏓', color: '#D8F3F0', totalGames: 20, keywords: ['بادل', 'padel', 'مضرب', 'رياضة'] }
    ]
  },
  {
    id: 'anime',
    title: 'أنمي',
    emoji: '🎌',
    defaultOpen: true,
    categories: [
      { id: 'anime-all', name: 'أنمي (شامل)', icon: 'assets/icons/anime.png', totalGames: 20, keywords: ['أنمي', 'انمي', 'شامل', 'شونين', 'anime'] },
      { id: 'one-piece', name: 'ون بيس', icon: 'assets/icons/onepiece.png', totalGames: 20, keywords: ['ون بيس', 'لوفي', 'زورو', 'one piece'] },
      { id: 'naruto', name: 'ناروتو', icon: 'assets/icons/naruto.png', totalGames: 20, keywords: ['ناروتو', 'ساسكي', 'كونوها', 'شيبودن'] },
      { id: 'bleach', name: 'بليتش', icon: 'assets/icons/bleach.png', totalGames: 20, keywords: ['بليتش', 'ايتشيغو', 'بانكاي', 'bleach'] },
      { id: 'dragon-ball', name: 'دراغون بول', icon: 'assets/icons/dragonball.png', totalGames: 20, keywords: ['دراغون بول', 'غوكو', 'فيجيتا', 'dragon ball'] },
      { id: 'silent-anime', name: 'بلا كلام (أنمي)', icon: 'assets/icons/charades.png', totalGames: 20, keywords: ['بلا كلام', 'ولا كلمة', 'أنمي', 'تمثيل'] },
      { id: 'aot', name: 'هجوم العمالقة', emoji: '🧣', color: '#F3DFD6', totalGames: 20, keywords: ['هجوم العمالقة', 'إيرين', 'ليفاي', 'aot', 'عمالقة'] },
      { id: 'conan', name: 'المحقق كونان', emoji: '🔎', color: '#DCEBFF', totalGames: 20, keywords: ['كونان', 'سينشي', 'المنظمة السوداء', 'المحقق'] }
    ]
  },
  {
    id: 'movies-tv',
    title: 'أفلام ومسلسلات',
    emoji: '🎬',
    defaultOpen: true,
    categories: [
      { id: 'marvel', name: 'عالم مارفل', emoji: '🦸', color: '#FFE0E0', totalGames: 20, keywords: ['مارفل', 'أفنجرز', 'آيرون مان', 'سبايدرمان', 'marvel'] },
      { id: 'dc', name: 'عالم دي سي (DC)', emoji: '🦇', color: '#E3E8F2', totalGames: 20, keywords: ['دي سي', 'باتمان', 'سوبرمان', 'جوكر', 'dc'] },
      { id: 'foreign-series', name: 'مسلسلات أجنبية', emoji: '📺', color: '#FBEBC4', totalGames: 20, keywords: ['مسلسلات أجنبية', 'بريكنغ باد', 'صراع العروش', 'أفلام'] },
      { id: 'gulf-series', name: 'مسلسلات خليجية', emoji: '🎭', color: '#F6E2CE', totalGames: 20, keywords: ['مسلسلات خليجية', 'طاش ما طاش', 'شباب البومب', 'درب الزلق'] }
    ]
  },
  {
    id: 'geography',
    title: 'دول وجغرافيا',
    emoji: '🌍',
    defaultOpen: true,
    categories: [
      { id: 'capitals', name: 'دول وعواصم', emoji: '🏛️', color: '#DFF2EB', totalGames: 20, keywords: ['دول', 'عواصم', 'جغرافيا', 'عالم'] },
      { id: 'flags', name: 'أعلام الدول', emoji: '🚩', color: '#FFE8DC', totalGames: 20, keywords: ['أعلام', 'رايات', 'دول', 'جغرافيا'] },
      { id: 'travel', name: 'سياحة وسفر', emoji: '🧳', color: '#E2F3FF', totalGames: 20, keywords: ['سياحة', 'سفر', 'معالم', 'مدن سياحية'] },
      { id: 'aviation', name: 'طيران ومطارات', emoji: '✈️', color: '#E6EEFA', totalGames: 20, keywords: ['طيران', 'مطارات', 'بوينغ', 'إيرباص', 'خطوط'] },
      { id: 'world-history', name: 'تاريخ عالمي', emoji: '⏳', color: '#F5E8D3', totalGames: 20, keywords: ['تاريخ', 'حضارات', 'معارك', 'علماء'] }
    ]
  },
  {
    id: 'games-general',
    title: 'ألعاب وعام',
    emoji: '🎮',
    defaultOpen: true,
    categories: [
      { id: 'video-games', name: 'ألعاب فيديو (GTA/سولز)', icon: 'assets/icons/games.png', totalGames: 20, keywords: ['ألعاب فيديو', 'العاب', 'gta', 'سولز', 'إلدن رينغ'] },
      { id: 'gta-series', name: 'سلسلة GTA', emoji: '🚗', color: '#FFE7C2', totalGames: 20, keywords: ['gta', 'قراند', 'روكستار', 'سان أندرياس'] },
      { id: 'cars', name: 'عالم السيارات', emoji: '🚘', color: '#E4ECEF', totalGames: 20, keywords: ['سيارات', 'تويوتا', 'مرسيدس', 'فيراري', 'بورش'] },
      { id: 'tech', name: 'تكنولوجيا وتقنية', emoji: '💻', color: '#DFECFF', totalGames: 20, keywords: ['تكنولوجيا', 'تقنية', 'آبل', 'ذكاء اصطناعي', 'برمجة'] },
      { id: 'general-knowledge', name: 'معلومات عامة', emoji: '🧠', color: '#FCE7F3', totalGames: 20, keywords: ['معلومات عامة', 'ثقافة', 'علوم', 'متنوع'] }
    ]
  }
];

// Flat list of all built-in categories with `sectionId` & `sectionTitle` attached
window.BUILTIN_CATEGORIES = window.CATEGORY_SECTIONS.flatMap((sec) =>
  sec.categories.map((cat) => ({
    ...cat,
    sectionId: sec.id,
    sectionTitle: sec.title,
    sectionEmoji: sec.emoji
  }))
);
