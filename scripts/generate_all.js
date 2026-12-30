#!/usr/bin/env node
/**
 * scripts/generate_all.js
 * -------------------------------------------------------------------------
 * Zero-dependency Node.js (v18+) batch generator to fill all 12 categories
 * across all 3 modes (top10, seen_jeem, charades) up to 20 unique games each
 * WITHOUT any repetition, while preserving existing games.
 *
 * Usage:
 *   # Show current inventory & missing counts without making API calls:
 *   node scripts/generate_all.js --dry-run
 *
 *   # Validate all local question banks (items, uniqueness, 6 Top 10 traps 3x-200 + 3x-300):
 *   node scripts/generate_all.js --validate
 *
 *   # Re-sync data/bundle.js from data/**/*.json files:
 *   node scripts/generate_all.js --sync-bundle
 *
 *   # Generate remaining games up to 20 per category using Gemini API:
 *   GEMINI_API_KEY=your_key node scripts/generate_all.js
 *
 *   # Or using OpenAI-compatible API:
 *   OPENAI_API_KEY=your_key node scripts/generate_all.js
 *
 *   # Filter by mode, category, or custom target count:
 *   GEMINI_API_KEY=your_key node scripts/generate_all.js --mode=top10 --category=ucl --target=20
 * -------------------------------------------------------------------------
 */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');

const MODES = ['top10', 'seen_jeem', 'charades'];

// Automatically load all categories from js/categories.js so all 49+ categories stay synced
function loadRegisteredCategories() {
  const catPath = path.join(ROOT_DIR, 'js', 'categories.js');
  const code = fs.readFileSync(catPath, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  return (sandbox.window.BUILTIN_CATEGORIES || []).map((c) => ({
    id: c.id,
    name: c.name,
    domain: `${c.sectionTitle || ''} — ${c.name} (${(c.keywords || []).join('، ')})`
  }));
}

const CATEGORIES = loadRegisteredCategories();

// ==================== CLI ARGS ====================
function parseArgs(argv) {
  const opts = {
    mode: 'all',
    category: 'all',
    target: 20,
    dryRun: false,
    validate: false,
    syncBundle: false,
    delayMs: 1200
  };
  for (const arg of argv.slice(2)) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--validate' || arg === '--check') opts.validate = true;
    else if (arg === '--sync-bundle') opts.syncBundle = true;
    else if (arg.startsWith('--mode=')) opts.mode = arg.split('=')[1];
    else if (arg.startsWith('--category=')) opts.category = arg.split('=')[1];
    else if (arg.startsWith('--target=')) opts.target = Math.max(1, Number(arg.split('=')[1]) || 20);
    else if (arg.startsWith('--delay=')) opts.delayMs = Math.max(0, Number(arg.split('=')[1]) || 1200);
  }
  return opts;
}

// ==================== TEXT NORMALIZATION & DEDUP ====================
function normalizeArabic(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // remove tashkeel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function getFilePath(mode, catId) {
  return path.join(DATA_DIR, mode, `${catId}.json`);
}

function readCategoryFile(mode, catId) {
  const fp = getFilePath(mode, catId);
  if (!fs.existsSync(fp)) {
    return { mode, categoryId: catId, targetGames: 20, games: [] };
  }
  const raw = JSON.parse(fs.readFileSync(fp, 'utf8'));
  if (Array.isArray(raw)) {
    return { mode, categoryId: catId, targetGames: 20, games: raw };
  }
  return {
    mode: raw.mode || mode,
    categoryId: raw.categoryId || catId,
    targetGames: raw.targetGames || 20,
    games: Array.isArray(raw.games) ? raw.games : []
  };
}

function writeCategoryFile(mode, catId, doc) {
  const dir = path.join(DATA_DIR, mode);
  fs.mkdirSync(dir, { recursive: true });
  const fp = getFilePath(mode, catId);
  fs.writeFileSync(fp, JSON.stringify(doc, null, 2) + '\n', 'utf8');
}

