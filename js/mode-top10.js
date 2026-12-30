/**
 * mode-top10.js
 * Complete 6-Round Top 10 Match Engine (Screen 4):
 *  - Runs a full 6-round match (1 round per selected category out of the 6 chosen in Screen 2)
 *  - Supports all 4 configurable lifelines from Screen 3:
 *      double (×2 next slot), pit (-50% from opponent), call (+30s timer), two_answers (wrong guess shield!)
 *  - 10 covered numbered slots (1..10), round countdown timer, turn switcher, 3-strike tracker
 *  - Permanently saves each finished category game into `played_games_${email}`
 */
window.Top10Mode = (function () {
  let match = null;
  let state = null;
  let timerInterval = null;

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    if (state) state.timerRunning = false;
  }

  function cleanup() {
    stopTimer();
    window.App.setHeaderActiveTurn(null);
    state = null;
    match = null;
  }

  function getSlotPoints(rank) {
    const settings = window.StorageService.getSettings();
    return settings.top10PointsMode === 'ranked' ? rank * 20 : 100;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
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

    const enabled = matchConfig.enabledLifelines || { double: true, pit: true, call: true, two_answers: true };
    match = {
      title: matchConfig.matchTitle || 'تحدي الاستراحة',
      roundTimerSec: matchConfig.roundTimerSec || 60,
      enabledLifelines: enabled,
      rounds: cats.map((cat) => ({ category: cat, completed: false, bluePts: 0, redPts: 0 })),
      currentRoundIdx: 0,
      lifelines: {
        blue: { ...enabled },
        red: { ...enabled }
      },
      armedLifeline: null // { team, type }
    };

    await loadRound(0);
  }

  async function loadRound(roundIdx, explicitGameIndex = null) {
    stopTimer();
    if (!match || !match.rounds[roundIdx]) return;
    match.currentRoundIdx = roundIdx;
    const category = match.rounds[roundIdx].category;

    const picked = await window.DataLoader.pickNextUnplayedGame('top10', category.id);
    if (!picked.games.length) {
      window.App.toast(`لا توجد ألعاب متوفرة في فئة ${category.name}`);
      return;
    }

    const idx =
      explicitGameIndex !== null && picked.games[explicitGameIndex]
        ? explicitGameIndex
        : picked.index;
    const game = picked.games[idx];

    state = {
      category,
      games: picked.games,
      gameIndex: idx,
      game,
      activeTurn: roundIdx % 2 === 0 ? 'blue' : 'red',
      strikes: 0,
      maxStrikes: 3,
      timeLeft: match.roundTimerSec,
      initialTime: match.roundTimerSec,
      timerRunning: false,
      finished: false,
      slots: (game.items || []).slice(0, 10).map((item, i) => ({
        rank: item.rank || i + 1,
        answer: item.answer,
        stat: item.stat || '',
        points: getSlotPoints(item.rank || i + 1),
        revealed: false,
        owner: null
      }))
    };

    window.App.showGameView();
    window.App.setHeaderActiveTurn(state.activeTurn);
    render();
  }

  function getRoundTotals() {
    let blue = 0;
    let red = 0;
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
    let pts = slot.points;

    if (armed && armed.team === team && armed.type === 'double') {
      pts = slot.points * 2;
      match.lifelines[team].double = false;
      match.armedLifeline = null;
      window.App.toast(`⚡ دبل ×2! احتُسبت الخانة بـ ${pts} نقطة!`);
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

    window.Modals.open({
      title: isFinalMatchEnd ? `🏁 النتيجة النهائية — ${match.title}` : `🏁 نهاية الجولة ${match.currentRoundIdx + 1} من ${match.rounds.length}`,
      bodyHTML: `
        <div class="winner-trophy-box">
          <div class="winner-emoji">${emoji}</div>
          <div class="winner-headline">${headline}</div>
          <div style="margin-top:6px;font-weight:800;color:#2B534A;">${state.game.title}</div>
        </div>
        <div class="form-grid-2">
          <div class="stat-kpi" style="background:#E8F1FF;">
            <div class="stat-kpi-val" style="color:#2E6CD1;">${isFinalMatchEnd ? totalScores.blue : '+' + blue}</div>
            <div class="stat-kpi-lbl">🔵 ${settings.blueTeamName}</div>
          </div>
          <div class="stat-kpi" style="background:#FFECEA;">
            <div class="stat-kpi-val" style="color:#C84032;">${isFinalMatchEnd ? totalScores.red : '+' + red}</div>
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

    const isArmed = (team, id) => match.armedLifeline && match.armedLifeline.team === team && match.armedLifeline.type === id;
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
        if (!slot.revealed) {
          return `
            <button type="button" class="top10-slot covered" data-slot-idx="${idx}">
              <div class="slot-rank">${slot.rank}</div>
              <div class="slot-content">
                <div class="slot-hidden-label">خانة رقم ${slot.rank} — اضغط للكشف ومنح النقاط</div>
              </div>
              <div class="slot-pts-badge">+${slot.points} نقطة</div>
            </button>
          `;
        }
        const ownerClass =
          slot.owner === 'blue' ? 'revealed-blue' : slot.owner === 'red' ? 'revealed-red' : 'revealed-none';
        return `
          <div class="top10-slot ${ownerClass}">
            <div class="slot-rank">${slot.rank}</div>
            <div class="slot-content">
              <div class="slot-answer">${slot.answer}</div>
              ${slot.stat ? `<span class="slot-stat">${slot.stat}</span>` : ''}
            </div>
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

      <!-- Question Banner -->
      <div class="top10-question-banner">
        <span class="top10-q-tag">🏆 جولة ${match.currentRoundIdx + 1} من ${match.rounds.length} — تم كشف ${revealedCount} من 10</span>
        <h2 class="top10-q-title">${state.game.title}</h2>
        ${state.game.subtitle ? `<div class="top10-q-sub">${state.game.subtitle}</div>` : ''}
        <div class="top10-strikes-row">
          <span class="round-score-pill blue">🔵 الجولة: ${blue}</span>
          <span class="round-score-pill red">🔴 الجولة: ${red}</span>
        </div>
      </div>

      <div class="top10-board">${slotsHTML}</div>

      <div class="arena-actions-bar">
        <div class="arena-topbar-group">
          <button type="button" class="nb-btn nb-btn-red nb-btn-sm" id="t10WrongBtn" ${state.finished ? 'disabled' : ''}>❌ إجابة خاطئة (تحويل الدور)</button>
          <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="t10RevealAllBtn">👁️ كشف الكل (بدون نقاط)</button>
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
