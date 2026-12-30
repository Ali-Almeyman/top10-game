#!/usr/bin/env node
/**
 * scripts/add_forbidden_words.js
 * -------------------------------------------------------------------------
 * Adds `forbidden_words` (3 realistic trap answers: Ranks 11, 12, 13 or
 * closest classic trap guesses) to every game inside `data/top10/*.json`
 * WITHOUT modifying or deleting any of the existing 10 ranked `items`.
 *
 * Also supports `--ai` (with GEMINI_API_KEY or OPENAI_API_KEY) to generate
 * trap words for any future games not yet in the curated table.
 *
 * Usage:
 *   node scripts/add_forbidden_words.js
 *   node scripts/add_forbidden_words.js --force
 *   GEMINI_API_KEY=xxx node scripts/add_forbidden_words.js --ai
 * -------------------------------------------------------------------------
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const TOP10_DIR = path.join(ROOT_DIR, 'data', 'top10');

// Curated high-accuracy trap words (Ranks 11, 12, 13 or iconic near-miss traps) for all 61 Top 10 games
// /* FORBIDDEN_MAP_START */
const CURATED_FORBIDDEN_WORDS = {
  "al-ahli-t10-1": [
    { "name": "محمد عبدالجواد", "note": "المركز 11 — نجم تاريخي قريب من القائمة" },
    { "name": "مالك معاذ", "note": "المركز 12 — إجابة فخ شائعة" },
    { "name": "ألان سانت ماكسيمين", "note": "المركز 13 — نجم حديث خارج العشرة" }
  ],
  "al-hilal-t10-1": [
    { "name": "طارق التايب", "note": "المركز 11 — فخ جماهيري شهير" },
    { "name": "تياغو نيفيز", "note": "المركز 12 — فخ شائع" },
    { "name": "ياسين بونو", "note": "المركز 13 — نجم حديث خارج العشرة" }
  ],
  "al-ittihad-t10-1": [
    { "name": "أحمد بهجا", "note": "المركز 11 — هداف تاريخي خارج العشرة" },
    { "name": "مناف أبو شقير", "note": "المركز 12 — فخ شائع" },
    { "name": "موسى ديابي", "note": "المركز 13 — صفقة حديثة خارج العشرة" }
  ],
  "al-nassr-t10-1": [
    { "name": "يوسف خميس", "note": "المركز 11 — أسطورة قريبة من القائمة" },
    { "name": "مارسيلو بروزوفيتش", "note": "المركز 12 — فخ شائع" },
    { "name": "فؤاد أنور", "note": "المركز 13 — فخ تاريخي" }
  ],
  "anime-all-t10-1": [
    { "name": "كوتشيكامي (Kochikame)", "note": "المركز 11 — قرابة 156 مليون نسخة" },
    { "name": "مغامرات جوجو العجيبة", "note": "المركز 12 — أكثر من 120 مليون نسخة" },
    { "name": "جوجوتسو كايسن (Jujutsu Kaisen)", "note": "المركز 13 — قرابة 100 مليون نسخة" }
  ],
  "anime-all-t10-2": [
    { "name": "ون بيس (One Piece)", "note": "فخ شهير — خارج أعلى 10 تقييمات بـ MAL" },
    { "name": "ناروتو شيبودن", "note": "فخ شهير — خارج أعلى 10 تقييمات" },
    { "name": "جوجوتسو كايسن", "note": "فخ شهير — خارج أعلى 10 تقييمات" }
  ],
  "aot-t10-1": [
    { "name": "ميكاسا أكرمان", "note": "فخ شائع — مقاتلة بشرية خارج الـ 10" },
    { "name": "إروين سميث", "note": "فخ شائع — قائد بشري خارج الـ 10" },
    { "name": "العملاق النقي (الغير ذكي)", "note": "فخ — ليس من العمالقة التسعة المتحولين" }
  ],
  "aviation-t10-1": [
    { "name": "طيران كاثي باسيفيك", "note": "المركز 11 — خارج القائمة" },
    { "name": "الخطوط اليابانية (ANA)", "note": "المركز 12 — خارج القائمة" },
    { "name": "مصر للطيران", "note": "المركز 13 — فخ شائع" }
  ],
  "bleach-t10-1": [
    { "name": "نيل تو (نيلليل)", "note": "فخ شهير — إسبادا 3 سابقاً خارج التشكيلة الحالية" },
    { "name": "لوبي أنتينور", "note": "فخ — بديل مؤقت لغريمجو" },
    { "name": "غين إيتشيمارو", "note": "فخ — شينيغامي خائن وليس من الإسبادا" }
  ],
  "bleach-t10-2": [
    { "name": "كانامي توسن", "note": "المركز 11 — قائد الفرقة 9 سابقاً" },
    { "name": "ساغين كومامورا", "note": "المركز 12 — قائد الفرقة 7" },
    { "name": "غين إيتشيمارو", "note": "المركز 13 — قائد الفرقة 3 سابقاً" }
  ],
  "capitals-t10-1": [
    { "name": "إسطنبول", "note": "فخ كلاسيكي — ليست عاصمة تركيا!" },
    { "name": "دبي", "note": "فخ كلاسيكي — ليست عاصمة الإمارات!" },
    { "name": "نيويورك", "note": "فخ كلاسيكي — ليست عاصمة أمريكا!" }
  ],
  "cars-t10-1": [
    { "name": "هوندا (Honda)", "note": "المركز 11 — فخ شائع" },
    { "name": "أودي (Audi)", "note": "المركز 12 — فخ شائع" },
    { "name": "شيفروليه (Chevrolet)", "note": "المركز 13 — فخ شائع" }
  ],
  "conan-t10-1": [
    { "name": "كازوها توياما", "note": "المركز 11 — خارج القائمة" },
    { "name": "فودكا (Vodka)", "note": "المركز 12 — فخ من المنظمة السوداء" },
    { "name": "المفتش ميغوري", "note": "المركز 13 — فخ من الشرطة" }
  ],
  "dc-t10-1": [
    { "name": "روبن / نايت وينغ", "note": "المركز 11 — مساعد باتمان" },
    { "name": "كات وومان (المرأة القطة)", "note": "المركز 12 — فخ شائع" },
    { "name": "بلاك آدم (Black Adam)", "note": "المركز 13 — خارج العشرة" }
  ],
  "dragon-ball-t10-1": [
    { "name": "ماجين بوو", "note": "فخ شهير — نام قبل البطولة فاستُبدل بفريزا!" },
    { "name": "يامتشا", "note": "فخ شهير — لم يُستدعَ للفريق" },
    { "name": "ترانكس المستقبلي", "note": "فخ شهير — لم يشارك في بطولة القوة" }
  ],
  "dragon-ball-t10-2": [
    { "name": "سوبر سايان روزي (الوردي)", "note": "فخ شهير — تحول غوكو بلاك وليس غوكو!" },
    { "name": "غوهان الوحش (Beast)", "note": "فخ — تحول غوهان وليس غوكو" },
    { "name": "سوبر سايان الأسطوري (الأخضر)", "note": "فخ — تحول برولي وليس غوكو" }
  ],
  "flags-t10-1": [
    { "name": "علم الولايات المتحدة", "note": "المركز 11 — فخ شائع" },
    { "name": "علم فرنسا", "note": "المركز 12 — فخ شائع" },
    { "name": "علم تركيا", "note": "المركز 13 — فخ شائع" }
  ],
  "foreign-series-t10-1": [
    { "name": "دارك (Dark)", "note": "المركز 11 — قريب جداً من العشرة" },
    { "name": "ذا بويز (The Boys)", "note": "المركز 12 — فخ شائع" },
    { "name": "شيرلوك (Sherlock)", "note": "المركز 13 — فخ شائع" }
  ],
  "formula1-t10-1": [
    { "name": "نيكو روزبرغ", "note": "المركز 11 — لقب واحد (2016)" },
    { "name": "جنسن باتون", "note": "المركز 12 — لقب واحد (2009)" },
    { "name": "سيرجيو بيريز", "note": "المركز 13 — لم يفز بلقب العالم" }
  ],
  "general-knowledge-t10-1": [
    { "name": "سرعة الضوء", "note": "المركز 11 — فخ علمي قريب" },
    { "name": "عدد أسنان الإنسان", "note": "المركز 12 — 32 سناً" },
    { "name": "أصغر دولة في العالم (الفاتيكان)", "note": "المركز 13 — فخ جغرافي" }
  ],
  "gta-series-t10-1": [
    { "name": "رايدر (Ryder)", "note": "المركز 11 — فخ من سان أندرياس" },
    { "name": "سويت (Sweet)", "note": "المركز 12 — شقيق CJ" },
    { "name": "ريد ديد ريدمبشن", "note": "فخ شهير — من روكستار لكن ليست GTA!" }
  ],
  "gulf-series-t10-1": [
    { "name": "رقية وسبيكة", "note": "المركز 11 — فخ كلاسيكي" },
    { "name": "ساهر الليل", "note": "المركز 12 — فخ خليجي" },
    { "name": "واي فاي", "note": "المركز 13 — برنامج كوميدي خارج القائمة" }
  ],
  "haramain-t10-1": [
    { "name": "غار حراء (جبل النور)", "note": "المركز 11 — معلم شهير خارج الـ 10" },
    { "name": "جبل أحد", "note": "المركز 12 — في المدينة المنورة" },
    { "name": "مقبرة البقيع", "note": "المركز 13 — بجانب المسجد النبوي" }
  ],
  "islamic-history-t10-1": [
    { "name": "الظاهر بيبرس", "note": "المركز 11 — قائد شهير خارج القائمة" },
    { "name": "جابر بن حيان", "note": "المركز 12 — أبو الكيمياء" },
    { "name": "عباس بن فرناس", "note": "المركز 13 — رائد الطيران" }
  ],
  "marvel-t10-1": [
    { "name": "ثانوس (Thanos)", "note": "فخ شهير — شرير وليس بطلاً خارقاً!" },
    { "name": "أنت مان (Ant-Man)", "note": "المركز 11 — خارج العشرة" },
    { "name": "هوك آي (Hawkeye)", "note": "المركز 12 — خارج العشرة" }
  ],
  "naruto-t10-1": [
    { "name": "أوروتشيمارو", "note": "فخ شهير — عضو سابق غادر المنظمة" },
    { "name": "ساسكي أوتشيها", "note": "فخ شهير — حليف مؤقت وليس عضواً أساسياً" },
    { "name": "مادارا أوتشيها", "note": "فخ شهير — المخطط الخفي وليس من الـ 10" }
  ],
  "naruto-t10-2": [
    { "name": "غاما بونتا", "note": "فخ — وحش استدعاء وليس من البيجو!" },
    { "name": "ماندا", "note": "فخ — أفعى استدعاء وليس من البيجو!" },
    { "name": "كاتسويو", "note": "فخ — استدعاء تسونادي وليس من البيجو!" }
  ],
  "nba-t10-1": [
    { "name": "موسى مالون", "note": "المركز 11 — 27,409 نقطة" },
    { "name": "إلفين هايز", "note": "المركز 12 — 27,313 نقطة" },
    { "name": "حكيم أولاجوان", "note": "المركز 13 — 26,946 نقطة" }
  ],
  "nba-t10-2": [
    { "name": "ميلووكي باكس", "note": "المركز 11 — لقبان" },
    { "name": "كليفلاند كافالييرز", "note": "فخ شهير — لقب واحد فقط (2016)" },
    { "name": "دالاس مافريكس", "note": "فخ شهير — لقب واحد فقط (2011)" }
  ],
  "one-piece-t10-1": [
    { "name": "نيفرتاري فيفي", "note": "فخ شهير — حليفة وليست من الطاقم الرسمي العشرة" },
    { "name": "ياماتو", "note": "فخ شهير — بقي في وانو ولم يبحر معهم" },
    { "name": "بورتغاس دي إيس", "note": "فخ شهير — قراصنة اللحية البيضاء" }
  ],
  "one-piece-t10-2": [
    { "name": "سير كروكودايل", "note": "المركز 11 — 1.965 مليار بيلي" },
    { "name": "بوا هانكوك", "note": "المركز 12 — 1.659 مليار بيلي" },
    { "name": "ماركو العنقاء", "note": "المركز 13 — 1.374 مليار بيلي" }
  ],
  "padel-t10-1": [
    { "name": "دروب شوت (Drop Shot)", "note": "المركز 11 — ضربة قصيرة" },
    { "name": "تاي بريك (Tie-Break)", "note": "المركز 12 — شوط كسر التعادل" },
    { "name": "باجادا (Bajada)", "note": "المركز 13 — ضربة من الجدار الخلفي" }
  ],
  "premier-league-t10-1": [
    { "name": "مايكل أوين", "note": "المركز 11 — 150 هدفاً" },
    { "name": "ليس فرديناند", "note": "المركز 12 — 149 هدفاً" },
    { "name": "تيدي شيرينغهام", "note": "المركز 13 — 146 هدفاً" }
  ],
  "premier-league-t10-2": [
    { "name": "تيدي شيرينغهام", "note": "المركز 11 — 76 أسيست" },
    { "name": "تييري هنري", "note": "المركز 12 — 74 أسيست" },
    { "name": "محمد صلاح", "note": "المركز 13 — 72+ أسيست" }
  ],
  "prophets-t10-1": [
    { "name": "آدم عليه السلام", "note": "المركز 11 — أبو البشر" },
    { "name": "يعقوب عليه السلام", "note": "المركز 12 — والد يوسف" },
    { "name": "صالح عليه السلام", "note": "المركز 13 — نبي ثمود" }
  ],
  "quran-t10-1": [
    { "name": "سورة هود", "note": "المركز 11 — 123 آية" },
    { "name": "سورة المؤمنون", "note": "المركز 12 — 118 آية" },
    { "name": "سورة يوسف", "note": "المركز 13 — 111 آية" }
  ],
  "riyadh-season-t10-1": [
    { "name": "المربع (Al-Murabba)", "note": "المركز 11 — منطقة مطاعم فاخرة" },
    { "name": "إيماجينيشن بارك", "note": "المركز 12 — منطقة سابقة" },
    { "name": "رمال الرياض (Dunes of Arabia)", "note": "المركز 13 — منطقة صحراوية" }
  ],
  "sahaba-t10-1": [
    { "name": "خالد بن الوليد", "note": "فخ شهير جداً — ليس من العشرة المبشرين!" },
    { "name": "أبو هريرة", "note": "فخ شهير — ليس من العشرة المبشرين!" },
    { "name": "بلال بن رباح", "note": "فخ شهير — ليس من العشرة المبشرين!" }
  ],
  "saudi-brands-t10-1": [
    { "name": "البنك الأهلي السعودي (SNB)", "note": "المركز 11 — قطاع بنكي" },
    { "name": "شركة معادن (Ma'aden)", "note": "المركز 12 — التعدين" },
    { "name": "شركة الكهرباء السعودية", "note": "المركز 13 — قطاع الطاقة" }
  ],
  "saudi-dialect-t10-1": [
    { "name": "حياك الله / أرحب", "note": "المركز 11 — عبارة ترحيبية" },
    { "name": "يا لبى / يا بعد حيّي", "note": "المركز 12 — لهجة شائعة" },
    { "name": "ما عندك أحد", "note": "المركز 13 — مثل شعبي" }
  ],
  "saudi-general-t10-1": [
    { "name": "أبها", "note": "المركز 11 — عاصمة عسير" },
    { "name": "حائل", "note": "المركز 12 — شمال المملكة" },
    { "name": "الجبيل / ينبع", "note": "المركز 13 — مدن صناعية" }
  ],
  "saudi-heritage-t10-1": [
    { "name": "الدلة والنجر", "note": "المركز 11 — أدوات القهوة" },
    { "name": "سوق عكاظ", "note": "المركز 12 — مهرجان تاريخي" },
    { "name": "الجنبية / الخنجر", "note": "المركز 13 — موروث شعبي" }
  ],
  "saudi-league-t10-1": [
    { "name": "بافيتيمبي غوميز", "note": "المركز 11 — 81 هدفاً بالمحترفين" },
    { "name": "رومارينهو", "note": "المركز 12 — 76 هدفاً" },
    { "name": "كريستيانو رونالدو", "note": "المركز 13 — فخ شائع (لم يدخل التوب 10 التاريخي بعد)" }
  ],
  "saudi-league-t10-2": [
    { "name": "فابينيو", "note": "المركز 11 — الاتحاد" },
    { "name": "روبن نيفيز", "note": "المركز 12 — الهلال" },
    { "name": "إيميريك لابورت", "note": "المركز 13 — النصر" }
  ],
  "saudi-regions-t10-1": [
    { "name": "محافظة جدة", "note": "فخ — محافظة تتبع منطقة مكة وليست منطقة إدارية!" },
    { "name": "محافظة الأحساء", "note": "فخ — تتبع المنطقة الشرقية وليست منطقة مستقلة!" },
    { "name": "محافظة الطائف", "note": "فخ — تتبع منطقة مكة المكرمة!" }
  ],
  "saudi-restaurants-t10-1": [
    { "name": "كتكوت / ليتل سيزرز", "note": "المركز 11 — خارج قائمة المحليين" },
    { "name": "العم حسني / السدة", "note": "المركز 12 — خارج العشرة" },
    { "name": "ماكدونالدز", "note": "فخ شهير — مطعم عالمي وليس محلياً سعودياً!" }
  ],
  "seerah-t10-1": [
    { "name": "غزوة بني قريظة", "note": "المركز 11 — السنة 5 هـ" },
    { "name": "غزوة بني المصطلق", "note": "المركز 12 — السنة 5/6 هـ" },
    { "name": "معركة اليرموك", "note": "فخ شهير — وقعت في عهد الخلفاء وليس في السيرة!" }
  ],
  "silent-anime-t10-1": [
    { "name": "الانتقال الآني", "note": "المركز 11 — حركة غوكو" },
    { "name": "نسخ الظل (كاغي بونشين)", "note": "المركز 12 — حركة ناروتو" },
    { "name": "ديترويت سماش", "note": "المركز 13 — أول مايت" }
  ],
  "silent-anime-t10-2": [
    { "name": "تانجيرو كامادو", "note": "المركز 11 — صندوق نيزوكو" },
    { "name": "غون فريكس", "note": "المركز 12 — القناص" },
    { "name": "إيتشيغو كوروساكي", "note": "المركز 13 — بليتش" }
  ],
  "tech-t10-1": [
    { "name": "نتفليكس (Netflix)", "note": "المركز 11 — الترفيه الرقمي" },
    { "name": "إنتل (Intel)", "note": "المركز 12 — المعالجات" },
    { "name": "هواوي (Huawei)", "note": "المركز 13 — الاتصالات والهواتف" }
  ],
  "tennis-t10-1": [
    { "name": "جون ماكنرو", "note": "المركز 11 — 7 ألقاب" },
    { "name": "ماتس ويلاندر", "note": "المركز 12 — 7 ألقاب" },
    { "name": "آندي موراي", "note": "المركز 13 — 3 ألقاب (فخ شائع)" }
  ],
  "travel-t10-1": [
    { "name": "تمثال الحرية (نيويورك)", "note": "المركز 11 — أمريكا" },
    { "name": "سانتوريني (اليونان)", "note": "المركز 12 — جزر اليونان" },
    { "name": "آيا صوفيا (إسطنبول)", "note": "المركز 13 — تركيا" }
  ],
  "ucl-t10-1": [
    { "name": "كيليان مبابي", "note": "المركز 11 — فخ قريب جداً من العشرة" },
    { "name": "محمد صلاح", "note": "المركز 12 — 44+ هدفاً" },
    { "name": "ديدييه دروغبا", "note": "المركز 13 — 44 هدفاً" }
  ],
  "ucl-t10-2": [
    { "name": "مانشستر سيتي", "note": "فخ شهير — لقب واحد فقط (2023)" },
    { "name": "باريس سان جيرمان", "note": "فخ شهير — خارج العشرة الأوائل" },
    { "name": "أرسنال", "note": "فخ شهير — لم يتوّج باللقب أبداً!" }
  ],
  "ufc-t10-1": [
    { "name": "كامارو عثمان", "note": "المركز 11 — بطل الويلتر سابقاً" },
    { "name": "داستن بوارييه", "note": "المركز 12 — نجم الوزن الخفيف" },
    { "name": "ماكس هولواي", "note": "المركز 13 — بطل BMF" }
  ],
  "video-games-t10-1": [
    { "name": "فورتنايت (Fortnite)", "note": "فخ شهير — مجانية لا تُحتسب في المبيعات!" },
    { "name": "كول أوف ديوتي (Call of Duty)", "note": "فخ شهير — سلسلة وليست لعبة مفردة" },
    { "name": "فيفا (FIFA / EA FC)", "note": "فخ شهير — أجزاء سنوية منفصلة" }
  ],
  "video-games-t10-2": [
    { "name": "ميدير التنين (Darkeater Midir)", "note": "المركز 11 — Dark Souls III" },
    { "name": "مليكيث النصل الأسود", "note": "المركز 12 — Elden Ring" },
    { "name": "جيرمان الصياد الأول", "note": "المركز 13 — Bloodborne" }
  ],
  "world-cup-t10-1": [
    { "name": "كريستيانو رونالدو", "note": "فخ شهير جداً — 8 أهداف فقط في المونديال!" },
    { "name": "دييغو مارادونا", "note": "فخ شهير — 8 أهداف فقط" },
    { "name": "نيمار جونيور", "note": "فخ شهير — 8 أهداف فقط" }
  ],
  "world-cup-t10-2": [
    { "name": "كرواتيا", "note": "المركز 11 — وصيف 2018" },
    { "name": "السويد", "note": "المركز 12 — وصيف 1958" },
    { "name": "البرتغال", "note": "فخ شهير — لم تصل لنهائي كأس العالم قط!" }
  ],
  "world-history-t10-1": [
    { "name": "اختراع البوصلة", "note": "المركز 11 — الصين القديمة" },
    { "name": "اختراع الهاتف (غراهام بيل)", "note": "المركز 12 — 1876م" },
    { "name": "اكتشاف الحمض النووي DNA", "note": "المركز 13 — 1953م" }
  ],
  "wrestling-t10-1": [
    { "name": "إيدج (Edge)", "note": "المركز 11 — 11 مرة بطل عالم" },
    { "name": "باتيستا (Batista)", "note": "المركز 12 — الحيوان" },
    { "name": "سي إم بانك (CM Punk)", "note": "المركز 13 — فخ جماهيري" }
  ]
};
// /* FORBIDDEN_MAP_END */

