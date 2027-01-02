/**
 * mode-top10.js
 * Complete 6-Round Top 10 Match Engine (Screen 4):
 *  1. Mandatory Reverse Scoring System: Rank 1 = 100 pts ... Rank 10 = 1000 pts (doubled with ×2 lifeline)
 *  2. Secret Forbidden Words Trap System (6 traps per game: 3x-200 & 3x-300): Never shown on main screen;
 *     prominent red Neo-Brutalist deduction controls (-200 / -300) + shake + siren + red alert + turn switch
 *  3. Referee QR Code (`referee.html`): Dedicated pre-match QR screen before Round 1 + persistent
 *     "باركود الحكم" button in the top bar (100% static / GitHub Pages compatible)
 *  4. Smart Answer Check (`js/smart-matcher.js`) when skipping Referee (`refereeBypassed = true`):
 *     - Toggleable Smart Input Box below question banner
 *     - 100% match -> auto-reveal & points
 *     - 75%–99% match -> percentage confirmation (Approve & Reveal / Reject & Switch Turn)
 *     - Trap match -> auto-deduct (-200/-300) & switch turn without exposing hidden traps
 *     - Full Undo ("تراجع عن آخر حركة") reverting any accidental reveal/input/trap/action cleanly
 */
window.Top10Mode = (function () {
  let match = null;
  let state = null;
  let timerInterval = null;
  let trapAlertTimeout = null;

  function ico(name, size = 18) {
    return window.LammaIcons ? window.LammaIcons.svg(name, { size }) : '';
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    if (state) state.timerRunning = false;
  }

  function clearTrapAlert() {
    if (trapAlertTimeout) {
      clearTimeout(trapAlertTimeout);
      trapAlertTimeout = null;
    }
  }

  function cleanup() {
    stopTimer();
    clearTrapAlert();
    window.App.setHeaderActiveTurn(null);
    state = null;
    match = null;
  }

  /** Mandatory Reverse Scoring: Rank 1 = 100 ... Rank 10 = 1000 */
  function getSlotPoints(rank) {
    const r = Math.min(10, Math.max(1, Number(rank) || 1));
    return r * 100;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function encodeB64Url(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /** Builds a short, clean, GitHub-Pages-compatible URL for `referee.html` */
  function buildRefereeUrl() {
    if (!match) return 'referee.html';
    const builtin = window.BUILTIN_CATEGORIES || [];
    const tokens = match.rounds.map((r) => {
      const bIdx = builtin.findIndex((c) => c.id === r.category.id);
      return bIdx !== -1 ? `${bIdx}:${r.gameIndex}` : `${r.category.id}:${r.gameIndex}`;
    });

    const params = new URLSearchParams();
    params.set('g', tokens.join(','));
    if (match.forbiddenPenalty === 300) params.set('p', '300');

    const meta = {};
    if (match.title && match.title !== 'تحدي الاستراحة') meta.t = match.title.slice(0, 32);
    if (match.blueTeamName && match.blueTeamName !== 'الفريق الأزرق') meta.b = match.blueTeamName.slice(0, 24);
    if (match.redTeamName && match.redTeamName !== 'الفريق الأحمر') meta.r = match.redTeamName.slice(0, 24);
    if (Object.keys(meta).length) {
      params.set('m', encodeB64Url(meta));
    }

    const settings = window.StorageService.getSettings();
    const customBase = (settings.qrBaseUrl || '').trim();
    if (customBase) {
      const normalized = customBase.endsWith('/') ? customBase : customBase + '/';
      return `${normalized}referee.html?${params.toString()}`;
    }

    try {
      return new URL(`referee.html?${params.toString()}`, window.location.href).href;
    } catch (_) {
      return `referee.html?${params.toString()}`;
    }
  }

  async function startMatch(matchConfig) {
    cleanup();
    const cats = (matchConfig.categoryIds || [])
      .map((id) => window.DataLoader.getCategoryById(id))
      .filter(Boolean);

    if (!cats.length) {
      window.App.toast('لا توجد فئات صالحة لبدء المباراة.');
      return;
    }

    const rounds = [];
    for (const cat of cats) {
      const picked = await window.DataLoader.pickNextUnplayedGame('top10', cat.id);
      if (!picked.games.length) continue;
      rounds.push({
        category: cat,
        games: picked.games,
        gameIndex: picked.index,
        game: picked.game,
        completed: false,
        bluePts: 0,
        redPts: 0
      });
    }

    if (!rounds.length) {
      window.App.toast('لا توجد جولات توب 10 متوفرة للفئات المختارة.');
      return;
    }

    const settings = window.StorageService.getSettings();
    const enabled = matchConfig.enabledLifelines || { double: true, pit: true, call: true, two_answers: true };
    match = {
      title: matchConfig.matchTitle || 'تحدي الاستراحة',
      blueTeamName: matchConfig.blueTeamName || settings.blueTeamName || 'الفريق الأزرق',
      redTeamName: matchConfig.redTeamName || settings.redTeamName || 'الفريق الأحمر',
      roundTimerSec: matchConfig.roundTimerSec || 60,
      forbiddenPenalty: matchConfig.forbiddenPenalty === 300 ? 300 : 200,
      allowNegativeScore: !!matchConfig.allowNegativeScore,
      enabledLifelines: enabled,
      rounds,
      currentRoundIdx: 0,
      lifelines: {
        blue: { ...enabled },
        red: { ...enabled }
      },
      armedLifeline: null,
      refereeBypassed: false,
      showSmartBox: false
    };

    window.App.showGameView();
    window.App.setHeaderActiveTurn(null);
    renderRefereePreMatchScreen();
  }

  /** Pre-Match Referee QR Screen shown BEFORE Round 1 starts */
  function renderRefereePreMatchScreen() {
    const root = document.getElementById('gameView');
    if (!root || !match) return;

    const settings = window.StorageService.getSettings();
    const refUrl = buildRefereeUrl();
    let qrSVG = '';
    try {
      qrSVG = window.LocalQRCode.renderSVG(refUrl, { fg: '#11372F', bg: '#FFFFFF', margin: 3 });
    } catch (_) {
      qrSVG = `<div style="padding:18px;font-weight:800;color:#B42318;">تعذر توليد الباركود</div>`;
    }

    const roundsChips = match.rounds
      .map(
        (r, i) => `
          <span class="arena-cat-chip" style="font-size:0.84rem;">
            ${window.App.renderCatIconHTML(r.category, 'dock')}
            <span>ج${i + 1}: ${r.category.name}</span>
          </span>
        `
      )
      .join('');

    root.innerHTML = `
      <div class="arena-topbar">
        <div class="arena-topbar-group">
          <button class="nb-btn nb-btn-cream nb-btn-sm" id="refPreBackBtn" type="button">→ العودة لإعداد اللعبة</button>
          <span class="arena-cat-chip">${ico('trophy', 17)} ${match.title} — تجهيز الحكم</span>
        </div>
        <span class="played-pill" style="background:#FFF3CC;border:2px solid #11372F;">
          النقاط العكسية: 100 → 1000 • الفخاخ: -200 / -300
        </span>
      </div>

      <section class="referee-qr-stage">
        <span class="top10-q-tag" style="font-size:0.9rem;padding:4px 16px;">${ico('gavel', 17)} باركود الحكم السري — توب 10</span>
        <h2 style="font-size:1.55rem;font-weight:900;color:#11372F;">امسح الباركود بجوال الحكم قبل بدء الجولة الأولى</h2>
        <p style="font-size:0.94rem;font-weight:700;color:#2B534A;max-width:560px;line-height:1.6;">
          يفتح الباركود صفحة <code>referee.html</code> على جوال الحكم فقط، وتعرض له الإجابات الـ 10 الصحيحة (100 إلى 1000) و<strong>الكلمات المحظورة الست (3 فخاخ -200 و3 فخاخ ثقيلة -300)</strong> لجميع الجولات!
          <br>وإذا اخترت <strong>«تخطي»</strong>، سيتفعّل تلقائياً صندوق <strong>«${ico('quill', 15)} الكتابة الذكية»</strong> للتحقق التلقائي من الإجابات والفخاخ!
        </p>

        <div class="qr-frame">${qrSVG}</div>

        <div class="referee-rounds-preview">${roundsChips}</div>

        <div class="referee-actions-row">
          <button type="button" class="setup-start-btn" id="refStartRound1Btn" style="font-size:1.15rem;padding:13px 20px;">
            مسح الحكم الباركود — ابدأ الجولة الأولى ${ico('play', 16)}
          </button>
          <button type="button" class="nb-btn nb-btn-cream" id="refSkipBtn">
            تخطي (اللعب بدون حكم — تفعيل الكتابة الذكية ${ico('quill', 16)})
          </button>
          <a class="nb-btn nb-btn-teal nb-btn-sm" href="${refUrl}" target="_blank" rel="noopener">
            ${ico('link', 15)} فتح صفحة الحكم للمعاينة (referee.html) ↗
          </a>
          <div class="lan-url-row" style="margin-top:4px;">
            <input type="text" class="lan-url-input" id="refLanBaseInput" value="${settings.qrBaseUrl || ''}" placeholder="اختياري للواي فاي المحلي: http://192.168.1.5:8765" />
            <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="refSaveLanBtn">تحديث QR</button>
          </div>
        </div>
      </section>
    `;

    root.querySelector('#refPreBackBtn')?.addEventListener('click', () => {
      cleanup();
      window.App.showSetupView();
    });
    // Standard Referee QR flow — UNCHANGED!
    root.querySelector('#refStartRound1Btn')?.addEventListener('click', () => {
      match.refereeBypassed = false;
      match.showSmartBox = false;
      window.SoundFX.win();
      loadRound(0);
    });
    // Bypass Referee -> enable Smart Answer Check automatically!
    root.querySelector('#refSkipBtn')?.addEventListener('click', () => {
      match.refereeBypassed = true;
      match.showSmartBox = true;
      window.SoundFX.click();
      window.App.toast('تم تفعيل «الكتابة الذكية» تلقائياً للعب بدون حكم!', 'quill');
      loadRound(0);
    });
    root.querySelector('#refSaveLanBtn')?.addEventListener('click', () => {
      const val = root.querySelector('#refLanBaseInput')?.value.trim() || '';
      window.StorageService.saveSettings({ qrBaseUrl: val });
      window.SoundFX.click();
      window.App.toast(val ? 'تم تحديث رابط باركود الحكم' : 'تم الرجوع للرابط الافتراضي', 'checkCircle');
      renderRefereePreMatchScreen();
    });
  }

  /** Re-open Referee QR Code modal anytime mid-match */
  function openRefereeQrModal() {
    if (!match) return;
    const settings = window.StorageService.getSettings();
    const refUrl = buildRefereeUrl();
    let qrSVG = '';
    try {
      qrSVG = window.LocalQRCode.renderSVG(refUrl, { fg: '#11372F', bg: '#FFFFFF', margin: 3 });
    } catch (_) {
      qrSVG = `<div style="padding:18px;font-weight:800;color:#B42318;">تعذر توليد الباركود</div>`;
    }

    window.Modals.open({
      title: `${ico('mobile', 19)} باركود الحكم السري (referee.html)`,
      bodyHTML: `
        <div class="info-box" style="text-align:center;">
          يمسح الحكم هذا الباركود لإعادة فتح قائمة الإجابات الـ 10 والفخاخ (-200 / -300) لجولات هذه المباراة الـ ${match.rounds.length}.
        </div>
        <div style="display:flex;justify-content:center;">
          <div class="qr-frame">${qrSVG}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <a class="nb-btn nb-btn-teal nb-btn-sm" href="${refUrl}" target="_blank" rel="noopener">
            ${ico('link', 15)} فتح صفحة الحكم مباشرة (referee.html) ↗
          </a>
          <div class="lan-url-row">
            <input type="text" class="lan-url-input" id="modalRefLanInput" value="${settings.qrBaseUrl || ''}" placeholder="اختياري للواي فاي: http://192.168.1.5:8765" />
            <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="modalRefLanSave">تحديث QR</button>
          </div>
        </div>
      `,
      footerHTML: `<button type="button" class="nb-btn nb-btn-gold" id="closeRefModalBtn">العودة للمباراة</button>`,
      onMount(dialog) {
        dialog.querySelector('#closeRefModalBtn')?.addEventListener('click', window.Modals.close);
        dialog.querySelector('#modalRefLanSave')?.addEventListener('click', () => {
          const val = dialog.querySelector('#modalRefLanInput')?.value.trim() || '';
          window.StorageService.saveSettings({ qrBaseUrl: val });
          window.SoundFX.click();
          window.Modals.close();
          openRefereeQrModal();
        });
      }
    });
  }

  // ==================== UNDO SNAPSHOT SYSTEM ====================
  function pushUndoSnapshot(label) {
    if (!state || !match) return;
    state.undoStack.push({
      label,
      slots: state.slots.map((s) => ({ ...s })),
      scores: { ...window.StorageService.getScores() },
      activeTurn: state.activeTurn,
      strikes: state.strikes,
      trapDeltaBlue: state.trapDeltaBlue,
      trapDeltaRed: state.trapDeltaRed,
      lifelines: {
        blue: { ...match.lifelines.blue },
        red: { ...match.lifelines.red }
      },
      armedLifeline: match.armedLifeline ? { ...match.armedLifeline } : null
    });
    if (state.undoStack.length > 25) state.undoStack.shift();
  }

  function undoLastAction() {
    if (!state || !match || !state.undoStack.length) return;
    const snap = state.undoStack.pop();
    state.slots = snap.slots;
    state.activeTurn = snap.activeTurn;
    state.strikes = snap.strikes;
    state.trapDeltaBlue = snap.trapDeltaBlue;
    state.trapDeltaRed = snap.trapDeltaRed;
    state.pendingCloseMatch = null;
    state.trapBannerText = '';
    state.finished = false;
    match.lifelines = snap.lifelines;
    match.armedLifeline = snap.armedLifeline;

    window.StorageService.saveScores(snap.scores);
    window.App.refreshScoreboard();
    window.App.setHeaderActiveTurn(state.activeTurn);
    window.SoundFX.click();
    window.App.toast(`تم التراجع عن: ${snap.label}`, 'back');
    render();
  }

  async function loadRound(roundIdx) {
    stopTimer();
    clearTrapAlert();
    if (!match || !match.rounds[roundIdx]) return;
    match.currentRoundIdx = roundIdx;
    const rInfo = match.rounds[roundIdx];

    state = {
      category: rInfo.category,
      games: rInfo.games,
      gameIndex: rInfo.gameIndex,
      game: rInfo.game,
      activeTurn: roundIdx % 2 === 0 ? 'blue' : 'red',
      strikes: 0,
      maxStrikes: 3,
      trapDeltaBlue: 0,
      trapDeltaRed: 0,
      trapBannerText: '',
      pendingCloseMatch: null, // { input, score, slotIndex, slot }
      smartInputValue: '',
      undoStack: [],
      timeLeft: match.roundTimerSec,
      initialTime: match.roundTimerSec,
      timerRunning: false,
      finished: false,
      slots: (rInfo.game.items || []).slice(0, 10).map((item, i) => {
        const rank = item.rank || i + 1;
        return {
          rank,
          answer: item.answer,
          aliases: Array.isArray(item.aliases) ? item.aliases : [],
          stat: item.stat || '',
          points: getSlotPoints(rank),
          revealed: false,
          owner: null,
          awardedPoints: 0
        };
      })
    };

    window.App.showGameView();
    window.App.setHeaderActiveTurn(state.activeTurn);
    render();
  }

  function getRoundTotals() {
    let blue = state.trapDeltaBlue || 0;
    let red = state.trapDeltaRed || 0;
    let revealedCount = 0;
    for (const slot of state.slots) {
      if (slot.revealed) {
        revealedCount++;
        if (slot.owner === 'blue') blue += slot.awardedPoints || slot.points;
        if (slot.owner === 'red') red += slot.awardedPoints || slot.points;
      }
    }
    return { blue, red, revealedCount };
  }

  function armLifeline(team, type) {
    if (!match || !state || state.finished) return;
    if (!match.lifelines[team][type]) return;

    const settings = window.StorageService.getSettings();
    const tName = team === 'blue' ? settings.blueTeamName : settings.redTeamName;

    if (type === 'call') {
      match.lifelines[team].call = false;
      state.timeLeft += 30;
      window.SoundFX.lifeline();
      window.App.toast(`استخدم ${tName} «اتصال بصديق / تلميح» (+30 ثانية)!`, 'phone');
      render();
      return;
    }

    if (match.armedLifeline && match.armedLifeline.team === team && match.armedLifeline.type === type) {
      match.armedLifeline = null;
    } else {
      match.armedLifeline = { team, type };
      window.SoundFX.lifeline();
      const meta = window.LIFELINE_CATALOG.find((x) => x.id === type);
      window.App.toast(`تم تجهيز «${meta?.name || type}» لـ ${tName}!`, meta?.iconKey || 'bolt');
    }
    render();
  }

  function toggleTimer() {
    if (!state || state.finished) return;
    if (state.timerRunning) {
      stopTimer();
      renderTimerOnly();
      return;
    }
    if (state.timeLeft <= 0) state.timeLeft = state.initialTime;
    state.timerRunning = true;
    window.SoundFX.click();
    timerInterval = setInterval(() => {
      if (!state) return stopTimer();
      state.timeLeft -= 1;
      if (state.timeLeft <= 10 && state.timeLeft > 0) window.SoundFX.tick();
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        stopTimer();
        window.SoundFX.timeout();
        window.App.toast('انتهى وقت الدور! تحوّل الدور للفريق المنافس', 'alarm');
        state.activeTurn = state.activeTurn === 'blue' ? 'red' : 'blue';
        state.strikes = 0;
        window.App.setHeaderActiveTurn(state.activeTurn);
        render();
        return;
      }
      renderTimerOnly();
    }, 1000);
    renderTimerOnly();
  }

  function resetTimer() {
    if (!state) return;
    stopTimer();
    state.timeLeft = state.initialTime;
    window.SoundFX.click();
    renderTimerOnly();
  }

  function revealSlot(slotIndex, shouldFocusSmart = false) {
    if (!state || state.finished) return;
    const slot = state.slots[slotIndex];
    if (!slot || slot.revealed) return;

    pushUndoSnapshot(`كشف المركز #${slot.rank} (${slot.answer})`);
    state.pendingCloseMatch = null;

    const team = state.activeTurn;
    const armed = match.armedLifeline;
    let pts = slot.points;

    if (armed && armed.team === team && armed.type === 'double') {
      pts = slot.points * 2;
      match.lifelines[team].double = false;
      match.armedLifeline = null;
      window.App.toast(`دبل ×2! المركز #${slot.rank} احتُسب بـ +${pts} نقطة!`, 'bolt');
    } else if (armed && armed.team === team && armed.type === 'pit') {
      match.lifelines[team].pit = false;
      match.armedLifeline = null;
      const opp = team === 'blue' ? 'red' : 'blue';
      const pen = Math.round(slot.points / 2);
      const beforeOpp = window.StorageService.getScores()[opp];
      const afterOpp = window.StorageService.addScore(opp, -pen);
      const actualOppDelta = afterOpp[opp] - beforeOpp;
      if (opp === 'blue') state.trapDeltaBlue += actualOppDelta;
      else state.trapDeltaRed += actualOppDelta;
      window.App.toast(`حفرة ناجحة! خُصم ${Math.abs(actualOppDelta)} نقطة من المنافس!`, 'pit');
    } else if (armed && armed.team === team && armed.type === 'two_answers') {
      match.lifelines[team].two_answers = false;
      match.armedLifeline = null;
    }

    slot.revealed = true;
    slot.owner = team;
    slot.awardedPoints = pts;
    window.StorageService.addScore(team, pts);
    window.App.refreshScoreboard();
    window.SoundFX.reveal();

    const settings = window.StorageService.getSettings();
    const tName = team === 'blue' ? settings.blueTeamName : settings.redTeamName;
    if (!armed) {
      window.App.toast(`#${slot.rank} ${slot.answer} — +${pts} نقطة لـ ${tName}`, 'checkCircle');
    }

    state.strikes = 0;
    state.activeTurn = team === 'blue' ? 'red' : 'blue';
    window.App.setHeaderActiveTurn(state.activeTurn);

    const { revealedCount } = getRoundTotals();
    render(shouldFocusSmart);

    if (revealedCount === state.slots.length) {
      setTimeout(() => finishRound(), 450);
    }
  }

  function reassignSlotOwner(slotIndex, newOwner) {
    if (!state || state.finished) return;
    const slot = state.slots[slotIndex];
    if (!slot || !slot.revealed || slot.owner === newOwner) return;

    pushUndoSnapshot(`تبديل صاحب المركز #${slot.rank}`);
    const pts = slot.awardedPoints || slot.points;
    if (slot.owner === 'blue') window.StorageService.addScore('blue', -pts);
    if (slot.owner === 'red') window.StorageService.addScore('red', -pts);

    slot.owner = newOwner;
    if (newOwner === 'blue') window.StorageService.addScore('blue', pts);
    if (newOwner === 'red') window.StorageService.addScore('red', pts);

    window.App.refreshScoreboard();
    window.SoundFX.click();
    render();
  }

  /** Secret Forbidden Word Trap Trigger (-200 or -300 pts) */
  function triggerForbiddenTrap(penalty, shouldFocusSmart = false) {
    if (!state || state.finished) return;
    const amount = Number(penalty) === 300 ? 300 : 200;
    pushUndoSnapshot(`خصم كلمة محظورة (-${amount})`);
    state.pendingCloseMatch = null;

    const team = state.activeTurn;
    const settings = window.StorageService.getSettings();
    const teamName = team === 'blue' ? settings.blueTeamName : settings.redTeamName;

    if (match.armedLifeline && match.armedLifeline.team === team) {
      match.armedLifeline = null;
    }

    const before = window.StorageService.getScores()[team];
    const afterScores = window.StorageService.addScore(team, -amount);
    const actualDelta = afterScores[team] - before;

    if (team === 'blue') state.trapDeltaBlue += actualDelta;
    else state.trapDeltaRed += actualDelta;

    window.App.refreshScoreboard();
    window.SoundFX.trap();

    const shell = document.getElementById('appShell');
    if (shell) {
      shell.classList.remove('trap-shake');
      void shell.offsetWidth;
      shell.classList.add('trap-shake');
      setTimeout(() => shell.classList.remove('trap-shake'), 650);
    }

    state.trapBannerText = `${ico('ban', 20)} وقعت في الفخ! كلمة محظورة — خصم ${amount} نقطة من «${teamName}» وتحويل الدور!`;
    clearTrapAlert();
    trapAlertTimeout = setTimeout(() => {
      if (state) {
        state.trapBannerText = '';
        const b = document.getElementById('t10TrapBanner');
        if (b) b.remove();
      }
    }, 3800);

    state.strikes = 0;
    state.activeTurn = team === 'blue' ? 'red' : 'blue';
    window.App.setHeaderActiveTurn(state.activeTurn);
    window.App.toast(`وقعت في الفخ! -${amount} نقطة على ${teamName}`, 'ban');
    render(shouldFocusSmart);
  }

  function registerWrongGuess(shouldFocusSmart = false) {
    if (!state || state.finished) return;
    pushUndoSnapshot('إجابة خاطئة / تحويل الدور');
    state.pendingCloseMatch = null;

    const armed = match.armedLifeline;
    if (armed && armed.team === state.activeTurn && armed.type === 'two_answers') {
      match.lifelines[state.activeTurn].two_answers = false;
      match.armedLifeline = null;
      window.SoundFX.lifeline();
      window.App.toast('تم تفعيل «جاوب جوابين»! لديكم محاولة ثانية بدون خسارة الدور!', 'two');
      render(shouldFocusSmart);
      return;
    }

    window.SoundFX.wrong();
    state.strikes = (state.strikes + 1) % state.maxStrikes;
    state.activeTurn = state.activeTurn === 'blue' ? 'red' : 'blue';
    window.App.setHeaderActiveTurn(state.activeTurn);
    window.App.toast('إجابة خاطئة — ينتقل الدور للفريق المنافس', 'crossCircle');
    render(shouldFocusSmart);
  }

  /** Smart Answer Check Submission (when refereeBypassed or toggled on) */
  function submitSmartAnswer(rawText) {
    if (!state || state.finished) return;
    const text = String(rawText || '').trim();
    if (!text) return;

    state.smartInputValue = '';
    const traps = Array.isArray(state.game.forbidden_words) ? state.game.forbidden_words : [];
    const result = window.SmartMatcher.evaluate(text, state.slots, traps);

    if (result.status === 'already_revealed') {
      window.SoundFX.click();
      window.App.toast(`المركز #${result.slot.rank} (${result.slot.answer}) مكشوف بالفعل — جرّب إجابة أخرى!`, 'info');
      render(true);
      return;
    }

    if (result.status === 'exact') {
      revealSlot(result.slotIndex, true);
      return;
    }

    if (result.status === 'forbidden') {
      // Auto-trigger trap penalty without exposing remaining hidden traps!
      triggerForbiddenTrap(result.penalty, true);
      return;
    }

    if (result.status === 'close') {
      window.SoundFX.lifeline();
      state.pendingCloseMatch = {
        input: text,
        score: result.score,
        slotIndex: result.slotIndex,
        slot: result.slot
      };
      render(false);
      return;
    }

    // Miss (<75%)
    registerWrongGuess(true);
  }

  function revealAllRemaining() {
    if (!state) return;
    const hasHidden = state.slots.some((s) => !s.revealed);
    if (!hasHidden) return;
    pushUndoSnapshot('كشف الكل');
    state.pendingCloseMatch = null;
    for (const slot of state.slots) {
      if (!slot.revealed) {
        slot.revealed = true;
        slot.owner = 'none';
        slot.awardedPoints = 0;
      }
    }
    stopTimer();
    window.SoundFX.reveal();
    render();
    window.App.toast('تم كشف جميع الإجابات المتبقية', 'eye');
  }

  function finishRound() {
    if (!state || state.finished) return;
    stopTimer();
    clearTrapAlert();
    state.finished = true;
    state.pendingCloseMatch = null;

    for (const slot of state.slots) {
      if (!slot.revealed) {
        slot.revealed = true;
        slot.owner = 'none';
        slot.awardedPoints = 0;
      }
    }

    const { blue, red } = getRoundTotals();
    const winner = blue > red ? 'blue' : red > blue ? 'red' : 'draw';

    const rInfo = match.rounds[match.currentRoundIdx];
    rInfo.completed = true;
    rInfo.bluePts = blue;
    rInfo.redPts = red;

    window.StorageService.markGamePlayed({
      mode: 'top10',
      categoryId: state.category.id,
      categoryName: state.category.name,
      gameId: state.game.id,
      gameTitle: state.game.title,
      blueDelta: blue,
      redDelta: red,
      winner
    });

    window.SoundFX.win();
    render();
    showRoundOrFinalModal(blue, red, winner);
  }

  function showRoundOrFinalModal(blue, red, winner) {
    const settings = window.StorageService.getSettings();
    const nextRoundIdx = match.rounds.findIndex((r) => !r.completed);
    const isFinalMatchEnd = nextRoundIdx === -1;
    const totalScores = window.StorageService.getScores();

    let headline = `${ico('handshake', 22)} تعادل في الجولة!`;
    let badgeHTML = ico('handshake', 46);
    if (isFinalMatchEnd) {
      if (totalScores.blue > totalScores.red) {
        headline = `${ico('crown', 22)} بطل «${match.title}»: ${settings.blueTeamName}!`;
        badgeHTML = `${ico('teamBlue', 36)}${ico('trophy', 44)}`;
      } else if (totalScores.red > totalScores.blue) {
        headline = `${ico('crown', 22)} بطل «${match.title}»: ${settings.redTeamName}!`;
        badgeHTML = `${ico('teamRed', 36)}${ico('trophy', 44)}`;
      } else {
        headline = `${ico('handshake', 22)} انتهت مباراة «${match.title}» بالتعادل!`;
        badgeHTML = `${ico('trophy', 42)}${ico('handshake', 42)}`;
      }
    } else if (winner === 'blue') {
      headline = `${ico('trophy', 22)} فاز ${settings.blueTeamName} بالجولة ${match.currentRoundIdx + 1}!`;
      badgeHTML = `${ico('teamBlue', 36)}${ico('trophy', 44)}`;
    } else if (winner === 'red') {
      headline = `${ico('trophy', 22)} فاز ${settings.redTeamName} بالجولة ${match.currentRoundIdx + 1}!`;
      badgeHTML = `${ico('teamRed', 36)}${ico('trophy', 44)}`;
    }

    const fmtPts = (n) => (n > 0 ? `+${n}` : `${n}`);

    window.Modals.open({
      title: isFinalMatchEnd
        ? `${ico('flag', 20)} النتيجة النهائية — ${match.title}`
        : `${ico('flag', 20)} نهاية الجولة ${match.currentRoundIdx + 1} من ${match.rounds.length}`,
      bodyHTML: `
        <div class="winner-trophy-box">
          <div class="winner-emoji">${badgeHTML}</div>
          <div class="winner-headline">${headline}</div>
          <div style="margin-top:6px;font-weight:800;color:#2B534A;">${state.game.title}</div>
        </div>
        <div class="form-grid-2">
          <div class="stat-kpi" style="background:#E8F1FF;">
            <div class="stat-kpi-val" style="color:#2E6CD1;">${isFinalMatchEnd ? totalScores.blue : fmtPts(blue)}</div>
            <div class="stat-kpi-lbl">${ico('teamBlue', 15)} ${settings.blueTeamName}</div>
          </div>
          <div class="stat-kpi" style="background:#FFECEA;">
            <div class="stat-kpi-val" style="color:#C84032;">${isFinalMatchEnd ? totalScores.red : fmtPts(red)}</div>
            <div class="stat-kpi-lbl">${ico('teamRed', 15)} ${settings.redTeamName}</div>
          </div>
        </div>
      `,
      footerHTML: isFinalMatchEnd
        ? `
          <button class="nb-btn nb-btn-cream" type="button" id="winHomeBtn">${ico('home', 17)} الرئيسية</button>
          <button class="nb-btn nb-btn-gold" type="button" id="winNewCatsBtn">${ico('gamepad', 18)} مباراة جديدة</button>
        `
        : `
          <button class="nb-btn nb-btn-cream" type="button" id="winHomeBtn">إنهاء والخروج</button>
          <button class="nb-btn nb-btn-gold" type="button" id="winNextRoundBtn">الجولة التالية (${nextRoundIdx + 1}/${match.rounds.length}: ${match.rounds[nextRoundIdx].category.name}) ${ico('play', 14)}</button>
        `,
      onMount(dialog) {
        dialog.querySelector('#winHomeBtn')?.addEventListener('click', () => {
          window.Modals.close();
          window.App.showHomeView();
        });
        dialog.querySelector('#winNewCatsBtn')?.addEventListener('click', () => {
          window.Modals.close();
          window.App.showLobbyView('top10');
        });
        dialog.querySelector('#winNextRoundBtn')?.addEventListener('click', () => {
          window.Modals.close();
          loadRound(nextRoundIdx);
        });
      }
    });
  }

  function renderTimerOnly() {
    const box = document.getElementById('t10TimerBox');
    const disp = document.getElementById('t10TimerDisplay');
    const toggleBtn = document.getElementById('t10TimerToggle');
    if (!box || !disp || !toggleBtn || !state) return;
    disp.textContent = formatTime(state.timeLeft);
    toggleBtn.innerHTML = state.timerRunning ? `${ico('pause', 13)} إيقاف` : `${ico('play', 13)} ابدأ`;
    box.classList.toggle('urgent', state.timeLeft > 0 && state.timeLeft <= 10);
  }

  function renderLifelinesBar(settings) {
    const enabledList = window.LIFELINE_CATALOG.filter((lf) => match.enabledLifelines[lf.id]);
    if (!enabledList.length) return '';

    const isArmed = (team, id) =>
      match.armedLifeline && match.armedLifeline.team === team && match.armedLifeline.type === id;
    const renderTeamBtns = (team) =>
      enabledList
        .map((lf) => {
          const avail = match.lifelines[team][lf.id];
          return `<button type="button" class="lifeline-chip ${isArmed(team, lf.id) ? 'armed' : ''}" data-t10-life="${team}:${lf.id}" ${!avail ? 'disabled' : ''}>${lf.icon} ${lf.name}</button>`;
        })
        .join('');

    return `
      <div class="sj-lifelines-bar">
        <div class="sj-lifeline-panel panel-blue">
          <span class="sj-lifeline-title">${ico('teamBlue', 15)} ${settings.blueTeamName}</span>
          <div class="sj-lifeline-btns">${renderTeamBtns('blue')}</div>
        </div>
        <div class="sj-lifeline-panel panel-red">
          <span class="sj-lifeline-title">${ico('teamRed', 15)} ${settings.redTeamName}</span>
          <div class="sj-lifeline-btns">${renderTeamBtns('red')}</div>
        </div>
      </div>
    `;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderSmartAnswerBox(settings) {
    if (!match.showSmartBox || state.finished) return '';
    const activeTeamName = state.activeTurn === 'blue' ? settings.blueTeamName : settings.redTeamName;
    const activeTeamIcon = ico(state.activeTurn === 'blue' ? 'teamBlue' : 'teamRed', 15);
    const close = state.pendingCloseMatch;

    const closeCardHTML = close
      ? `
        <div class="smart-close-card">
          <div class="smart-close-info">
            <span class="played-pill" style="background:#F5B731;border:2px solid #11372F;">تطابق قريب ${close.score}%</span>
            <span>إجابة الفريق: <strong>«${escapeHtml(close.input)}»</strong> — قريبة جداً من <strong>المركز #${close.slot.rank}</strong> (+${close.slot.points} نقطة)</span>
          </div>
          <div class="smart-close-actions">
            <button type="button" class="nb-btn nb-btn-teal nb-btn-sm" id="smartApproveBtn">${ico('checkCircle', 16)} اعتماد وكشف الخانة</button>
            <button type="button" class="nb-btn nb-btn-red nb-btn-sm" id="smartRejectBtn">${ico('crossCircle', 16)} رفض / تحويل الدور</button>
          </div>
        </div>
      `
      : '';

    return `
      <section class="smart-answer-box" aria-label="الكتابة الذكية للتحقق من إجابة الفريق">
        <form id="smartAnswerForm" class="smart-form-row" autocomplete="off">
          <span class="smart-turn-tag ${state.activeTurn}">${activeTeamIcon} ${activeTeamName}</span>
          <input type="text" id="smartAnswerInput" class="smart-input" value="${escapeHtml(state.smartInputValue || '')}" placeholder="اكتب إجابة الفريق هنا (يدعم المرادفات والتقارب التلقائي وكشف الفخاخ)..." />
          <button type="submit" class="nb-btn nb-btn-gold nb-btn-sm">فحص الإجابة ↵</button>
        </form>
        ${closeCardHTML}
      </section>
    `;
  }

  function render(focusSmartInput = false) {
    const root = document.getElementById('gameView');
    if (!root || !state || !match) return;

    const settings = window.StorageService.getSettings();
    const { blue, red, revealedCount } = getRoundTotals();

    const roundsStripHTML = match.rounds
      .map((r, i) => {
        const cls = i === match.currentRoundIdx ? 'current' : r.completed ? 'done' : '';
        return `
          <button type="button" class="match-round-pill ${cls}" data-jump-round="${i}">
            <span>${r.completed ? ico('checkCircle', 15) : `ج${i + 1}`}</span>
            <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${r.category.name}</span>
          </button>
        `;
      })
      .join('');

    const slotsHTML = state.slots
      .map((slot, idx) => {
        const tierCls = slot.points >= 800 ? 'tier-high' : slot.points >= 400 ? 'tier-mid' : '';
        if (!slot.revealed) {
          return `
            <button type="button" class="top10-slot covered" data-slot-idx="${idx}">
              <div class="slot-rank">${slot.rank}</div>
              <div class="slot-content">
                <div class="slot-hidden-label">المركز ${slot.rank} — اضغط للكشف</div>
              </div>
              <div class="slot-pts-badge ${tierCls}">${slot.points} نقطة</div>
            </button>
          `;
        }
        const ownerClass =
          slot.owner === 'blue' ? 'revealed-blue' : slot.owner === 'red' ? 'revealed-red' : 'revealed-none';
        const ptsShown = slot.owner === 'none' ? slot.points : (slot.awardedPoints || slot.points);
        return `
          <div class="top10-slot ${ownerClass}">
            <div class="slot-rank">${slot.rank}</div>
            <div class="slot-content">
              <div class="slot-answer">${slot.answer}</div>
              ${slot.stat ? `<span class="slot-stat">${slot.stat}</span>` : ''}
            </div>
            <div class="slot-pts-badge ${tierCls}">${ptsShown} نقطة</div>
            <div class="slot-owner-controls" title="تبديل صاحب النقطة">
              <button type="button" class="owner-dot-btn ${slot.owner === 'blue' ? 'is-blue' : ''}" data-reassign="${idx}:blue">${ico('teamBlue', 15)}</button>
              <button type="button" class="owner-dot-btn ${slot.owner === 'red' ? 'is-red' : ''}" data-reassign="${idx}:red">${ico('teamRed', 15)}</button>
              <button type="button" class="owner-dot-btn" data-reassign="${idx}:none">${ico('close', 13)}</button>
            </div>
          </div>
        `;
      })
      .join('');

    root.innerHTML = `
      <div class="arena-topbar">
        <div class="arena-topbar-group">
          <button class="nb-btn nb-btn-cream nb-btn-sm" id="t10BackBtn" type="button">→ خروج للفئات</button>
          <span class="arena-cat-chip">${ico('trophy', 17)} ${match.title} — جولة ${match.currentRoundIdx + 1}/${match.rounds.length}</span>
          <span class="arena-cat-chip">
            ${window.App.renderCatIconHTML(state.category, 'dock')}
            <span>${state.category.name}</span>
          </span>
          <button class="nb-btn nb-btn-teal nb-btn-sm" id="t10RefQrBtn" type="button" title="إظهار باركود الحكم مرة أخرى">
            ${ico('mobile', 16)} باركود الحكم
          </button>
          <button class="nb-btn ${match.showSmartBox ? 'nb-btn-gold' : 'nb-btn-cream'} nb-btn-sm" id="t10ToggleSmartBtn" type="button" title="إظهار أو إخفاء صندوق الكتابة الذكية">
            ${ico('quill', 16)} الكتابة الذكية ${match.showSmartBox ? ico('check', 14) : ''}
          </button>
          <button class="nb-btn nb-btn-cream nb-btn-sm" id="t10UndoBtn" type="button" ${state.undoStack.length ? '' : 'disabled'} title="التراجع عن آخر حركة">
            ${ico('back', 16)} تراجع عن آخر حركة
          </button>
        </div>

        <div class="arena-topbar-group">
          <div class="turn-switcher">
            <button type="button" class="turn-btn ${state.activeTurn === 'blue' ? 'active-blue' : ''}" id="t10TurnBlue">${ico('teamBlue', 15)} ${settings.blueTeamName}</button>
            <button type="button" class="turn-btn ${state.activeTurn === 'red' ? 'active-red' : ''}" id="t10TurnRed">${ico('teamRed', 15)} ${settings.redTeamName}</button>
          </div>

          <div class="timer-box ${state.timeLeft > 0 && state.timeLeft <= 10 ? 'urgent' : ''}" id="t10TimerBox">
            <span aria-hidden="true">${ico('timer', 18)}</span>
            <span class="timer-display" id="t10TimerDisplay">${formatTime(state.timeLeft)}</span>
            <button type="button" class="timer-mini-btn" id="t10TimerToggle">${state.timerRunning ? `${ico('pause', 13)} إيقاف` : `${ico('play', 13)} ابدأ`}</button>
            <button type="button" class="timer-mini-btn" id="t10TimerReset">↺</button>
          </div>
        </div>
      </div>

      <!-- 6-Round Progress Strip -->
      <div class="match-rounds-strip">${roundsStripHTML}</div>

      <!-- Enabled Lifelines Bar -->
      ${renderLifelinesBar(settings)}

      <!-- Dramatic Forbidden Word Trap Alert Banner -->
      ${state.trapBannerText ? `<div class="trap-alert-banner" id="t10TrapBanner">${state.trapBannerText}</div>` : ''}

      <!-- Question Banner -->
      <div class="top10-question-banner">
        <span class="top10-q-tag">${ico('trophy', 17)} جولة ${match.currentRoundIdx + 1} من ${match.rounds.length} • النقاط العكسية (100 → 1000) • كُشف ${revealedCount}/10</span>
        <h2 class="top10-q-title">${state.game.title}</h2>
        ${state.game.subtitle ? `<div class="top10-q-sub">${state.game.subtitle}</div>` : ''}
        <div class="top10-strikes-row">
          <span class="round-score-pill blue">${ico('teamBlue', 14)} صافي الجولة: ${blue}</span>
          <span class="round-score-pill red">${ico('teamRed', 14)} صافي الجولة: ${red}</span>
        </div>
      </div>

      <!-- Smart Answer Check Box (auto-shown when refereeBypassed = true, toggleable anytime) -->
      ${renderSmartAnswerBox(settings)}

      <!-- 10 Reverse-Scored Slots -->
      <div class="top10-board">${slotsHTML}</div>

      <!-- Host Action Footer: Secret Trap Deductions (-200 / -300) + Wrong + Reveal All + Finish -->
      <div class="arena-actions-bar">
        <div class="arena-topbar-group">
          <div class="trap-controls-box" title="خصم فوري عند وقوع الفريق في كلمة محظورة (فخ)">
            <span class="trap-controls-label">${ico('ban', 17)} كلمة محظورة:</span>
            <button type="button" class="btn-trap-penalty ${match.forbiddenPenalty === 200 ? 'is-default' : ''}" id="t10Trap200Btn" ${state.finished ? 'disabled' : ''}>-200 نقطة</button>
            <button type="button" class="btn-trap-penalty ${match.forbiddenPenalty === 300 ? 'is-default' : ''}" id="t10Trap300Btn" ${state.finished ? 'disabled' : ''}>-300 نقطة</button>
          </div>
          <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="t10WrongBtn" ${state.finished ? 'disabled' : ''}>${ico('crossCircle', 16)} إجابة خاطئة (تحويل الدور)</button>
          <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="t10RevealAllBtn">${ico('eye', 16)} كشف الكل</button>
        </div>
        <button type="button" class="nb-btn nb-btn-dark" id="t10FinishBtn">
          ${state.finished ? `${ico('trophy', 17)} عرض النتيجة والانتقال للتالي` : `${ico('flag', 17)} إنهاء الجولة الحالية`}
        </button>
      </div>
    `;

    root.querySelector('#t10BackBtn')?.addEventListener('click', () => {
      cleanup();
      window.App.showLobbyView('top10');
    });
    root.querySelector('#t10RefQrBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      openRefereeQrModal();
    });
    root.querySelector('#t10ToggleSmartBtn')?.addEventListener('click', () => {
      match.showSmartBox = !match.showSmartBox;
      window.SoundFX.click();
      render(match.showSmartBox);
    });
    root.querySelector('#t10UndoBtn')?.addEventListener('click', undoLastAction);
    root.querySelector('#t10TurnBlue')?.addEventListener('click', () => {
      state.activeTurn = 'blue';
      window.App.setHeaderActiveTurn('blue');
      render();
    });
    root.querySelector('#t10TurnRed')?.addEventListener('click', () => {
      state.activeTurn = 'red';
      window.App.setHeaderActiveTurn('red');
      render();
    });
    root.querySelector('#t10TimerToggle')?.addEventListener('click', toggleTimer);
    root.querySelector('#t10TimerReset')?.addEventListener('click', resetTimer);
    root.querySelector('#t10Trap200Btn')?.addEventListener('click', () => triggerForbiddenTrap(200));
    root.querySelector('#t10Trap300Btn')?.addEventListener('click', () => triggerForbiddenTrap(300));
    root.querySelector('#t10WrongBtn')?.addEventListener('click', () => registerWrongGuess(false));
    root.querySelector('#t10RevealAllBtn')?.addEventListener('click', revealAllRemaining);
    root.querySelector('#t10FinishBtn')?.addEventListener('click', () => {
      if (state.finished) {
        const { blue: b, red: r } = getRoundTotals();
        showRoundOrFinalModal(b, r, b > r ? 'blue' : r > b ? 'red' : 'draw');
      } else {
        finishRound();
      }
    });

    // Smart Answer Box events
    root.querySelector('#smartAnswerForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const inputEl = root.querySelector('#smartAnswerInput');
      submitSmartAnswer(inputEl ? inputEl.value : '');
    });
    root.querySelector('#smartApproveBtn')?.addEventListener('click', () => {
      if (state.pendingCloseMatch) {
        revealSlot(state.pendingCloseMatch.slotIndex, true);
      }
    });
    root.querySelector('#smartRejectBtn')?.addEventListener('click', () => {
      registerWrongGuess(true);
    });

    if (focusSmartInput && match.showSmartBox) {
      root.querySelector('#smartAnswerInput')?.focus();
    }

    root.querySelectorAll('[data-jump-round]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rIdx = Number(btn.getAttribute('data-jump-round'));
        if (rIdx !== match.currentRoundIdx) {
          window.SoundFX.click();
          loadRound(rIdx);
        }
      });
    });

    root.querySelectorAll('[data-t10-life]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [team, type] = btn.getAttribute('data-t10-life').split(':');
        armLifeline(team, type);
      });
    });

    root.querySelectorAll('[data-slot-idx]').forEach((btn) => {
      btn.addEventListener('click', () => revealSlot(Number(btn.getAttribute('data-slot-idx'))));
    });

    root.querySelectorAll('[data-reassign]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const [idxStr, owner] = btn.getAttribute('data-reassign').split(':');
        reassignSlotOwner(Number(idxStr), owner);
      });
    });
  }

  return { startMatch, cleanup };
})();
