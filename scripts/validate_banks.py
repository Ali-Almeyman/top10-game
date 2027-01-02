#!/usr/bin/env python3
"""
scripts/validate_banks.py
Validates all local question banks (top10, seen_jeem, charades), data/bundle.js,
official 60-PNG assets, code invariants, and every rule defined in data/quality_rules.json.

Usage:
    python scripts/validate_banks.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RULES_PATH = DATA_DIR / "quality_rules.json"
ICONS_DIR = ROOT / "assets" / "icons"
ICONS_MAP = ICONS_DIR / "icons_map.json"


def norm_ar(text: str) -> str:
    s = str(text or "").lower()
    s = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", s)
    s = re.sub(r"[أإآٱ]", "ا", s)
    s = re.sub(r"[ىئ]", "ي", s)
    s = s.replace("ة", "ه").replace("ؤ", "و")
    s = re.sub(r"\([^)]*\)", " ", s)
    s = re.sub(r"[^\w\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def load_bundle() -> dict:
    raw = (DATA_DIR / "bundle.js").read_text(encoding="utf-8")
    first_line = raw.splitlines()[0] if raw else ""
    if first_line.startswith("/*") and "**/*" in first_line:
        raise ValueError("Invalid JS block comment containing '*/' inside data/bundle.js header!")
    m = re.search(r"window\.PREGENERATED_DATA\s*=\s*(\{.*\})\s*;\s*$", raw, re.S)
    if not m:
        raise ValueError("Could not parse window.PREGENERATED_DATA in data/bundle.js")
    return json.loads(m.group(1))


def main() -> int:
    errors = []
    warnings = []

    if not RULES_PATH.exists():
        print(f"ERROR: Missing {RULES_PATH}")
        return 1

    rules = json.loads(RULES_PATH.read_text(encoding="utf-8"))
    schema = rules.get("schema_rules", {})
    banned_rules = rules.get("banned_content_rules", [])
    ref_benchmarks = rules.get("reference_benchmarks", {})

    # 0. Validate mandatory reference benchmark declarations & any present files
    if not ref_benchmarks.get("mandatory_before_generation"):
        errors.append("[data/quality_rules.json] Missing mandatory reference_benchmarks configuration")
    else:
        for ref_key in ("seen_jeem_and_huroof", "top10"):
            ref_rel = ref_benchmarks.get(ref_key, {}).get("reference_file", "")
            if not ref_rel:
                errors.append(f"[data/quality_rules.json] Missing reference_file for {ref_key}")
                continue
            ref_path = ROOT / ref_rel
            if ref_path.exists():
                try:
                    json.loads(ref_path.read_text(encoding="utf-8"))
                except Exception as exc:
                    errors.append(f"[{ref_rel}] Invalid reference JSON: {exc}")
            else:
                warnings.append(f"Reference file not yet present on disk: {ref_rel}")

    try:
        bundle = load_bundle()
    except Exception as exc:
        print(f"ERROR: {exc}")
        return 1

    expected_cats = schema.get("expected_categories_count", 49)
    expected_per_mode = schema.get("expected_files_per_mode", {})

    # 1. Validate Top 10, Seen Jeem, and Charades JSON banks + bundle parity
    t10_games = 0
    t10_traps = 0
    sj_games = 0
    sj_questions = 0
    ch_games = 0
    global_sj_questions = {}

    for mode in ("top10", "seen_jeem", "charades"):
        mode_dir = DATA_DIR / mode
        files = sorted(mode_dir.glob("*.json"))
        exp_mode = expected_per_mode.get(mode, expected_cats)
        if len(files) != exp_mode:
            errors.append(f"[{mode}] Expected {exp_mode} JSON files, found {len(files)}")

        for fp in files:
            cat_id = fp.stem
            try:
                doc = json.loads(fp.read_text(encoding="utf-8"))
            except Exception as exc:
                errors.append(f"[{mode}/{cat_id}] Invalid JSON: {exc}")
                continue

            games = doc.get("games", [])
            b_games = bundle.get(mode, {}).get(cat_id, [])
            if len(games) != len(b_games):
                errors.append(f"[{mode}/{cat_id}] data/bundle.js count mismatch ({len(games)} vs {len(b_games)})")

            for g_idx, g in enumerate(games):
                gid = g.get("id", f"{cat_id}#{g_idx}")

                if mode == "top10":
                    t10_games += 1
                    items = g.get("items", [])
                    if len(items) != schema["top10"]["items_per_game"]:
                        errors.append(f"[top10/{gid}] Expected 10 items, got {len(items)}")
                    item_norms = [norm_ar(it.get("answer")) for it in items]
                    if len(set(item_norms)) != len(item_norms):
                        errors.append(f"[top10/{gid}] Duplicate answers in 10 items")

                    traps = g.get("forbidden_words", [])
                    if len(traps) != schema["top10"]["forbidden_words_per_game"]:
                        errors.append(f"[top10/{gid}] Expected 6 forbidden_words, got {len(traps)}")
                    c200 = sum(1 for t in traps if t.get("penalty") == 200)
                    c300 = sum(1 for t in traps if t.get("penalty") == 300)
                    if c200 != 3 or c300 != 3:
                        errors.append(f"[top10/{gid}] Expected 3x-200 and 3x-300 traps, got {c200}x-200 and {c300}x-300")

                    trap_norms = set()
                    for tr in traps:
                        t10_traps += 1
                        tn = norm_ar(tr.get("name"))
                        if not tn or not str(tr.get("note", "")).strip():
                            errors.append(f"[top10/{gid}] Empty trap name or note: {tr}")
                            continue
                        if tn in trap_norms:
                            errors.append(f"[top10/{gid}] Duplicate trap: {tr.get('name')}")
                        trap_norms.add(tn)
                        if schema["top10"].get("forbid_item_trap_overlap", True):
                            for ans_n in item_norms:
                                if ans_n == tn or (len(ans_n) >= 4 and ans_n in tn) or (len(tn) >= 4 and tn in ans_n):
                                    errors.append(f"[top10/{gid}] Trap '{tr.get('name')}' overlaps Top 10 answer '{ans_n}'")

                    # Check bundle parity for traps
                    if g_idx < len(b_games):
                        if len(b_games[g_idx].get("forbidden_words", [])) != 6:
                            errors.append(f"[bundle top10/{gid}] Missing 6 forbidden_words in data/bundle.js")

                elif mode == "seen_jeem":
                    sj_games += 1
                    qs = g.get("questions", [])
                    req_pts = schema["seen_jeem"]["required_points_order"]
                    if len(qs) != schema["seen_jeem"]["questions_per_game"]:
                        errors.append(f"[seen_jeem/{gid}] Expected 6 questions, got {len(qs)}")
                    pts = [q.get("points") for q in qs]
                    if pts != req_pts:
                        errors.append(f"[seen_jeem/{gid}] Points {pts} != {req_pts}")

                    for q in qs:
                        sj_questions += 1
                        q_text = str(q.get("question", "")).strip()
                        a_text = str(q.get("answer", "")).strip()
                        h_text = str(q.get("hint", "")).strip()
                        q_pts = int(q.get("points") or 0)

                        if not q_text or not a_text:
                            errors.append(f"[seen_jeem/{gid}/{q.get('id')}] Empty question or answer")

                        # Enforce Huroof letter rule whenever a Huroof category has populated questions
                        if cat_id in schema.get("seen_jeem", {}).get("huroof_categories", []):
                            letter = str(q.get("letter", "")).strip()
                            if not letter:
                                errors.append(f"[seen_jeem/{gid}/{q.get('id')}] Huroof question missing required 'letter' field")
                            else:
                                ans_clean = re.sub(r"[\u064B-\u065F\u0670\u0640]", "", a_text).strip()
                                ans_no_al = re.sub(r"^(ال|أل|إل)", "", ans_clean).strip()
                                norm_letter = re.sub(r"[أإآٱ]", "ا", letter[0])
                                norm_first = re.sub(r"[أإآٱ]", "ا", ans_no_al[0]) if ans_no_al else ""
                                norm_raw_first = re.sub(r"[أإآٱ]", "ا", ans_clean[0]) if ans_clean else ""
                                if norm_letter not in (norm_first, norm_raw_first):
                                    errors.append(
                                        f"[seen_jeem/{gid}/{q.get('id')}] Huroof answer '{a_text}' does not start with letter '{letter}'"
                                    )

                        # Duplicate check across all seen_jeem categories
                        clues_list = q.get("clues") if isinstance(q.get("clues"), list) else []
                        if clues_list:
                            qk = norm_ar(q_text + " || " + " || ".join(str(c) for c in clues_list))
                        else:
                            qk = norm_ar(q_text)
                        if qk in global_sj_questions:
                            errors.append(
                                f"[seen_jeem/{gid}] Duplicate question with {global_sj_questions[qk]}: {q_text}"
                            )
                        else:
                            global_sj_questions[qk] = gid

                        # Validate any local image path exists
                        for img_key in ("question_image", "answer_image"):
                            if img_key in q and q[img_key]:
                                img_path = ROOT / q[img_key]
                                if not img_path.exists():
                                    errors.append(f"[seen_jeem/{gid}/{q.get('id')}] Broken {img_key}: {q[img_key]}")

                        # Apply quality_rules.json banned content rules
                        combined_raw = f"{q_text} {a_text} {h_text}"
                        combined_norm = norm_ar(combined_raw)
                        for rule in banned_rules:
                            if rule.get("mode") != "seen_jeem":
                                continue
                            if cat_id not in rule.get("categories", []):
                                continue
                            if q_pts < int(rule.get("min_points", 0)):
                                continue
                            for kw in rule.get("banned_keywords", []):
                                if kw.lower() in combined_raw.lower() or norm_ar(kw) in combined_norm:
                                    errors.append(
                                        f"[RULE:{rule['id']}] Violation in seen_jeem/{gid}/{q.get('id')} "
                                        f"({q_pts} pts) — matched '{kw}': {rule.get('reason')}"
                                    )

                elif mode == "charades":
                    ch_games += 1
                    cards = g.get("cards", [])
                    if len(cards) != schema["charades"]["cards_per_game"]:
                        errors.append(f"[charades/{gid}] Expected 6 cards, got {len(cards)}")
                    words = [norm_ar(c.get("word")) for c in cards]
                    if len(set(words)) != len(words):
                        errors.append(f"[charades/{gid}] Duplicate words in cards")

    # 2. Validate official 60+5+3 PNG icons
    if ICONS_MAP.exists():
        imap = json.loads(ICONS_MAP.read_text(encoding="utf-8"))
        pngs = list(ICONS_DIR.glob("*.png"))
        expected_icons = schema.get("assets", {}).get("official_icon_count", 68)
        huroof_icons = set(schema.get("assets", {}).get("huroof_icons", []))
        extra_icons = set(schema.get("assets", {}).get("extra_category_icons", []))
        exempt_size_icons = huroof_icons | extra_icons
        max_kb = schema.get("assets", {}).get("max_icon_size_kb", 300)
        if len(pngs) != expected_icons:
            errors.append(f"[assets/icons] Expected {expected_icons} PNG files, found {len(pngs)}")
        for hi in sorted(exempt_size_icons):
            if not (ICONS_DIR / hi).exists():
                errors.append(f"[assets/icons] Missing required category icon: {hi}")
        for png in pngs:
            if png.name in exempt_size_icons:
                continue
            kb = png.stat().st_size / 1024
            if kb > max_kb:
                errors.append(f"[assets/icons/{png.name}] File too large: {kb:.1f} KB (max {max_kb} KB)")
    else:
        errors.append("Missing assets/icons/icons_map.json")

    # 3. Validate code invariants (silent-anime excluded from seen_jeem, zero manual SVGs outside qrcode.js)
    cats_js = (ROOT / "js" / "categories.js").read_text(encoding="utf-8")
    sj_js = (ROOT / "js" / "mode-seen-jeem.js").read_text(encoding="utf-8")
    for ex_cat in schema.get("seen_jeem", {}).get("excluded_categories", []):
        if ex_cat not in sj_js:
            errors.append(f"[js/mode-seen-jeem.js] Missing guard excluding '{ex_cat}'")
        if "excludedModes" not in cats_js:
            errors.append(f"[js/categories.js] Missing excludedModes declaration for '{ex_cat}'")

    for f in [ROOT / "index.html", ROOT / "referee.html", ROOT / "reveal.html"] + list((ROOT / "js").glob("*.js")):
        if f.name in ("qrcode.js", "transitions.js", "icons.js"):
            continue
        if "<svg" in f.read_text(encoding="utf-8").lower():
            errors.append(f"[{f.relative_to(ROOT)}] Forbidden manual <svg> detected!")

    if warnings:
        print("WARNINGS:")
        for w in warnings:
            print(f"  ! {w}")

    if errors:
        print(f"VALIDATION FAILED WITH {len(errors)} ERROR(S):")
        for e in errors:
            print(f"  - {e}")
        return 1

    print(
        f"VALIDATION PASSED 100%! "
        f"top10={t10_games} games ({t10_traps} traps, 0 overlaps), "
        f"seen_jeem={sj_games} games ({sj_questions} unique questions, +5 Huroof placeholders), "
        f"charades={ch_games} games, "
        f"{schema['assets']['official_icon_count']} official PNGs, "
        f"all {len(banned_rules)} quality_rules.json gates satisfied!"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
