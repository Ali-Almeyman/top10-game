---
description: Project architecture, UI/asset rules, 4-screen flow, and automatic GitHub push workflow for the Top 10 Estiraha party game platform.
---

# Top 10 Estiraha Platform — Workspace Rules

Always follow these strict rules when working on this repository (`https://github.com/Ali-Almeyman/top10-game.git`):

## 1. Automatic GitHub Push After Every Change
- After completing any edit, feature, or fix, **automatically** stage, commit, and push to `origin main` without waiting for the user to ask:
  1. Ensure no secrets, `.env`, or API keys are untracked/staged (protected by `.gitignore`).
  2. Run `git add .`, `git commit -m "<clear description>"`, and `git push`.
- Never commit `.env`, `node_modules/`, or any file containing API keys or credentials.

## 2. Official PNG Icons Only (No Hand-Drawn SVGs or Emojis for Icons)
- Always bind the complete official 60-PNG pack from `assets/icons/` strictly following `assets/icons/icons_map.json` using `<img src="assets/icons/..." style="object-fit: contain">` without modifying or replacing the image files:
  - **Main Mode Cards (3 HD PNGs):** `mode_top10.png`, `mode_qa.png`, `mode_charades.png`
  - **Section Headers & Jump Bar (8 PNGs):** `section_saudi.png`, `section_islamic.png`, `section_football.png`, `section_other_sports.png`, `section_anime.png`, `section_movies_series.png`, `section_geography.png`, `section_games_general.png`
  - **All 49 Categories:** Mapped 1:1 to `assets/icons/icons_map.json` (including `ولا كلمة أنمي` -> `charades.png`).
- **Never** draw manual `<svg>` icons or substitute emojis for sections, categories, or main mode cards (the only allowed SVG in the codebase is the programmatic scannable QR code rendered by `js/qrcode.js`).

## 3. Strict 4-Screen Flow & Team Scorecard Visibility
- **Team scorecards (`#headerTeams` — Red & Blue teams) MUST NEVER appear on Screen 1, Screen 2, or Screen 3.** They must be visible **only inside Screen 4 (`#gameView`)** during actual gameplay.
- Maintain the 4-screen user flow:
  1. **Screen 1 (`#homeView`):** Landing screen with the 3 large mode cards (`توب 10`, `سؤال وجواب`, `ولا كلمة`).
  2. **Screen 2 (`#lobbyView`):** 8 collapsible sections (`السعودية`, `إسلاميات`, `كرة القدم`, `رياضات أخرى`, `أنمي`, `أفلام ومسلسلات`, `دول وجغرافيا`, `ألعاب وعام`), toggle selection for 6 categories (`0/6` to `6/6`), sticky selection dock, and proceed button activating at `6/6`.
  3. **Screen 3 (`#setupView`):** 6-category summary with edit button, match title, Team 1 & Team 2 names, lifelines toggles (`دبل ×2`, `حفرة الخصم`, `تلميح / اتصال بصديق`, `جاوب جوابين`), round timer, and `ابدأ اللعب ▶`.
  4. **Screen 4 (`#gameView`):** Actual 6-category match (Top 10 = 6 rounds; Seen Jeem = 6×6 = 36-question board; Charades = 6-category QR acting rounds with `reveal.html`).

## 4. Preserve Random Picker Animation
- Keep the «اختيار عشوائي» (`#randomPickBtn`) feature and its exact `.random-highlight` slot-machine tick animation intact. It must randomly fill remaining slots up to 6 categories (or re-roll all 6 if already full) without breaking or removing the animation.

## 5. Visual Identity, Storage & Local Question Banks
- Preserve the Arabic RTL Neo-Brutalist identity: warm cream (`#F8F5EA`), outer teal (`#2D9481`), deep emerald ink (`#11372F`) thick borders and solid offset shadows, and active gold (`#F5B731`).
- Keep email-only sign-in storing played game history permanently under `localStorage` key `played_games_${email}` without ever auto-resetting.
- Keep pre-generated local JSON question banks under `data/top10/`, `data/seen_jeem/`, and `data/charades/`, synced with `data/bundle.js` (for `file://` fallback) and `scripts/generate_all.js`.

## 6. Mandatory Question-Generation Reference Benchmarks (Style & Difficulty)
Before generating, editing, or expanding ANY question bank in any category, you MUST read and calibrate strictly against the two official benchmark files in `data/references/` (also codified in `data/quality_rules.json` under `reference_benchmarks`):

1. **Style & Quality Standard (Benchmark — Not Verbatim Copy):**
   - Every new question or list MUST closely match the spirit, phrasing, concise length, clever misdirection, and competitive Saudi/Gulf Estiraha atmosphere of these reference files.
   - **Strictly forbidden:** stiff textbook/school-style questions, repetitive/recycled templates, overly trivial filler, or content detached from the benchmark's playful competitive tone.
   - Treat both files as a **Style & Difficulty Benchmark**: inspire original, fresh questions and facts at the exact same standard — **never copy items verbatim** from the references unless the user explicitly asks you to.

2. **Strict Separation Between Modes:**
   - **«سؤال وجواب» (`data/seen_jeem/*.json`) & «حروف» (`data/seen_jeem/huroof*.json`) ONLY** → Consult `data/references/seen_jeem_reference.json` exclusively:
     - **200 pts:** Easy, direct, and well-known (still fun and competitive, never dry textbook trivia).
     - **400 pts:** Medium difficulty requiring solid memory or a specific detail.
     - **600 pts:** Hard, statistical, or a rare/savvy deep-cut fact.
     - **Huroof categories (`huroof*`):** MUST include a `"letter"` field, and the canonical `"answer"` MUST clearly start with that exact letter (ignoring leading definite article «الـ»).
   - **«توب 10» (`data/top10/*.json`) ONLY** → Consult `data/references/top10_reference.json` exclusively:
     - Strictly ascending difficulty & points from **100** (Rank 1 — easiest) to **1000** (Rank 10 — hardest).
     - Include smart, tempting, close-call **traps** that never overlap the 10 answers (aligning with the production `forbidden_words` schema in `data/quality_rules.json`).
     - Include common Modern Standard Arabic + Gulf/Saudi colloquial **`aliases`** on every answer to eliminate referee disputes.