function syncBundleJS() {
  const bundle = {};
  for (const mode of MODES) {
    bundle[mode] = {};
    for (const cat of CATEGORIES) {
      const doc = readCategoryFile(mode, cat.id);
      bundle[mode][cat.id] = doc.games;
    }
  }
  const outPath = path.join(DATA_DIR, 'bundle.js');
  const content =
    '// Auto-synced local mirror of local JSON question banks for file:// fallback\n' +
    'window.PREGENERATED_DATA = ' +
    JSON.stringify(bundle, null, 2) +
    ';\n';
  fs.writeFileSync(outPath, content, 'utf8');
  console.log(`✅ Synced data/bundle.js (${outPath})`);
}

// ==================== STRICT VALIDATION ====================
function validateGame(mode, game, existingGames) {
  if (!game || typeof game !== 'object') return { ok: false, reason: 'Invalid object' };
  const existingTitles = new Set(existingGames.map((g) => normalizeArabic(g.title)));

  if (!game.title || typeof game.title !== 'string') {
    return { ok: false, reason: 'Missing title' };
  }
  if (existingTitles.has(normalizeArabic(game.title))) {
    return { ok: false, reason: `Duplicate game title: ${game.title}` };
  }

  if (mode === 'top10') {
    if (!Array.isArray(game.items) || game.items.length !== 10) {
      return { ok: false, reason: 'Top 10 game must have exactly 10 items' };
    }
    const seenAnswers = new Set();
    for (let i = 0; i < 10; i++) {
      const it = game.items[i];
      if (!it || !it.answer || !String(it.answer).trim()) {
        return { ok: false, reason: `Missing answer at rank ${i + 1}` };
      }
      const norm = normalizeArabic(it.answer);
      if (seenAnswers.has(norm)) {
        return { ok: false, reason: `Duplicate answer inside list: ${it.answer}` };
      }
      seenAnswers.add(norm);
      it.rank = i + 1;
      it.stat = String(it.stat || '').trim();
    }
    if (Array.isArray(game.forbidden_words)) {
      if (game.forbidden_words.length !== 6) {
        return { ok: false, reason: `Top 10 game must have exactly 6 forbidden_words (got ${game.forbidden_words.length})` };
      }
      const seenTraps = new Set();
      let c200 = 0;
      let c300 = 0;
      for (const fw of game.forbidden_words) {
        if (!fw || !fw.name || !String(fw.name).trim()) {
          return { ok: false, reason: 'Missing forbidden_words name' };
        }
        const normFw = normalizeArabic(fw.name);
        if (seenAnswers.has(normFw)) {
          return { ok: false, reason: `Forbidden word overlaps Top 10 answer: ${fw.name}` };
        }
        if (seenTraps.has(normFw)) {
          return { ok: false, reason: `Duplicate forbidden word: ${fw.name}` };
        }
        seenTraps.add(normFw);
        const pen = Number(fw.penalty);
        if (pen === 200) c200++;
        else if (pen === 300) c300++;
        else return { ok: false, reason: `Invalid forbidden_words penalty (${fw.penalty}) for ${fw.name}` };
        fw.note = String(fw.note || '').trim();
      }
      if (c200 !== 3 || c300 !== 3) {
        return { ok: false, reason: `Top 10 forbidden_words must be 3x200 and 3x300 (got ${c200}x200, ${c300}x300)` };
      }
    }
    return { ok: true };
  }

  if (mode === 'seen_jeem') {
    if (!Array.isArray(game.questions) || game.questions.length !== 6) {
      return { ok: false, reason: 'Seen Jeem game must have exactly 6 questions' };
    }
    const existingQs = new Set();
    for (const eg of existingGames) {
      for (const q of eg.questions || []) existingQs.add(normalizeArabic(q.question));
    }
    const ptsTiers = [200, 200, 400, 400, 600, 600];
    const localSeen = new Set();
    for (let i = 0; i < 6; i++) {
      const q = game.questions[i];
      if (!q || !q.question || !q.answer) {
        return { ok: false, reason: `Invalid question at index ${i}` };
      }
      const normQ = normalizeArabic(q.question);
      if (existingQs.has(normQ) || localSeen.has(normQ)) {
        return { ok: false, reason: `Duplicate question: ${q.question}` };
      }
      localSeen.add(normQ);
      q.id = `q${i + 1}`;
      q.points = ptsTiers[i];
      q.hint = String(q.hint || '').trim();
    }
    return { ok: true };
  }

  if (mode === 'charades') {
    if (!Array.isArray(game.cards) || game.cards.length !== 6) {
      return { ok: false, reason: 'Charades game must have exactly 6 cards' };
    }
    const existingWords = new Set();
    for (const eg of existingGames) {
      for (const c of eg.cards || []) existingWords.add(normalizeArabic(c.word));
    }
    const localSeen = new Set();
    for (let i = 0; i < 6; i++) {
      const c = game.cards[i];
      if (!c || !c.word) return { ok: false, reason: `Missing word at card ${i}` };
      const normW = normalizeArabic(c.word);
      if (existingWords.has(normW) || localSeen.has(normW)) {
        return { ok: false, reason: `Duplicate charades word: ${c.word}` };
      }
      localSeen.add(normW);
      c.id = `c${i + 1}`;
      c.hint = String(c.hint || '').trim();
      c.difficulty = ['سهل', 'متوسط', 'صعب'].includes(c.difficulty) ? c.difficulty : 'متوسط';
    }
    return { ok: true };
  }

  return { ok: false, reason: `Unknown mode ${mode}` };
}

