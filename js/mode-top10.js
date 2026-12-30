/**
 * mode-top10.js
 * Complete 6-Round Top 10 Match Engine (Screen 4):
 *  1. Mandatory Reverse Scoring System: Rank 1 = 100 pts ... Rank 10 = 1000 pts (doubled with ×2 lifeline)
 *  2. Secret Forbidden Words Trap System: Never shown on main screen; prominent red Neo-Brutalist
 *     "🚫 كلمة محظورة" deduction controls (-200 / -300 pts) with shake + siren + red alert + turn switch
 *  3. Referee QR Code (`referee.html`): Dedicated pre-match QR screen before Round 1 + persistent
 *     "📱 باركود الحكم" button in the top bar during the match (100% static / GitHub Pages compatible)
 *  4. Supports all 4 configurable lifelines + permanent recording in `played_games_${email}`
 */
window.Top10Mode = (function () {
  let match = null;
  let state = null;
  let timerInterval = null;
  let trapAlertTimeout = null;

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

  /** Builds a short, clean, GitHub-Pages-compatible URL for `referee.html` (stays compact even with Arabic names) */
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

    // Only encode custom Arabic names/title (compact Base64URL is ~2.3x shorter than %XX encoding!)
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

    // Pre-resolve the exact gameIndex & game object for all 6 rounds upfront
    // so the Referee QR Code and Main Screen are 100% locked to the exact same 6 rounds!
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
      preMatchQrDone: false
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
          <span class="arena-cat-chip">🏆 ${match.title} — تجهيز الحكم</span>
        </div>
        <span class="played-pill" style="background:#FFF3CC;border:2px solid #11372F;">
          النقاط العكسية: 100 → 1000 • الفخ: -${match.forbiddenPenalty} نقطة
        </span>
      </div>

      <section class="referee-qr-stage">
        <span class="top10-q-tag" style="font-size:0.9rem;padding:4px 16px;">🧑‍⚖️ باركود الحكم السري — توب 10</span>
        <h2 style="font-size:1.55rem;font-weight:900;color:#11372F;">امسح الباركود بجوال الحكم قبل بدء الجولة الأولى</h2>
        <p style="font-size:0.94rem;font-weight:700;color:#2B534A;max-width:560px;line-height:1.6;">
          يفتح الباركود صفحة <code>referee.html</code> على جوال الحكم فقط، وتعرض له جميع الإجابات الـ 10 الصحيحة بنقاطها العكسية (100 إلى 1000) بالإضافة إلى <strong>الكلمات المحظورة (الفخ)</strong> لجميع الجولات الـ ${match.rounds.length}!
        </p>

        <div class="qr-frame">${qrSVG}</div>

        <div class="referee-rounds-preview">${roundsChips}</div>

        <div class="referee-actions-row">
          <button type="button" class="setup-start-btn" id="refStartRound1Btn" style="font-size:1.15rem;padding:13px 20px;">
            مسح الحكم الباركود — ابدأ الجولة الأولى ▶
          </button>
          <button type="button" class="nb-btn nb-btn-cream" id="refSkipBtn">
            تخطي (اللعب بدون حكم)
          </button>
          <a class="nb-btn nb-btn-teal nb-btn-sm" href="${refUrl}" target="_blank" rel="noopener">
            🔗 فتح صفحة الحكم للمعاينة (referee.html) ↗
          </a>
          <div class="lan-url-row" style="margin-top:4px;" title="اختياري عند التشغيل المحلي على شبكة الواي فاي">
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
    root.querySelector('#refStartRound1Btn')?.addEventListener('click', () => {
      match.preMatchQrDone = true;
      window.SoundFX.win();
      loadRound(0);
    });
    root.querySelector('#refSkipBtn')?.addEventListener('click', () => {
      match.preMatchQrDone = true;
      window.SoundFX.click();
      loadRound(0);
    });
    root.querySelector('#refSaveLanBtn')?.addEventListener('click', () => {
      const val = root.querySelector('#refLanBaseInput')?.value.trim() || '';
      window.StorageService.saveSettings({ qrBaseUrl: val });
      window.SoundFX.click();
      window.App.toast(val ? '✅ تم تحديث رابط باركود الحكم' : '✅ تم الرجوع للرابط الافتراضي');
      renderRefereePreMatchScreen();
    });
  }

  /** Re-open Referee QR Code modal anytime mid-match from header button */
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
      title: '📱 باركود الحكم السري (referee.html)',
      bodyHTML: `
        <div class="info-box" style="text-align:center;">
          يمسح الحكم هذا الباركود لإعادة فتح قائمة الإجابات الـ 10 والكلمات المحظورة (الفخ) لجولات هذه المباراة الـ ${match.rounds.length}.
        </div>
        <div style="display:flex;justify-content:center;">
          <div class="qr-frame">${qrSVG}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <a class="nb-btn nb-btn-teal nb-btn-sm" href="${refUrl}" target="_blank" rel="noopener">
            🔗 فتح صفحة الحكم مباشرة (referee.html) ↗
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
      timeLeft: match.roundTimerSec,
      initialTime: match.roundTimerSec,
      timerRunning: false,
      finished: false,
      slots: (rInfo.game.items || []).slice(0, 10).map((item, i) => {
        const rank = item.rank || i + 1;
        return {
          rank,
          answer: item.answer,
          stat: item.stat || '',
          points: getSlotPoints(rank), // Mandatory 100 -> 1000 reverse scoring!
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
      window.App.toast(`📞 استخدم ${tName} «اتصال بصديق / تلميح» (+30 ثانية)!`);
      render();
      return;
    }

    if (match.armedLifeline && match.armedLifeline.team === team && match.armedLifeline.type === type) {
      match.armedLifeline = null;
    } else {
      match.armedLifeline = { team, type };
      window.SoundFX.lifeline();
      const meta = window.LIFELINE_CATALOG.find((x) => x.id === type);
      window.App.toast(`⚡ تم تجهيز «${meta?.name || type}» لـ ${tName}!`);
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
        window.App.toast('⏰ انتهى وقت الدور! تحوّل الدور للفريق المنافس');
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

  function revealSlot(slotIndex) {
    if (!state || state.finished) return;
    const slot = state.slots[slotIndex];
    if (!slot || slot.revealed) return;

    const team = state.activeTurn;
    const armed = match.armedLifeline;
    let pts = slot.points; // Reverse points: 100..1000

    if (armed && armed.team === team && armed.type === 'double') {
      pts = slot.points * 2;
      match.lifelines[team].double = false;
      match.armedLifeline = null;
      window.App.toast(`⚡ دبل ×2! المركز #${slot.rank} احتُسب بـ +${pts} نقطة!`);
    } else if (armed && armed.team === team && armed.type === 'pit') {
      match.lifelines[team].pit = false;
      match.armedLifeline = null;
      const opp = team === 'blue' ? 'red' : 'blue';
      const pen = Math.round(slot.points / 2);
      window.StorageService.addScore(opp, -pen);
      window.App.toast(`🕳️ حفرة ناجحة! خُصم ${pen} نقطة من المنافس!`);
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
      window.App.toast(`✅ #${slot.rank} ${slot.answer} — +${pts} نقطة لـ ${tName}`);
    }

    state.strikes = 0;
    state.activeTurn = team === 'blue' ? 'red' : 'blue';
    window.App.setHeaderActiveTurn(state.activeTurn);

    const { revealedCount } = getRoundTotals();
    render();

    if (revealedCount === state.slots.length) {
      setTimeout(() => finishRound(), 450);
    }
  }

  function reassignSlotOwner(slotIndex, newOwner) {
    if (!state || state.finished) return;
    const slot = state.slots[slotIndex];
    if (!slot || !slot.revealed || slot.owner === newOwner) return;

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
  function triggerForbiddenTrap(penalty) {
    if (!state || state.finished) return;
    const team = state.activeTurn;
    const settings = window.StorageService.getSettings();
    const teamName = team === 'blue' ? settings.blueTeamName : settings.redTeamName;
    const amount = Number(penalty) || match.forbiddenPenalty || 200;

    // Consume `two_answers` if armed without shielding traps? No — traps always punish!
    if (match.armedLifeline && match.armedLifeline.team === team) {
      match.armedLifeline = null;
    }

    // Deduct points (respecting StorageService allowNegativeScore setting)
    const before = window.StorageService.getScores()[team];
    const afterScores = window.StorageService.addScore(team, -amount);
    const actualDelta = afterScores[team] - before;

    if (team === 'blue') state.trapDeltaBlue += actualDelta;
    else state.trapDeltaRed += actualDelta;

    window.App.refreshScoreboard();
    window.SoundFX.trap();

    // Dramatic Screen Shake on #appShell
    const shell = document.getElementById('appShell');
    if (shell) {
      shell.classList.remove('trap-shake');
      void shell.offsetWidth;
      shell.classList.add('trap-shake');
      setTimeout(() => shell.classList.remove('trap-shake'), 650);
    }

    state.trapBannerText = `🚫 وقعت في الفخ! كلمة محظورة — خصم ${amount} نقطة من «${teamName}» وتحويل الدور!`;
    clearTrapAlert();
    trapAlertTimeout = setTimeout(() => {
      if (state) {
        state.trapBannerText = '';
        const b = document.getElementById('t10TrapBanner');
        if (b) b.remove();
      }
    }, 3800);

    // Switch turn to opposing team
    state.strikes = 0;
    state.activeTurn = team === 'blue' ? 'red' : 'blue';
    window.App.setHeaderActiveTurn(state.activeTurn);
    window.App.toast(`🚫 وقعت في الفخ! -${amount} نقطة على ${teamName}`);
    render();
  }

  function registerWrongGuess() {
    if (!state || state.finished) return;
    const armed = match.armedLifeline;
    if (armed && armed.team === state.activeTurn && armed.type === 'two_answers') {
      match.lifelines[state.activeTurn].two_answers = false;
      match.armedLifeline = null;
      window.SoundFX.lifeline();
      window.App.toast('✌️ تم تفعيل «جاوب جوابين»! لديكم محاولة ثانية بدون خسارة الدور!');
      render();
      return;
    }

    window.SoundFX.wrong();
    state.strikes = (state.strikes + 1) % state.maxStrikes;
    state.activeTurn = state.activeTurn === 'blue' ? 'red' : 'blue';
    window.App.setHeaderActiveTurn(state.activeTurn);
    window.App.toast('❌ إجابة خاطئة — ينتقل الدور للفريق المنافس');
    render();
  }

  function revealAllRemaining() {
    if (!state) return;
    let changed = false;
    for (const slot of state.slots) {
      if (!slot.revealed) {
        slot.revealed = true;
        slot.owner = 'none';
        slot.awardedPoints = 0;
        changed = true;
      }
    }
    if (changed) {
      stopTimer();
      window.SoundFX.reveal();
      render();
      window.App.toast('👁️ تم كشف جميع الإجابات المتبقية');
    }
  }

  function finishRound() {
    if (!state || state.finished) return;
    stopTimer();
    clearTrapAlert();
    state.finished = true;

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

    let headline = '🤝 تعادل في الجولة!';
    let emoji = '🤝';
    if (isFinalMatchEnd) {
      if (totalScores.blue > totalScores.red) {
        headline = `👑 بطل «${match.title}»: ${settings.blueTeamName}!`;
        emoji = '🔵🏆';
      } else if (totalScores.red > totalScores.blue) {
        headline = `👑 بطل «${match.title}»: ${settings.redTeamName}!`;
        emoji = '🔴🏆';
      } else {
        headline = `🤝 انتهت مباراة «${match.title}» بالتعادل!`;
        emoji = '🏆🤝';
      }
    } else if (winner === 'blue') {
      headline = `🏆 فاز ${settings.blueTeamName} بالجولة ${match.currentRoundIdx + 1}!`;
      emoji = '🔵🏆';
    } else if (winner === 'red') {
      headline = `🏆 فاز ${settings.redTeamName} بالجولة ${match.currentRoundIdx + 1}!`;
      emoji = '🔴🏆';
    }

    const fmtPts = (n) => (n > 0 ? `+${n}` : `${n}`);

    window.Modals.open({
      title: isFinalMatchEnd
        ? `🏁 النتيجة النهائية — ${match.title}`
        : `🏁 نهاية الجولة ${match.currentRoundIdx + 1} من ${match.rounds.length}`,
      bodyHTML: `
        <div class="winner-trophy-box">
          <div class="winner-emoji">${emoji}</div>
          <div class="winner-headline">${headline}</div>
          <div style="margin-top:6px;font-weight:800;color:#2B534A;">${state.game.title}</div>
        </div>
        <div class="form-grid-2">
          <div class="stat-kpi" style="background:#E8F1FF;">
            <div class="stat-kpi-val" style="color:#2E6CD1;">${isFinalMatchEnd ? totalScores.blue : fmtPts(blue)}</div>
            <div class="stat-kpi-lbl">🔵 ${settings.blueTeamName}</div>
          </div>
          <div class="stat-kpi" style="background:#FFECEA;">
            <div class="stat-kpi-val" style="color:#C84032;">${isFinalMatchEnd ? totalScores.red : fmtPts(red)}</div>
            <div class="stat-kpi-lbl">🔴 ${settings.redTeamName}</div>
          </div>
        </div>
      `,
      footerHTML: isFinalMatchEnd
        ? `
          <button class="nb-btn nb-btn-cream" type="button" id="winHomeBtn">🏠 الرئيسية</button>
          <button class="nb-btn nb-btn-gold" type="button" id="winNewCatsBtn">🎮 مباراة جديدة</button>
        `
        : `
          <button class="nb-btn nb-btn-cream" type="button" id="winHomeBtn">إنهاء والخروج</button>
          <button class="nb-btn nb-btn-gold" type="button" id="winNextRoundBtn">الجولة التالية (${nextRoundIdx + 1}/${match.rounds.length}: ${match.rounds[nextRoundIdx].category.name}) ▶</button>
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
    toggleBtn.textContent = state.timerRunning ? '⏸ إيقاف' : '▶ ابدأ';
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
          <span class="sj-lifeline-title">🔵 ${settings.blueTeamName}</span>
          <div class="sj-lifeline-btns">${renderTeamBtns('blue')}</div>
        </div>
        <div class="sj-lifeline-panel panel-red">
          <span class="sj-lifeline-title">🔴 ${settings.redTeamName}</span>
          <div class="sj-lifeline-btns">${renderTeamBtns('red')}</div>
        </div>
      </div>
    `;
  }

  function render() {
    const root = document.getElementById('gameView');
    if (!root || !state || !match) return;

    const settings = window.StorageService.getSettings();
    const { blue, red, revealedCount } = getRoundTotals();

    const roundsStripHTML = match.rounds
      .map((r, i) => {
        const cls = i === match.currentRoundIdx ? 'current' : r.completed ? 'done' : '';
        return `
          <button type="button" class="match-round-pill ${cls}" data-jump-round="${i}">
            <span>${r.completed ? '✅' : `ج${i + 1}`}</span>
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
              <button type="button" class="owner-dot-btn ${slot.owner === 'blue' ? 'is-blue' : ''}" data-reassign="${idx}:blue">🔵</button>
              <button type="button" class="owner-dot-btn ${slot.owner === 'red' ? 'is-red' : ''}" data-reassign="${idx}:red">🔴</button>
              <button type="button" class="owner-dot-btn" data-reassign="${idx}:none">✕</button>
            </div>
          </div>
        `;
      })
      .join('');

    root.innerHTML = `
      <div class="arena-topbar">
        <div class="arena-topbar-group">
          <button class="nb-btn nb-btn-cream nb-btn-sm" id="t10BackBtn" type="button">→ خروج للفئات</button>
          <span class="arena-cat-chip">🏆 ${match.title} — جولة ${match.currentRoundIdx + 1}/${match.rounds.length}</span>
          <span class="arena-cat-chip">
            ${window.App.renderCatIconHTML(state.category, 'dock')}
            <span>${state.category.name}</span>
          </span>
          <button class="nb-btn nb-btn-teal nb-btn-sm" id="t10RefQrBtn" type="button" title="إظهار باركود الحكم مرة أخرى">
            📱 باركود الحكم
          </button>
        </div>

        <div class="arena-topbar-group">
          <div class="turn-switcher">
            <button type="button" class="turn-btn ${state.activeTurn === 'blue' ? 'active-blue' : ''}" id="t10TurnBlue">🔵 ${settings.blueTeamName}</button>
            <button type="button" class="turn-btn ${state.activeTurn === 'red' ? 'active-red' : ''}" id="t10TurnRed">🔴 ${settings.redTeamName}</button>
          </div>

          <div class="timer-box ${state.timeLeft > 0 && state.timeLeft <= 10 ? 'urgent' : ''}" id="t10TimerBox">
            <span aria-hidden="true">⏱️</span>
            <span class="timer-display" id="t10TimerDisplay">${formatTime(state.timeLeft)}</span>
            <button type="button" class="timer-mini-btn" id="t10TimerToggle">${state.timerRunning ? '⏸ إيقاف' : '▶ ابدأ'}</button>
            <button type="button" class="timer-mini-btn" id="t10TimerReset">↺</button>
          </div>
        </div>
      </div>

      <!-- 6-Round Progress Strip -->
      <div class="match-rounds-strip">${roundsStripHTML}</div>

      <!-- Enabled Lifelines Bar -->
      ${renderLifelinesBar(settings)}

      <!-- Dramatic Forbidden Word Trap Alert Banner (shown on trigger) -->
      ${state.trapBannerText ? `<div class="trap-alert-banner" id="t10TrapBanner">${state.trapBannerText}</div>` : ''}

      <!-- Question Banner -->
      <div class="top10-question-banner">
        <span class="top10-q-tag">🏆 جولة ${match.currentRoundIdx + 1} من ${match.rounds.length} • النقاط العكسية (100 → 1000) • كُشف ${revealedCount}/10</span>
        <h2 class="top10-q-title">${state.game.title}</h2>
        ${state.game.subtitle ? `<div class="top10-q-sub">${state.game.subtitle}</div>` : ''}
        <div class="top10-strikes-row">
          <span class="round-score-pill blue">🔵 صافي الجولة: ${blue}</span>
          <span class="round-score-pill red">🔴 صافي الجولة: ${red}</span>
        </div>
      </div>

      <!-- 10 Reverse-Scored Covered/Revealed Slots (100 -> 1000) -->
      <div class="top10-board">${slotsHTML}</div>

      <!-- Host Action Footer: Secret Forbidden Trap (-200 / -300) + Wrong + Reveal All + Finish -->
      <div class="arena-actions-bar">
        <div class="arena-topbar-group">
          <div class="trap-controls-box" title="خصم فوري عند وقوع الفريق في كلمة محظورة (فخ من شاشة الحكم)">
            <span class="trap-controls-label">🚫 كلمة محظورة:</span>
            <button type="button" class="btn-trap-penalty ${match.forbiddenPenalty === 200 ? 'is-default' : ''}" id="t10Trap200Btn" ${state.finished ? 'disabled' : ''}>-200 نقطة</button>
            <button type="button" class="btn-trap-penalty ${match.forbiddenPenalty === 300 ? 'is-default' : ''}" id="t10Trap300Btn" ${state.finished ? 'disabled' : ''}>-300 نقطة</button>
          </div>
          <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="t10WrongBtn" ${state.finished ? 'disabled' : ''}>❌ إجابة خاطئة (تحويل الدور)</button>
          <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="t10RevealAllBtn">👁️ كشف الكل</button>
        </div>
        <button type="button" class="nb-btn nb-btn-dark" id="t10FinishBtn">
          ${state.finished ? '🏆 عرض النتيجة والانتقال للتالي' : '🏁 إنهاء الجولة الحالية'}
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
    root.querySelector('#t10WrongBtn')?.addEventListener('click', registerWrongGuess);
    root.querySelector('#t10RevealAllBtn')?.addEventListener('click', revealAllRemaining);
    root.querySelector('#t10FinishBtn')?.addEventListener('click', () => {
      if (state.finished) {
        const { blue: b, red: r } = getRoundTotals();
        showRoundOrFinalModal(b, r, b > r ? 'blue' : r > b ? 'red' : 'draw');
      } else {
        finishRound();
      }
    });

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
