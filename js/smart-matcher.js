/**
 * smart-matcher.js
 * Local Arabic Smart Answer Matcher for Top 10 (when playing without a Referee):
 *  - Arabic normalization (strips tashkeel/tatweel, unifies Alef/Ya/Ta Marbuta/Hamza, strips definite article "ال")
 *  - Rich Synonym & Singular/Plural equivalence dictionary
 *  - Fuzzy Levenshtein similarity (0–100%)
 *  - Classifies user input cleanly into:
 *      * 'exact' (100%)            -> auto-reveal & award points
 *      * 'close' (75%–99%)         -> show % confirmation (Approve & Reveal / Reject & Switch Turn)
 *      * 'forbidden' (trap match)  -> auto-trigger trap deduction (-200 / -300) & switch turn
 *      * 'already_revealed'        -> friendly notice without penalty
 *      * 'miss' (<75%)             -> wrong guess & switch turn
 */
window.SmartMatcher = (function () {
  // Synonym & singular/plural equivalence groups (normalized Arabic/English)
  const SYNONYM_GROUPS = [
    ['حصان', 'احصنه', 'خيل', 'خيول', 'فرس', 'افراس', 'مهر'],
    ['اسفلت', 'زفت', 'قار', 'قطران'],
    ['سعوديه', 'مملكه', 'مملكه عربيه سعوديه'],
    ['امريكا', 'ولايات متحده', 'ولايات متحده امريكيه', 'اميركا', 'usa'],
    ['بريطانيا', 'مملكه متحده', 'انجلترا', 'uk'],
    ['امارات', 'دوله الامارات'],
    ['كريستيانو رونالدو', 'كرستيانو رونالدو', 'كريستيانو', 'كرستيانو', 'رونالدو', 'الدون', 'cr7'],
    ['ليونيل ميسي', 'ميسي', 'ليو ميسي', 'البرغوث'],
    ['كريم بنزيما', 'بنزيما', 'بنزيمه', 'الحكومه'],
    ['كيليان مبابي', 'مبابي', 'امبابي'],
    ['محمد صلاح', 'صلاح', 'مو صلاح', 'ابو مكه'],
    ['روبرت ليفاندوفسكي', 'ليفاندوفسكي', 'ليفاندوسكي', 'ليفا'],
    ['زلاتان ابراهيموفيتش', 'ابراهيموفيتش', 'زلاتان'],
    ['نيمار جونيور', 'نيمار'],
    ['دييغو مارادونا', 'دييغو ارماندو مارادونا', 'مارادونا'],
    ['سالم الدوسري', 'سالم', 'التورنيدو'],
    ['ماجد عبدالله', 'ماجد عبد الله'],
    ['عمر السومه', 'السومه', 'العقيد'],
    ['عبد الرزاق حمدالله', 'عبدالرزاق حمدالله', 'حمدالله', 'حمد الله'],
    ['سيرجي ميلينكوفيتش سافيتش', 'سافيتش', 'ميلينكوفيتش سافيتش'],
    ['الكسندر ميتروفيتش', 'ميتروفيتش', 'ميترو'],
    ['بافيتيمبي غوميز', 'غوميز', 'قوميز', 'جوميز'],
    ['ريال مدريد', 'الريال', 'مدريد'],
    ['برشلونه', 'البرسا', 'بارسا', 'برسا'],
    ['بايرن ميونخ', 'بايرن', 'البايرن'],
    ['اي سي ميلان', 'ايه سي ميلان', 'ميلان'],
    ['انتر ميلان', 'الانتر', 'انتر'],
    ['مانشستر يونايتد', 'مان يونايتد', 'يونايتد'],
    ['مانشستر سيتي', 'مان سيتي', 'سيتي'],
    ['ليبرون جيمس', 'ليبرون', 'ليبرون چيمس'],
    ['كريم عبد الجبار', 'كريم عبدالجبار'],
    ['مايكل جوردان', 'مايكل جوردن', 'جوردان'],
    ['كوبي براينت', 'كوبي براين', 'كوبي'],
    ['شاكيل اونيل', 'شاك', 'شاكيل'],
    ['ستيفن كاري', 'ستيف كاري', 'كاري'],
    ['مونكي دي لوفي', 'لوفي', 'لفي'],
    ['رورونوا زورو', 'زورو'],
    ['فينسموك سانجي', 'سانجي'],
    ['توني توني تشوبر', 'تشوبر', 'شوبر'],
    ['اللحيه البيضاء', 'ادوارد نيوجيت', 'وايت بيرد'],
    ['اللحيه السوداء', 'مارشال دي تيتش', 'تيتش', 'بلاك بيرد'],
    ['بيغ مام', 'بيج مام', 'شارلوت لينلين'],
    ['ناروتو اوزوماكي', 'ناروتو'],
    ['ساسكي اوتشيها', 'ساسكي'],
    ['ايتاتشي اوتشيها', 'ايتاتشي', 'اتاتشي'],
    ['اوبيتو اوتشيها', 'اوبيتو', 'توبي'],
    ['ناغاتو', 'باين', 'بين'],
    ['سون غوكو', 'غوكو', 'جوكو', 'قوكو', 'كاكاروت'],
    ['سون غوهان', 'غوهان', 'جوهان'],
    ['فيجيتا', 'فجيتا', 'بيجيتا'],
    ['ايتشيغو كوروساكي', 'ايتشيغو', 'اتشيغو'],
    ['سوسكي ايزن', 'ايزن'],
    ['كينباتشي زاراكي', 'زاراكي', 'كينباتشي'],
    ['ساتورو غوجو', 'غوجو', 'جوجو', 'قوجو'],
    ['ليفاي اكرمان', 'ليفاي'],
    ['ايرين ييغر', 'ايرين', 'ارين'],
    ['لايت ياغامي', 'لايت', 'كيرا'],
    ['كونان ايدوغاوا', 'كونان', 'سينشي كودو', 'المحقق كونان'],
    ['باتمان', 'بروس واين', 'فارس الظلام'],
    ['سوبرمان', 'كلارك كينت'],
    ['ايرون مان', 'توني ستارك', 'الرجل الحديدي'],
    ['سبايدرمان', 'بيتر باركر', 'الرجل العنكبوت'],
    ['ماينكرافت', 'ماين كرافت', 'minecraft'],
    ['غراند ثيفت اوتو 5', 'قراند 5', 'gta 5', 'gta v', 'gtav'],
    ['ريد ديد ريدمبشن 2', 'ريد ديد 2', 'rdr2'],
    ['ببجي', 'بابجي', 'pubg'],
    ['سوره', 'سور'],
    ['نبي', 'انبياء', 'رسول', 'رسل'],
    ['صحابي', 'صحابه'],
    ['هدف', 'اهداف'],
    ['بطوله', 'بطولات', 'لقب', 'القاب'],
    ['دوله', 'دول', 'بلد', 'بلدان'],
    ['عاصمه', 'عواصم'],
    ['مدينه', 'مدن'],
    ['جبل', 'جبال'],
    ['نهر', 'انهار'],
    ['بحر', 'بحار'],
    ['سياره', 'سيارات'],
    ['لعبه', 'العاب'],
    ['فيلم', 'افلام'],
    ['مسلسل', 'مسلسلات'],
    ['سيف', 'سيوف'],
    ['عملاق', 'عمالقه'],
    ['غزوه', 'غزوات'],
    ['معركه', 'معارك'],
    ['لاعب', 'لاعبين', 'لاعبون'],
    ['قائد', 'قاده'],
    ['مقاتل', 'مقاتلين', 'مقاتلون'],
    ['كتاب', 'كتب'],
    ['شجره', 'اشجار'],
    ['نجم', 'نجوم']
  ];

  // Raw Arabic normalization (preserves spaces, strips tashkeel & punctuation, unifies letters)
  function normalizeBase(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // tashkeel + tatweel
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ىئ]/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ـ/g, '')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Strip Arabic definite article "ال" (and common prefixes وال/بال/لل/كال) from individual tokens
  function stripAlToken(tok) {
    if (!tok || tok.length <= 3) return tok;
    if (/^(وال|بال|كال)/.test(tok) && tok.length >= 5) return tok.slice(3);
    if (/^لل/.test(tok) && tok.length >= 4) return tok.slice(2);
    if (/^ال/.test(tok) && tok.length >= 4) return tok.slice(2);
    return tok;
  }

  // Light Arabic plural/feminine stem reduction for single-word fallback matching
  function lightStemToken(tok) {
    let t = stripAlToken(tok);
    if (t.length >= 5 && /(ات|ون|ين)$/.test(t)) {
      t = t.slice(0, -2);
    }
    return t;
  }

  function normalizeArabic(text) {
    const base = normalizeBase(text);
    if (!base) return '';
    return base
      .split(' ')
      .map(stripAlToken)
      .filter(Boolean)
      .join(' ');
  }

  // Build canonical lookup map from SYNONYM_GROUPS
  const SYNONYM_CANONICAL = new Map();
  SYNONYM_GROUPS.forEach((group, gIdx) => {
    const canon = `SYN_${gIdx}`;
    group.forEach((term) => {
      const n1 = normalizeBase(term);
      const n2 = normalizeArabic(term);
      if (n1) SYNONYM_CANONICAL.set(n1, canon);
      if (n2) SYNONYM_CANONICAL.set(n2, canon);
    });
  });

  function canonicalizePhrase(normPhrase) {
    if (!normPhrase) return '';
    if (SYNONYM_CANONICAL.has(normPhrase)) return SYNONYM_CANONICAL.get(normPhrase);
    // Token-level canonical replacement for single/multi word synonyms (e.g. "خيل" -> same as "حصان")
    const mapped = normPhrase
      .split(' ')
      .map((tok) => SYNONYM_CANONICAL.get(tok) || SYNONYM_CANONICAL.get(lightStemToken(tok)) || tok)
      .join(' ');
    return mapped;
  }

  /** Extracts all searchable variants from a target label like "بيغ مام (شارلوت لينلين)" or "تشيلسي / بورتو" */
  function extractVariants(label) {
    const raw = String(label || '').trim();
    const variants = new Set();

    const add = (str) => {
      const n = normalizeArabic(str);
      if (n) variants.add(n);
      const b = normalizeBase(str);
      if (b) variants.add(b);
    };

    add(raw);
    // Without parentheticals
    add(raw.replace(/\([^)]*\)/g, ' '));
    // Inside parentheticals
    const parenMatches = raw.match(/\(([^)]+)\)/g) || [];
    parenMatches.forEach((m) => {
      const inner = m.slice(1, -1);
      add(inner);
      inner.split(/[/،,—\-]/).forEach((p) => add(p));
    });
    // Split multi-item answers separated by "/" or "—"
    raw.split(/[/—]/).forEach((part) => {
      add(part);
      add(part.replace(/\([^)]*\)/g, ' '));
    });
    // Strip common honorifics/prefixes ("نادي", "سورة", "منطقة", "علم", "غزوة", "عليه السلام", "رضي الله عنه")
    const strippedHonorific = raw
      .replace(/\b(نادي|سورة|منطقة|محافظة|مدينة|علم|غزوة|معركة|الإمام|الشيخ|الملك)\b/g, ' ')
      .replace(/(عليه السلام|رضي الله عنه|ﷺ)/g, ' ');
    add(strippedHonorific);
    add(strippedHonorific.replace(/\([^)]*\)/g, ' '));

    return Array.from(variants).filter((v) => v.length >= 2);
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    let prev = new Uint16Array(n + 1);
    let curr = new Uint16Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      const ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= n; j++) {
        const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      }
      const tmp = prev;
      prev = curr;
      curr = tmp;
    }
    return prev[n];
  }

  function similarityPct(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 100;
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 0;
    const dist = levenshtein(a, b);
    return Math.max(0, Math.round(((maxLen - dist) / maxLen) * 100));
  }

  /** Computes best match percentage (0..100) between normalized user input and a candidate answer/trap */
  function scoreAgainstTarget(rawInput, targetText) {
    const inputNorm = normalizeArabic(rawInput);
    const inputBase = normalizeBase(rawInput);
    if (!inputNorm || inputNorm.length < 2) return 0;

    const inputCanon = canonicalizePhrase(inputNorm);
    const inputBaseCanon = canonicalizePhrase(inputBase);
    const inputNoSpace = inputNorm.replace(/\s+/g, '');
    const variants = extractVariants(targetText);

    let best = 0;

    for (const v of variants) {
      const vCanon = canonicalizePhrase(v);

      // 1. Exact normalized or exact canonical synonym match -> 100%
      if (inputNorm === v || inputBase === v || inputCanon === vCanon || inputBaseCanon === vCanon) {
        return 100;
      }

      // 2. Spaceless exact match (e.g. "ونبيس" == "ون بيس", "حمدالله" == "حمد الله") -> 100%
      const vNoSpace = v.replace(/\s+/g, '');
      if (inputNoSpace.length >= 4 && inputNoSpace === vNoSpace) {
        return 100;
      }

      // 3. Light-stemmed single word equivalence (e.g. "سيارات" == "سيارة") -> 100%
      const inTokens = inputNorm.split(' ').filter(Boolean);
      const vTokens = v.split(' ').filter(Boolean);
      if (inTokens.length === 1 && vTokens.length === 1) {
        if (lightStemToken(inTokens[0]) === lightStemToken(vTokens[0]) && inTokens[0].length >= 4) {
          return 100;
        }
      }

      // 4. Whole-word surname / key-token exact match (e.g. typing "شيرر" for "الان شيرر" or "السومه" for "عمر السومه")
      if (inTokens.length === 1 && inTokens[0].length >= 4 && vTokens.length >= 2) {
        const inTok = inTokens[0];
        const inTokCanon = canonicalizePhrase(inTok);
        if (vTokens.some((vt) => vt === inTok || canonicalizePhrase(vt) === inTokCanon)) {
          best = Math.max(best, 92);
        }
      }

      // 5. All input tokens appear cleanly in variant tokens (e.g. "ليبرون" or "كريستيانو" in full name)
      if (inTokens.length >= 1 && vTokens.length > inTokens.length) {
        const allPresent = inTokens.every((it) =>
          vTokens.some((vt) => vt === it || (it.length >= 4 && similarityPct(it, vt) >= 85))
        );
        if (allPresent && inputNorm.length >= 4) {
          best = Math.max(best, inTokens.length >= 2 ? 95 : 88);
        }
      }

      // 6. Fuzzy Levenshtein similarity on full normalized string & spaceless string
      const simFull = similarityPct(inputNorm, v);
      const simNoSp = similarityPct(inputNoSpace, vNoSpace);
      best = Math.max(best, simFull, simNoSp);

      // 7. Fuzzy token match for single-word input against multi-word surname (typo tolerance on surnames)
      if (inTokens.length === 1 && inTokens[0].length >= 5 && vTokens.length >= 2) {
        for (const vt of vTokens) {
          if (vt.length >= 5) {
            const tSim = similarityPct(inTokens[0], vt);
            if (tSim >= 82) best = Math.max(best, Math.min(90, tSim));
          }
        }
      }
    }

    return best;
  }

  /** Scores user input against a slot's canonical answer plus all declared aliases */
  function scoreAgainstSlot(rawInput, slot) {
    let best = scoreAgainstTarget(rawInput, slot.answer);
    if (best === 100) return 100;
    const aliases = Array.isArray(slot.aliases) ? slot.aliases : [];
    for (const al of aliases) {
      const sc = scoreAgainstTarget(rawInput, al);
      if (sc > best) best = sc;
      if (best === 100) return 100;
    }
    return best;
  }

  /**
   * Evaluates a typed team answer against all 10 slots and all 6 forbidden_words.
   */
  function evaluate(rawInput, slots, forbiddenWords) {
    const clean = String(rawInput || '').trim();
    if (!clean) return { status: 'empty', score: 0 };

    // 1. Check already-revealed slots first so players aren't penalized for repeating a revealed answer
    let bestRevealed = null;
    slots.forEach((slot, idx) => {
      if (!slot.revealed) return;
      const sc = scoreAgainstSlot(clean, slot);
      if (sc >= 90 && (!bestRevealed || sc > bestRevealed.score)) {
        bestRevealed = { status: 'already_revealed', score: sc, slotIndex: idx, slot };
      }
    });

    // 2. Check uncovered Top 10 slots
    let bestOpen = null;
    slots.forEach((slot, idx) => {
      if (slot.revealed) return;
      const sc = scoreAgainstSlot(clean, slot);
      if (!bestOpen || sc > bestOpen.score) {
        bestOpen = { slotIndex: idx, slot, score: sc };
      }
    });

    // 3. Check forbidden words (traps)
    let bestTrap = null;
    (forbiddenWords || []).forEach((trap, idx) => {
      const sc = scoreAgainstTarget(clean, trap.name);
      if (!bestTrap || sc > bestTrap.score) {
        bestTrap = { trapIndex: idx, trap, score: sc, penalty: Number(trap.penalty) === 300 ? 300 : 200 };
      }
    });

    // Exact 100% match on an uncovered Top 10 slot wins immediately
    if (bestOpen && bestOpen.score === 100) {
      return { status: 'exact', score: 100, slotIndex: bestOpen.slotIndex, slot: bestOpen.slot };
    }

    // Exact or high-confidence match on a revealed slot (only if no exact open match)
    if (bestRevealed && (!bestOpen || bestRevealed.score >= bestOpen.score)) {
      return bestRevealed;
    }

    // Forbidden word check: if exact 100% trap OR trap beats open slot with >= 84% confidence
    if (bestTrap && bestTrap.score >= 84) {
      if (!bestOpen || bestTrap.score >= bestOpen.score) {
        return {
          status: 'forbidden',
          score: bestTrap.score,
          trap: bestTrap.trap,
          penalty: bestTrap.penalty
        };
      }
    }

    // Close match (75%–99%) on an uncovered Top 10 slot -> prompt host confirmation
    if (bestOpen && bestOpen.score >= 75) {
      return {
        status: 'close',
        score: bestOpen.score,
        slotIndex: bestOpen.slotIndex,
        slot: bestOpen.slot
      };
    }

    return { status: 'miss', score: bestOpen ? bestOpen.score : 0 };
  }

  return {
    normalizeArabic,
    scoreAgainstTarget,
    evaluate
  };
})();