// ==================== PROMPT BUILDERS ====================
function buildPrompt(mode, cat, nextNum, existingGames) {
  const usedTitles = existingGames.map((g) => `- ${g.title}`).join('\n');

  if (mode === 'top10') {
    return `أنت خبير إعداد أسئلة ألعاب استراحة جماعية عربية.
أنشئ لعبة واحدة جديدة وحقيقية ودقيقة من وضع «توب 10» لفئة: "${cat.name}" (${cat.domain}).
رقم اللعبة: ${nextNum}.

العناوين المستخدمة سابقاً (يُمنع تكرارها أو توليد فكرة مشابهة لها نهائياً):
${usedTitles || '(لا يوجد بعد)'}

المتطلبات الصارمة:
1. يجب أن تكون القائمة حقيقية وموثوقة وممتعة للتخمين الجماعي باللغة العربية.
2. بالضبط 10 عناصر مرتبة من 1 إلى 10 مع إحصائية أو وصف قصير دقيق في الحقل stat.
3. أضف مصفوفة forbidden_words تضم بالضبط 6 كلمات محظورة (فخاخ) غير متقاطعة مع الإجابات العشر: 3 بخصم 200 نقطة و3 بخصم 300 نقطة مع name وnote قصير.
4. أرجع كائن JSON فقط بدون أي نص إضافي أو Markdown:
{
  "title": "عنوان القائمة بوضوح",
  "subtitle": "وصف قصير لمعيار الترتيب",
  "items": [
    { "rank": 1, "answer": "الاسم", "stat": "الإحصائية أو الرقم" }
  ],
  "forbidden_words": [
    { "name": "إجابة فخ 1", "note": "المركز 11", "penalty": 200 },
    { "name": "إجابة فخ 2", "note": "المركز 12", "penalty": 200 },
    { "name": "إجابة فخ 3", "note": "المركز 13", "penalty": 200 },
    { "name": "إجابة فخ ثقيل 1", "note": "فخ ثقيل", "penalty": 300 },
    { "name": "إجابة فخ ثقيل 2", "note": "فخ ثقيل", "penalty": 300 },
    { "name": "إجابة فخ ثقيل 3", "note": "فخ ثقيل", "penalty": 300 }
  ]
}`;
  }

  if (mode === 'seen_jeem') {
    const usedQs = existingGames
      .flatMap((g) => (g.questions || []).map((q) => q.question))
      .slice(-40)
      .map((q) => `- ${q}`)
      .join('\n');

    return `أنت خبير إعداد أسئلة «س ج — أسئلة وأجوبة» العربية بأسلوب الاستراحات.
أنشئ جولة جديدة رقم ${nextNum} لفئة: "${cat.name}" (${cat.domain}).

الأسئلة المستخدمة سابقاً (يُمنع تكرار أي سؤال منها نهائياً):
${usedQs || '(لا يوجد بعد)'}

المتطلبات الصارمة:
1. بالضبط 6 أسئلة دقيقة وموثوقة: سؤالان بقيمة 200 (سهل)، وسؤالان بقيمة 400 (متوسط)، وسؤالان بقيمة 600 (صعب).
2. كل سؤال يحتوي على: points, question, answer, hint.
3. أرجع كائن JSON فقط بدون أي نص إضافي:
{
  "title": "س ج ${cat.name} — الجولة ${nextNum}",
  "questions": [
    { "points": 200, "question": "...", "answer": "...", "hint": "..." },
    { "points": 200, "question": "...", "answer": "...", "hint": "..." },
    { "points": 400, "question": "...", "answer": "...", "hint": "..." },
    { "points": 400, "question": "...", "answer": "...", "hint": "..." },
    { "points": 600, "question": "...", "answer": "...", "hint": "..." },
    { "points": 600, "question": "...", "answer": "...", "hint": "..." }
  ]
}`;
  }

  // charades
  const usedWords = existingGames
    .flatMap((g) => (g.cards || []).map((c) => c.word))
    .map((w) => `- ${w}`)
    .join('\n');

  return `أنت خبير إعداد بطاقات لعبة التمثيل الصامت «ولا كلمة» العربية.
أنشئ جولة جديدة رقم ${nextNum} لفئة: "${cat.name}" (${cat.domain}).

الكلمات المستخدمة سابقاً (يُمنع تكرارها نهائياً):
${usedWords || '(لا يوجد بعد)'}

المتطلبات الصارمة:
1. بالضبط 6 بطاقات ممتعة وقابلة للتمثيل الحركي الصامت بوضوح (حركة، احتفالية، مشهد شهير، شخصية معروفة).
2. وزّع الصعوبة بين: "سهل" (2)، "متوسط" (2)، "صعب" (2).
3. أرجع كائن JSON فقط بدون أي نص إضافي:
{
  "title": "ولا كلمة ${cat.name} — الجولة ${nextNum}",
  "cards": [
    { "word": "العبارة المطلوب تمثيلها", "hint": "تلميح تمثيلي قصير للممثل", "difficulty": "سهل" }
  ]
}`;
}

