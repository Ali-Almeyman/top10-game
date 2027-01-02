/**
 * categories.js
 * Exact 3 Game Modes + 8 Collapsible Sections + 49 Categories,
 * mapped literally to `assets/icons/icons_map.json` (60 high-res transparent PNG icons).
 * Zero emojis or hand-drawn SVGs used for modes, sections, or built-in categories.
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
    description: 'جولات تمثيل صامت من 6 فئات بنظام الباركود QR — يظهر التحدي على جوال الممثل وحده!',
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
    iconKey: 'bolt',
    get icon() { return window.LammaIcons ? window.LammaIcons.svg(this.iconKey, { size: 18 }) : ''; },
    desc: 'يضاعف نقاط السؤال أو الخانة الحالية إلى الضعف عند الإجابة الصحيحة.'
  },
  {
    id: 'pit',
    name: 'حفرة الخصم',
    iconKey: 'pit',
    get icon() { return window.LammaIcons ? window.LammaIcons.svg(this.iconKey, { size: 18 }) : ''; },
    desc: 'عند إجابتك الصحيحة يُخصم 50% من قيمة السؤال/الجولة من نقاط الفريق المنافس!'
  },
  {
    id: 'call',
    name: 'تلميح / اتصال بصديق',
    iconKey: 'phone',
    get icon() { return window.LammaIcons ? window.LammaIcons.svg(this.iconKey, { size: 18 }) : ''; },
    desc: 'يمنح فريقك +30 ثانية إضافية على المؤقت أو يفتح التلميح فوراً.'
  },
  {
    id: 'two_answers',
    name: 'جاوب جوابين',
    iconKey: 'two',
    get icon() { return window.LammaIcons ? window.LammaIcons.svg(this.iconKey, { size: 18 }) : ''; },
    desc: 'يسمح لفريقك بمحاولتين للإجابة في نفس الدور بدون خسارة الدور عند الخطأ الأول!'
  }
];

window.CATEGORY_SECTIONS = [
  {
    id: 'saudi',
    title: 'السعودية',
    sectionIcon: 'assets/icons/section_saudi.png',
    defaultOpen: true,
    categories: [
      { id: 'saudi-general', name: 'السعودية', icon: 'assets/icons/cat_saudi.png', totalGames: 20, keywords: ['السعودية', 'المملكة', 'الوطن', 'مدن'] },
      { id: 'haramain', name: 'الحرمين الشريفين', icon: 'assets/icons/cat_haramain.png', totalGames: 20, keywords: ['الحرمين', 'مكة', 'المدينة', 'الكعبة', 'المسجد النبوي'] },
      { id: 'saudi-regions', name: 'مناطق السعودية', icon: 'assets/icons/cat_saudi_regions.png', totalGames: 20, keywords: ['الوسطى', 'الغربية', 'الشرقية', 'الجنوب', 'الشمال', 'مناطق'] },
      { id: 'saudi-restaurants', name: 'مطاعم السعودية', icon: 'assets/icons/cat_saudi_food.png', totalGames: 20, keywords: ['مطاعم', 'البيك', 'أكل', 'السعودية', 'كبسة'] },
      { id: 'riyadh-season', name: 'موسم الرياض', icon: 'assets/icons/cat_riyadh_season.png', totalGames: 20, keywords: ['موسم الرياض', 'بوليفارد', 'الرياض', 'ترفيه'] },
      { id: 'saudi-brands', name: 'شعارات ومشاريع سعودية', icon: 'assets/icons/cat_saudi_projects.png', totalGames: 20, keywords: ['شعارات سعودية', 'رؤية 2030', 'أرامكو', 'نيوم', 'شركات'] },
      { id: 'saudi-dialect', name: 'لهجات وأمثال سعودية', icon: 'assets/icons/cat_saudi_dialects.png', totalGames: 20, keywords: ['لهجات', 'أمثال', 'شعبي', 'سعودي'] },
      { id: 'saudi-heritage', name: 'التراث السعودي', icon: 'assets/icons/cat_saudi_heritage.png', totalGames: 20, keywords: ['التراث', 'القهوة السعودية', 'الدرعية', 'الجنادرية'] }
    ]
  },
  {
    id: 'islamic',
    title: 'إسلاميات',
    sectionIcon: 'assets/icons/section_islamic.png',
    defaultOpen: true,
    categories: [
      { id: 'quran', name: 'القرآن الكريم', icon: 'assets/icons/cat_quran.png', totalGames: 20, keywords: ['القرآن', 'سور', 'آيات', 'إسلاميات'] },
      { id: 'seerah', name: 'السيرة النبوية', icon: 'assets/icons/cat_seerah.png', totalGames: 20, keywords: ['السيرة', 'الرسول', 'غزوات', 'إسلاميات'] },
      { id: 'sahaba', name: 'الصحابة رضي الله عنهم', icon: 'assets/icons/cat_sahaba.png', totalGames: 20, keywords: ['الصحابة', 'العشرة المبشرون', 'إسلاميات'] },
      { id: 'prophets', name: 'قصص الأنبياء', icon: 'assets/icons/cat_prophets.png', totalGames: 20, keywords: ['الأنبياء', 'قصص', 'معجزات', 'إسلاميات'] },
      { id: 'islamic-history', name: 'تاريخ إسلامي', icon: 'assets/icons/cat_islamic_history.png', totalGames: 20, keywords: ['تاريخ إسلامي', 'الأندلس', 'الخلفاء', 'فتوحات'] }
    ]
  },
  {
    id: 'football',
    title: 'كرة القدم',
    sectionIcon: 'assets/icons/section_football.png',
    defaultOpen: true,
    categories: [
      { id: 'ucl', name: 'دوري أبطال أوروبا', icon: 'assets/icons/ucl.png', totalGames: 20, keywords: ['دوري أبطال أوروبا', 'الشامبيونز', 'ريال مدريد', 'برشلونة', 'ucl'] },
      { id: 'saudi-league', name: 'الدوري السعودي', icon: 'assets/icons/saudi.png', totalGames: 20, keywords: ['الدوري السعودي', 'روشن', 'كرة قدم'] },
      { id: 'premier-league', name: 'الدوري الإنجليزي', icon: 'assets/icons/epl.png', totalGames: 20, keywords: ['الدوري الإنجليزي', 'البريميرليغ', 'ليفربول', 'سيتي', 'أرسنال'] },
      { id: 'la-liga', name: 'الدوري الإسباني', icon: 'assets/icons/la-liga.png', totalGames: 20, excludedModes: ['top10', 'charades'], keywords: ['الدوري الإسباني', 'الليغا', 'لاليغا', 'ريال مدريد', 'برشلونة', 'أتلتيكو', 'la liga'] },
      { id: 'el-clasico', name: 'الكلاسيكو', icon: 'assets/icons/el-clasico.png', totalGames: 20, excludedModes: ['top10', 'charades'], keywords: ['الكلاسيكو', 'كلاسيكو', 'ريال مدريد', 'برشلونة', 'el clasico'] },
      { id: 'guess-the-player', name: 'خمن اللاعب', icon: 'assets/icons/guess-the-player.png', totalGames: 20, excludedModes: ['top10', 'charades'], keywords: ['خمن اللاعب', 'خمّن اللاعب', 'تخمين', 'لاعبين', 'تلميحات', 'كرة قدم'] },
      { id: 'world-cup', name: 'كأس العالم', icon: 'assets/icons/worldcup.png', totalGames: 20, keywords: ['كأس العالم', 'المونديال', 'فيفا', 'الأرجنتين', 'البرازيل'] },
      { id: 'al-hilal', name: 'نادي الهلال', icon: 'assets/icons/al_hilal.png', totalGames: 20, keywords: ['الهلال', 'الزعيم', 'سالم الدوسري', 'السعودية'] },
      { id: 'al-nassr', name: 'نادي النصر', icon: 'assets/icons/al_nassr.png', totalGames: 20, keywords: ['النصر', 'العالمي', 'ماجد عبدالله', 'رونالدو'] },
      { id: 'al-ittihad', name: 'نادي الاتحاد', icon: 'assets/icons/al_ittihad.png', totalGames: 20, keywords: ['الاتحاد', 'العميد', 'النمور', 'محمد نور'] },
      { id: 'al-ahli', name: 'نادي الأهلي', icon: 'assets/icons/al_ahli.png', totalGames: 20, keywords: ['الأهلي', 'الراقي', 'الملكي', 'السومة'] }
    ]
  },
  {
    id: 'other_sports',
    title: 'رياضات أخرى',
    sectionIcon: 'assets/icons/section_other_sports.png',
    defaultOpen: true,
    categories: [
      { id: 'nba', name: 'NBA كرة السلة', icon: 'assets/icons/nba.png', totalGames: 20, keywords: ['nba', 'كرة السلة', 'ليبرون', 'جوردان', 'سلة'] },
      { id: 'wrestling', name: 'مصارعة WWE', icon: 'assets/icons/wwe.png', totalGames: 20, keywords: ['مصارعة', 'wwe', 'أندرتيكر', 'جون سينا', 'رومان رينز'] },
      { id: 'ufc', name: 'قتال UFC', icon: 'assets/icons/ufc.png', totalGames: 20, keywords: ['ufc', 'mma', 'خبيب', 'إسلام مخاتشيف', 'فنون قتالية'] },
      { id: 'formula1', name: 'فورمولا 1', icon: 'assets/icons/formula1.png', totalGames: 20, keywords: ['formula 1', 'f1', 'فورمولا', 'سباقات', 'فيرستابن', 'هاميلتون'] },
      { id: 'tennis', name: 'التنس الأرضي', icon: 'assets/icons/tennis.png', totalGames: 20, keywords: ['تنس', 'فيدرر', 'نادال', 'ديوكوفيتش', 'غراند سلام'] },
      { id: 'padel', name: 'البادل', icon: 'assets/icons/padel.png', totalGames: 20, keywords: ['بادل', 'padel', 'مضرب', 'رياضة'] }
    ]
  },
  {
    id: 'anime',
    title: 'أنمي',
    sectionIcon: 'assets/icons/section_anime.png',
    defaultOpen: true,
    categories: [
      { id: 'anime-all', name: 'أنمي (شامل)', icon: 'assets/icons/anime.png', totalGames: 20, keywords: ['أنمي', 'انمي', 'شامل', 'شونين', 'anime'] },
      { id: 'one-piece', name: 'ون بيس', icon: 'assets/icons/onepiece.png', totalGames: 20, keywords: ['ون بيس', 'لوفي', 'زورو', 'one piece'] },
      { id: 'naruto', name: 'ناروتو', icon: 'assets/icons/naruto.png', totalGames: 20, keywords: ['ناروتو', 'ساسكي', 'كونوها', 'شيبودن'] },
      { id: 'bleach', name: 'بليتش', icon: 'assets/icons/bleach.png', totalGames: 20, keywords: ['بليتش', 'ايتشيغو', 'بانكاي', 'bleach'] },
      { id: 'dragon-ball', name: 'دراغون بول', icon: 'assets/icons/dragonball.png', totalGames: 20, keywords: ['دراغون بول', 'غوكو', 'فيجيتا', 'dragon ball'] },
      { id: 'aot', name: 'هجوم العمالقة', icon: 'assets/icons/aot.png', totalGames: 20, keywords: ['هجوم العمالقة', 'إيرين', 'ليفاي', 'aot', 'عمالقة'] },
      { id: 'conan', name: 'المحقق كونان', icon: 'assets/icons/conan.png', totalGames: 20, keywords: ['كونان', 'سينشي', 'المنظمة السوداء', 'المحقق'] },
      { id: 'silent-anime', name: 'ولا كلمة أنمي', icon: 'assets/icons/charades.png', totalGames: 20, excludedModes: ['seen_jeem'], keywords: ['ولا كلمة أنمي', 'ولا كلمة', 'أنمي', 'تمثيل', 'صامت'] },
      { id: 'huroof-anime', name: 'حروف أنمي', icon: 'assets/icons/huroof_anime.png', totalGames: 20, excludedModes: ['top10', 'charades'], keywords: ['حروف', 'حروف أنمي', 'أنمي', 'حرف', 'سؤال وجواب'] }
    ]
  },
  {
    id: 'movies_series',
    title: 'أفلام ومسلسلات',
    sectionIcon: 'assets/icons/section_movies_series.png',
    defaultOpen: true,
    categories: [
      { id: 'marvel', name: 'عالم مارفل', icon: 'assets/icons/marvel.png', totalGames: 20, keywords: ['مارفل', 'أفنجرز', 'آيرون مان', 'سبايدرمان', 'marvel'] },
      { id: 'dc', name: 'عالم دي سي (DC)', icon: 'assets/icons/dc.png', totalGames: 20, keywords: ['دي سي', 'باتمان', 'سوبرمان', 'جوكر', 'dc'] },
      { id: 'foreign-series', name: 'مسلسلات أجنبية', icon: 'assets/icons/foreign_series.png', totalGames: 20, keywords: ['مسلسلات أجنبية', 'بريكنغ باد', 'صراع العروش', 'أفلام'] },
      { id: 'gulf-series', name: 'مسلسلات خليجية', icon: 'assets/icons/gulf_series.png', totalGames: 20, keywords: ['مسلسلات خليجية', 'طاش ما طاش', 'شباب البومب', 'درب الزلق'] },
      { id: 'huroof-series', name: 'حروف مسلسلات', icon: 'assets/icons/huroof_series.png', totalGames: 20, excludedModes: ['top10', 'charades'], keywords: ['حروف', 'حروف مسلسلات', 'مسلسلات', 'أفلام', 'حرف'] }
    ]
  },
  {
    id: 'geography',
    title: 'دول وجغرافيا',
    sectionIcon: 'assets/icons/section_geography.png',
    defaultOpen: true,
    categories: [
      { id: 'capitals', name: 'دول وعواصم', icon: 'assets/icons/countries.png', totalGames: 20, keywords: ['دول', 'عواصم', 'جغرافيا', 'عالم'] },
      { id: 'flags', name: 'أعلام الدول', icon: 'assets/icons/flags.png', totalGames: 20, keywords: ['أعلام', 'رايات', 'دول', 'جغرافيا'] },
      { id: 'travel', name: 'سياحة وسفر', icon: 'assets/icons/travel.png', totalGames: 20, keywords: ['سياحة', 'سفر', 'معالم', 'مدن سياحية'] },
      { id: 'aviation', name: 'طيران ومطارات', icon: 'assets/icons/aviation.png', totalGames: 20, keywords: ['طيران', 'مطارات', 'بوينغ', 'إيرباص', 'خطوط'] },
      { id: 'world-history', name: 'تاريخ عالمي', icon: 'assets/icons/world_history.png', totalGames: 20, keywords: ['تاريخ', 'حضارات', 'معارك', 'علماء'] }
    ]
  },
  {
    id: 'games_general',
    title: 'ألعاب وعام',
    sectionIcon: 'assets/icons/section_games_general.png',
    defaultOpen: true,
    categories: [
      { id: 'video-games', name: 'ألعاب فيديو (GTA/سولز)', icon: 'assets/icons/games.png', totalGames: 20, keywords: ['ألعاب فيديو', 'العاب', 'gta', 'سولز', 'إلدن رينغ'] },
      { id: 'gta-series', name: 'سلسلة GTA', icon: 'assets/icons/gta.png', totalGames: 20, keywords: ['gta', 'قراند', 'روكستار', 'سان أندرياس'] },
      { id: 'cars', name: 'عالم السيارات', icon: 'assets/icons/cars.png', totalGames: 20, keywords: ['سيارات', 'تويوتا', 'مرسيدس', 'فيراري', 'بورش'] },
      { id: 'tech', name: 'تكنولوجيا وتقنية', icon: 'assets/icons/tech.png', totalGames: 20, keywords: ['تكنولوجيا', 'تقنية', 'آبل', 'ذكاء اصطناعي', 'برمجة'] },
      { id: 'general-knowledge', name: 'معلومات عامة', icon: 'assets/icons/general_info.png', totalGames: 20, keywords: ['معلومات عامة', 'ثقافة', 'علوم', 'متنوع'] },
      { id: 'huroof', name: 'حروف', icon: 'assets/icons/huroof.png', totalGames: 20, excludedModes: ['top10', 'charades'], keywords: ['حروف', 'حروف مع علوف', 'حرف', 'خلية', 'سؤال وجواب'] },
      { id: 'huroof-cars', name: 'حروف سيارات', icon: 'assets/icons/huroof_cars.png', totalGames: 20, excludedModes: ['top10', 'charades'], keywords: ['حروف', 'حروف سيارات', 'سيارات', 'حرف'] },
      { id: 'huroof-general', name: 'حروف معلومات عامة', icon: 'assets/icons/huroof_general.png', totalGames: 20, excludedModes: ['top10', 'charades'], keywords: ['حروف', 'حروف معلومات عامة', 'معلومات عامة', 'ثقافة', 'حرف'] }
    ]
  }
];

// Flat list of all built-in categories with `sectionId`, `sectionTitle`, and `sectionIcon` attached
window.BUILTIN_CATEGORIES = window.CATEGORY_SECTIONS.flatMap((sec) =>
  sec.categories.map((cat) => ({
    ...cat,
    sectionId: sec.id,
    sectionTitle: sec.title,
    sectionIcon: sec.sectionIcon
  }))
);