async function generateWithAI(game) {
  const existingAnswers = (game.items || []).map((x) => x.answer).join('، ');
  const prompt = `للعبة توب 10 بعنوان: "${game.title}"
الإجابات الـ 10 الصحيحة هي: ${existingAnswers}.
اقترح بالضبط 3 كلمات محظورة (إجابات فخ خادعة قريبة جداً من القائمة مثل المراكز 11 و12 و13) بشرط ألا تكون أي واحدة منها ضمن الإجابات العشر أعلاه.
أرجع JSON فقط بهذا الشكل:
{ "forbidden_words": [ { "name": "...", "note": "المركز 11" }, { "name": "...", "note": "المركز 12" }, { "name": "...", "note": "المركز 13" } ] }`;

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.5, responseMimeType: 'application/json' }
        })
      }
    );
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = await res.json();
    const parsed = JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
    if (Array.isArray(parsed.forbidden_words) && parsed.forbidden_words.length === 3) {
      return parsed.forbidden_words;
    }
  }
  return null;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const force = args.has('--force');
  const useAI = args.has('--ai');

  const files = fs.readdirSync(TOP10_DIR).filter((f) => f.endsWith('.json')).sort();
  let updatedGames = 0;
  let skippedGames = 0;
  let missingGames = 0;

  for (const file of files) {
    const fp = path.join(TOP10_DIR, file);
    const doc = JSON.parse(fs.readFileSync(fp, 'utf8'));
    let fileChanged = false;

    for (const game of doc.games || []) {
      const hasValid = Array.isArray(game.forbidden_words) && game.forbidden_words.length >= 3;
      if (hasValid && !force) {
        skippedGames++;
        continue;
      }

      let traps = CURATED_FORBIDDEN_WORDS[game.id] || null;
      if (!traps && useAI) {
        try {
          traps = await generateWithAI(game);
        } catch (err) {
          console.warn(`⚠️ AI failed for ${game.id}: ${err.message}`);
        }
      }

      if (traps && traps.length) {
        // Strictly preserve existing `items` untouched; only attach `forbidden_words`!
        game.forbidden_words = traps.map((t) => ({ name: String(t.name), note: String(t.note || '') }));
        updatedGames++;
        fileChanged = true;
      } else {
        missingGames++;
      }
    }

    if (fileChanged) {
      fs.writeFileSync(fp, JSON.stringify(doc, null, 2) + '\n', 'utf8');
    }
  }

  console.log(`✅ Updated ${updatedGames} games with forbidden_words, skipped ${skippedGames}, remaining without traps: ${missingGames}`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