// ==================== LLM PROVIDERS (GEMINI / OPENAI) ====================
function extractJsonObject(text) {
  const cleaned = String(text || '').trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object found in model response');
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function callLLM(prompt) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (geminiKey) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json'
        }
      })
    });
    if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}: ${await res.text()}`);
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return extractJsonObject(text);
  }

  if (openaiKey) {
    const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openaiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }]
      })
    });
    if (!res.ok) throw new Error(`OpenAI API HTTP ${res.status}: ${await res.text()}`);
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || '';
    return extractJsonObject(text);
  }

  throw new Error('Missing API key! Set GEMINI_API_KEY or OPENAI_API_KEY in your environment.');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ==================== MAIN ORCHESTRATOR ====================
async function main() {
  const opts = parseArgs(process.argv);

  if (opts.syncBundle) {
    syncBundleJS();
    return;
  }

  if (opts.validate) {
    let errors = 0;
    let checked = 0;
    for (const mode of MODES) {
      for (const cat of CATEGORIES) {
        const doc = readCategoryFile(mode, cat.id);
        const seen = [];
        for (const g of doc.games) {
          checked++;
          const check = validateGame(mode, g, seen);
          if (!check.ok) {
            console.error(`❌ [${mode}] ${cat.id} (${g.id}): ${check.reason}`);
            errors++;
          } else if (mode === 'top10' && (!Array.isArray(g.forbidden_words) || g.forbidden_words.length !== 6)) {
            console.error(`❌ [top10] ${cat.id} (${g.id}): missing 6 forbidden_words`);
            errors++;
          }
          seen.push(g);
        }
      }
    }
    if (errors) {
      console.error(`\n❌ Bank validation failed with ${errors} error(s) across ${checked} games.`);
      process.exit(1);
    }
    console.log(`✅ All ${checked} games validated cleanly (including 6 non-overlapping traps 3x200 + 3x300 for every Top 10 game).`);
    return;
  }

  const targetModes = opts.mode === 'all' ? MODES : MODES.filter((m) => m === opts.mode);
  const targetCats = opts.category === 'all' ? CATEGORIES : CATEGORIES.filter((c) => c.id === opts.category);

  if (!targetModes.length || !targetCats.length) {
    console.error('❌ Invalid --mode or --category filter.');
    process.exit(1);
  }

  console.log(`\n🎮 Top 10 Platform Batch Question Generator (Target: ${opts.target} games/category)`);
  console.log('-----------------------------------------------------------------------');

  let totalMissing = 0;
  for (const mode of targetModes) {
    for (const cat of targetCats) {
      const doc = readCategoryFile(mode, cat.id);
      const missing = Math.max(0, opts.target - doc.games.length);
      totalMissing += missing;
      if (opts.dryRun) {
        console.log(`  [${mode.padEnd(9)}] ${cat.id.padEnd(15)} : ${String(doc.games.length).padStart(2)} / ${opts.target} (missing ${missing})`);
      }
    }
  }

  if (opts.dryRun) {
    console.log('-----------------------------------------------------------------------');
    console.log(`📊 Total remaining games to generate: ${totalMissing}`);
    return;
  }

  if (!process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY) {
    console.error('❌ Please set GEMINI_API_KEY or OPENAI_API_KEY before running generation.');
    console.error('   Tip: Run with --dry-run to inspect inventory, or --sync-bundle to refresh data/bundle.js.');
    process.exit(1);
  }

  const shortPrefix = { top10: 't10', seen_jeem: 'sj', charades: 'ch' };

  for (const mode of targetModes) {
    for (const cat of targetCats) {
      const doc = readCategoryFile(mode, cat.id);
      doc.targetGames = opts.target;

      while (doc.games.length < opts.target) {
        const nextNum = doc.games.length + 1;
        console.log(`⏳ Generating [${mode}] ${cat.id} — game ${nextNum}/${opts.target}...`);

        let accepted = null;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const prompt = buildPrompt(mode, cat, nextNum, doc.games);
            const generated = await callLLM(prompt);
            generated.id = `${cat.id}-${shortPrefix[mode]}-${nextNum}`;

            const check = validateGame(mode, generated, doc.games);
            if (!check.ok) {
              console.warn(`   ⚠️ Attempt ${attempt} rejected: ${check.reason}`);
              await sleep(opts.delayMs);
              continue;
            }
            accepted = generated;
            break;
          } catch (err) {
            console.warn(`   ⚠️ Attempt ${attempt} error: ${err.message}`);
            await sleep(opts.delayMs * attempt);
          }
        }

        if (!accepted) {
          console.error(`❌ Skipping [${mode}] ${cat.id} game ${nextNum} after 3 failed attempts.`);
          break;
        }

        doc.games.push(accepted);
        writeCategoryFile(mode, cat.id, doc);
        console.log(`   ✅ Saved [${mode}] ${cat.id} #${nextNum}: ${accepted.title}`);
        await sleep(opts.delayMs);
      }
    }
  }

  syncBundleJS();
  console.log('\n🎉 Batch generation complete!');
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
