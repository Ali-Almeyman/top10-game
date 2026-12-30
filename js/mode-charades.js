/**
 * mode-charades.js
 * Complete 6-Category Charades (ولا كلمة) Match Engine (Screen 4):
 *  - Builds a 12-card match across all 6 chosen categories (2 cards per category: 1 Blue, 1 Red)
 *  - Local scannable QR Code pointing directly to `reveal.html?d=<base64url>`
 *  - Supports all 4 configurable lifelines from Screen 3 + configurable round timer
 *  - Permanently records played category games into `played_games_${email}`
 */
window.CharadesMode = (function () {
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
  }

  function encodePayloadBase64Url(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function buildRevealUrl(card) {
    const builtin = window.BUILTIN_CATEGORIES || [];
    const bIdx = card.category ? builtin.findIndex((c) => c.id === card.category.id) : -1;

    // Ultra-short URL for built-in categories (`reveal.html?c=<idx>&g=<gameIdx>&i=<cardIdx>`)
    // to guarantee QR codes stay compact and scannable on any domain (including GitHub Pages).
    let relUrl = '';
    if (bIdx !== -1 && typeof card.gameIndex === 'number' && typeof card.cardIndex === 'number') {
      relUrl = `reveal.html?c=${bIdx}&g=${card.gameIndex}&i=${card.cardIndex}`;
    } else {
      const payload = encodePayloadBase64Url({
        w: card.word,
        c: card.category ? card.category.name : 'ولا كلمة',
        h: card.hint || '',
        d: card.difficulty || 'متوسط'
      });
      relUrl = `reveal.html?d=${payload}`;
    }

    const settings = window.StorageService.getSettings();
    const customBase = (settings.qrBaseUrl || '').trim();
    if (customBase) {
      const normalized = customBase.endsWith('/') ? customBase : customBase + '/';
      return `${normalized}${relUrl}`;
    }

    try {
      return new URL(relUrl, window.location.href).href;
    } catch (_) {
      return relUrl;
    }
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  async function startMatch(matchConfig) {
    cleanup();
    const ids = matchConfig.categoryIds || [];
    const cards = [];
    const sourceGames = [];

    for (const catId of ids) {
      const cat = window.DataLoader.getCategoryById(catId);
      if (!cat) continue;
      const picked = await window.DataLoader.pickNextUnplayedGame('charades', catId);
      if (!picked.games.length) continue;

      const game = picked.games[picked.index];
      sourceGames.push({ category: cat, game });
      // Take 2 cards per selected category (1 for Team 1, 1 for Team 2 -> 12 turns across 6 categories)
      const slice = (game.cards || []).slice(0, 2);
      slice.forEach((c, cardIdx) => {
        cards.push({
          ...c,
          category: cat,
          gameIndex: picked.index,
          cardIndex: cardIdx,
          status: 'pending'
        });
      });
    }

    if (!cards.length) {
      window.App.toast('لا توجد بطاقات «ولا كلمة» للفئات المختارة.');
      return;
    }

    const enabled = matchConfig.enabledLifelines || { double: true, pit: true, call: true, two_answers: true };
    state = {
      matchTitle: matchConfig.matchTitle || 'تحدي الاستراحة',
      sourceGames,
      cards,
      currentCardIdx: 0,
      activeTurn: 'blue',
      revealedOnMain: false,
      timeLeft: matchConfig.roundTimerSec || 60,
      initialTime: matchConfig.roundTimerSec || 60,
      timerRunning: false,
      enabledLifelines: enabled,
      lifelines: {
        blue: { ...enabled },
        red: { ...enabled }
      },
      armedLifeline: null,
      finished: false
    };

    window.App.showGameView();
    window.App.setHeaderActiveTurn(state.activeTurn);
    render();
  }

  function armLifeline(team, type) {
    if (!state || state.finished) return;
    if (!state.lifelines[team][type]) return;
    const settings = window.StorageService.getSettings();
    const tName = team === 'blue' ? settings.blueTeamName : settings.redTeamName;

    if (type === 'call') {
      state.lifelines[team].call = false;
      state.timeLeft += 30;
      window.SoundFX.lifeline();
      window.App.toast(`📞 أُضيفت +30 ثانية لـ ${tName}!`);
      render();
      return;
    }

    if (state.armedLifeline && state.armedLifeline.team === team && state.armedLifeline.type === type) {
      state.armedLifeline = null;
    } else {
      state.armedLifeline = { team, type };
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
        window.App.toast('⏰ انتهى وقت التمثيل!');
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

  function renderTimerOnly() {
    const box = document.getElementById('chTimerBox');
    const disp = document.getElementById('chTimerDisplay');
    const toggleBtn = document.getElementById('chTimerToggle');
    if (!box || !disp || !toggleBtn || !state) return;
    disp.textContent = formatTime(state.timeLeft);
    toggleBtn.textContent = state.timerRunning ? '⏸ إيقاف' : '▶ ابدأ التمثيل';
    box.classList.toggle('urgent', state.timeLeft > 0 && state.timeLeft <= 10);
  }

  function completeCurrentCard(guessedCorrectly) {
    if (!state || state.finished) return;
    stopTimer();
    const card = state.cards[state.currentCardIdx];
    const team = state.activeTurn;
    const armed = state.armedLifeline;

    if (!guessedCorrectly && armed && armed.team === team && armed.type === 'two_answers') {
      state.lifelines[team].two_answers = false;
      state.armedLifeline = null;
      state.timeLeft = Math.max(state.timeLeft, 30);
      window.SoundFX.lifeline();
      window.App.toast('✌️ تم تفعيل محاولة إضافية (+30 ثانية) بدون خسارة الدور!');
      render();
      return;
    }

    card.status = guessedCorrectly ? 'guessed' : 'skipped';
    card.team = team;

    if (guessedCorrectly) {
      let pts = card.difficulty === 'صعب' ? 150 : 100;
      if (armed && armed.team === team && armed.type === 'double') {
        pts *= 2;
        state.lifelines[team].double = false;
        state.armedLifeline = null;
      } else if (armed && armed.team === team && armed.type === 'pit') {
        state.lifelines[team].pit = false;
        state.armedLifeline = null;
        const opp = team === 'blue' ? 'red' : 'blue';
        window.StorageService.addScore(opp, -Math.round(pts / 2));
        window.App.toast(`🕳️ حفرة ناجحة! خُصم ${Math.round(pts / 2)} نقطة من المنافس!`);
      } else if (armed && armed.team === team && armed.type === 'two_answers') {
        state.lifelines[team].two_answers = false;
        state.armedLifeline = null;
      }

      window.StorageService.addScore(team, pts);
      window.App.refreshScoreboard();
      window.SoundFX.reveal();
      window.App.toast(`🎉 بطل! +${pts} نقطة (${card.word})`);
    } else {
      window.SoundFX.wrong();
      window.App.toast(`⏭️ الكلمة كانت: ${card.word}`);
    }

    if (state.currentCardIdx + 1 < state.cards.length) {
      state.currentCardIdx += 1;
      state.activeTurn = team === 'blue' ? 'red' : 'blue';
      state.revealedOnMain = false;
      state.timeLeft = state.initialTime;
      window.App.setHeaderActiveTurn(state.activeTurn);
      render();
    } else {
      finishGame();
    }
  }

  function finishGame() {
    if (!state || state.finished) return;
    stopTimer();
    state.finished = true;
    const scores = window.StorageService.getScores();
    const winner = scores.blue > scores.red ? 'blue' : scores.red > scores.blue ? 'red' : 'draw';

    for (const sg of state.sourceGames) {
      window.StorageService.markGamePlayed({
        mode: 'charades',
        categoryId: sg.category.id,
        categoryName: sg.category.name,
        gameId: sg.game.id,
        gameTitle: sg.game.title,
        blueDelta: scores.blue,
        redDelta: scores.red,
        winner
      });
    }

    window.SoundFX.win();
    render();
    showWinnerModal(winner, scores);
  }

  function showWinnerModal(winner, scores) {
    const settings = window.StorageService.getSettings();
    const headline =
      winner === 'blue'
        ? `👑 بطل «${state.matchTitle}»: ${settings.blueTeamName}!`
        : winner === 'red'
          ? `👑 بطل «${state.matchTitle}»: ${settings.redTeamName}!`
          : `🤝 تعادل في «${state.matchTitle}»!`;

    window.Modals.open({
      title: '🏁 النتيجة النهائية — ولا كلمة',
      bodyHTML: `
        <div class="winner-trophy-box">
          <div class="winner-emoji">${winner === 'blue' ? '🔵🤫' : winner === 'red' ? '🔴🤫' : '🤝'}</div>
          <div class="winner-headline">${headline}</div>
        </div>
        <div class="form-grid-2">
          <div class="stat-kpi" style="background:#E8F1FF;">
            <div class="stat-kpi-val" style="color:#2E6CD1;">${scores.blue}</div>
            <div class="stat-kpi-lbl">🔵 ${settings.blueTeamName}</div>
          </div>
          <div class="stat-kpi" style="background:#FFECEA;">
            <div class="stat-kpi-val" style="color:#C84032;">${scores.red}</div>
            <div class="stat-kpi-lbl">🔴 ${settings.redTeamName}</div>
          </div>
        </div>
      `,
      footerHTML: `
        <button type="button" class="nb-btn nb-btn-cream" id="chWinHome">🏠 الرئيسية</button>
        <button type="button" class="nb-btn nb-btn-gold" id="chWinNew">🎮 مباراة جديدة</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#chWinHome')?.addEventListener('click', () => {
          window.Modals.close();
          window.App.showHomeView();
        });
        dialog.querySelector('#chWinNew')?.addEventListener('click', () => {
          window.Modals.close();
          window.App.showLobbyView('charades');
        });
      }
    });
  }

  function renderLifelinesBar(settings) {
    const enabledList = window.LIFELINE_CATALOG.filter((lf) => state.enabledLifelines[lf.id]);
    if (!enabledList.length) return '';

    const isArmed = (team, id) => state.armedLifeline && state.armedLifeline.team === team && state.armedLifeline.type === id;
    const renderBtns = (team) =>
      enabledList
        .map((lf) => {
          const avail = state.lifelines[team][lf.id];
          return `<button type="button" class="lifeline-chip ${isArmed(team, lf.id) ? 'armed' : ''}" data-ch-life="${team}:${lf.id}" ${!avail ? 'disabled' : ''}>${lf.icon} ${lf.name}</button>`;
        })
        .join('');

    return `
      <div class="sj-lifelines-bar">
        <div class="sj-lifeline-panel panel-blue">
          <span class="sj-lifeline-title">🔵 ${settings.blueTeamName}</span>
          <div class="sj-lifeline-btns">${renderBtns('blue')}</div>
        </div>
        <div class="sj-lifeline-panel panel-red">
          <span class="sj-lifeline-title">🔴 ${settings.redTeamName}</span>
          <div class="sj-lifeline-btns">${renderBtns('red')}</div>
        </div>
      </div>
    `;
  }

  function render() {
    const root = document.getElementById('gameView');
    if (!root || !state) return;

    const settings = window.StorageService.getSettings();
    const card = state.cards[state.currentCardIdx];
    const revealUrl = buildRevealUrl(card);
    let qrSVG = '';
    try {
      qrSVG = window.LocalQRCode.renderSVG(revealUrl, { fg: '#11372F', bg: '#FFFFFF', margin: 3 });
    } catch (_) {
      qrSVG = `<div style="padding:18px;font-weight:800;color:#B42318;">تعذر توليد الباركود</div>`;
    }

    const activeName = state.activeTurn === 'blue' ? settings.blueTeamName : settings.redTeamName;
    const ptsVal = card.difficulty === 'صعب' ? 150 : 100;

    const catStripHTML = state.sourceGames
      .map((sg, i) => {
        const isCurrentCat = sg.category.id === card.category.id;
        return `<span class="match-round-pill ${isCurrentCat ? 'current' : ''}" style="cursor:default;">${i + 1}. ${sg.category.name}</span>`;
      })
      .join('');

    root.innerHTML = `
      <div class="arena-topbar">
        <div class="arena-topbar-group">
          <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="chBackBtn">→ خروج للفئات</button>
          <span class="arena-cat-chip">🤫 ${state.matchTitle} — بطاقة ${state.currentCardIdx + 1}/${state.cards.length}</span>
          <span class="arena-cat-chip">
            ${window.App.renderCatIconHTML(card.category, 'dock')}
            <span>${card.category.name}</span>
          </span>
        </div>

        <div class="arena-topbar-group">
          <div class="turn-switcher">
            <button type="button" class="turn-btn ${state.activeTurn === 'blue' ? 'active-blue' : ''}" id="chTurnBlue">🔵 ${settings.blueTeamName}</button>
            <button type="button" class="turn-btn ${state.activeTurn === 'red' ? 'active-red' : ''}" id="chTurnRed">🔴 ${settings.redTeamName}</button>
          </div>

          <div class="timer-box ${state.timeLeft > 0 && state.timeLeft <= 10 ? 'urgent' : ''}" id="chTimerBox">
            <span>⏱️</span>
            <span class="timer-display" id="chTimerDisplay">${formatTime(state.timeLeft)}</span>
            <button type="button" class="timer-mini-btn" id="chTimerToggle">${state.timerRunning ? '⏸ إيقاف' : '▶ ابدأ التمثيل'}</button>
            <button type="button" class="timer-mini-btn" id="chTimerReset">↺</button>
          </div>
        </div>
      </div>

      <div class="match-rounds-strip">${catStripHTML}</div>
      ${renderLifelinesBar(settings)}

      <div class="charades-stage">
        <div class="charades-qr-panel">
          <div style="text-align:center;">
            <span class="top10-q-tag">📱 امسح الباركود بكاميرا الجوال</span>
            <h3 style="font-size:1.18rem;font-weight:900;margin-top:6px;">
              يمثّل الآن أحد أعضاء: <span style="color:${state.activeTurn === 'blue' ? '#2E6CD1' : '#C84032'};">${activeName}</span>
            </h3>
            <p style="font-size:0.86rem;font-weight:700;color:#2B534A;margin-top:4px;">
              يفتح الباركود شاشة الممثل السرية على جواله وحده!
            </p>
          </div>

          <div class="qr-frame">${qrSVG}</div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            <a class="nb-btn nb-btn-gold nb-btn-sm" href="${revealUrl}" target="_blank" rel="noopener">
              🔗 فتح شاشة الممثل السرية ↗
            </a>
            <div class="lan-url-row">
              <input type="text" class="lan-url-input" id="chLanBaseInput" value="${settings.qrBaseUrl || ''}" placeholder="اختياري للواي فاي: http://192.168.1.5:8000" />
              <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="chSaveLanBtn">تحديث QR</button>
            </div>
          </div>
        </div>

        <div class="charades-card-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <span style="font-weight:900;font-size:1.05rem;">🤫 بطاقة ${state.currentCardIdx + 1} من ${state.cards.length} (${card.category.name})</span>
            <span class="played-pill" style="background:#FFF3CC;border:2px solid #11372F;">
              الصعوبة: ${card.difficulty || 'متوسط'} • +${ptsVal} نقطة
            </span>
          </div>

          <div class="secret-word-box ${state.revealedOnMain ? 'revealed' : ''}">
            ${
              state.revealedOnMain
                ? `
                  <div style="font-size:0.85rem;font-weight:900;opacity:0.75;">الكلمة المطلوبة للتمثيل</div>
                  <div class="secret-word-main">${card.word}</div>
                  ${card.hint ? `<div class="secret-word-hint">💡 تلميح: ${card.hint}</div>` : ''}
                `
                : `
                  <div style="font-size:2.4rem;">🤫🔒</div>
                  <div style="font-size:1.15rem;font-weight:900;">الكلمة مخفية على الشاشة الرئيسية</div>
                  <div style="font-size:0.85rem;opacity:0.85;">امسح الباركود على اليمين أو اضغط «كشف الكلمة» بعد انتهاء المحاولة</div>
                `
            }
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            <button type="button" class="nb-btn nb-btn-cream" id="chToggleRevealBtn">
              ${state.revealedOnMain ? '🙈 إخفاء الكلمة عن الشاشة' : '👁️ كشف الكلمة على الشاشة'}
            </button>

            <div class="form-grid-2">
              <button type="button" class="nb-btn nb-btn-teal" id="chCorrectBtn" ${state.finished ? 'disabled' : ''}>
                ✅ عرفوها! (+${ptsVal} نقطة)
              </button>
              <button type="button" class="nb-btn nb-btn-red" id="chSkipBtn" ${state.finished ? 'disabled' : ''}>
                ⏭️ تخطي / انتهى الوقت
              </button>
            </div>
          </div>

          <div style="display:flex;justify-content:flex-end;border-top:2px solid #E2DDD0;padding-top:10px;">
            <button type="button" class="nb-btn nb-btn-dark nb-btn-sm" id="chFinishEarlyBtn">🏁 إنهاء المباراة الآن</button>
          </div>
        </div>
      </div>
    `;

    root.querySelector('#chBackBtn')?.addEventListener('click', () => {
      cleanup();
      window.App.showLobbyView('charades');
    });
    root.querySelector('#chTurnBlue')?.addEventListener('click', () => {
      state.activeTurn = 'blue';
      window.App.setHeaderActiveTurn('blue');
      render();
    });
    root.querySelector('#chTurnRed')?.addEventListener('click', () => {
      state.activeTurn = 'red';
      window.App.setHeaderActiveTurn('red');
      render();
    });
    root.querySelector('#chTimerToggle')?.addEventListener('click', toggleTimer);
    root.querySelector('#chTimerReset')?.addEventListener('click', resetTimer);
    root.querySelector('#chToggleRevealBtn')?.addEventListener('click', () => {
      state.revealedOnMain = !state.revealedOnMain;
      window.SoundFX.click();
      render();
    });
    root.querySelector('#chCorrectBtn')?.addEventListener('click', () => completeCurrentCard(true));
    root.querySelector('#chSkipBtn')?.addEventListener('click', () => completeCurrentCard(false));
    root.querySelector('#chFinishEarlyBtn')?.addEventListener('click', finishGame);
    root.querySelector('#chSaveLanBtn')?.addEventListener('click', () => {
      const val = root.querySelector('#chLanBaseInput')?.value.trim() || '';
      window.StorageService.saveSettings({ qrBaseUrl: val });
      window.SoundFX.click();
      window.App.toast(val ? '✅ تم تحديث رابط الباركود' : '✅ تم الرجوع للرابط الافتراضي');
      render();
    });
    root.querySelectorAll('[data-ch-life]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [team, type] = btn.getAttribute('data-ch-life').split(':');
        armLifeline(team, type);
      });
    });
  }

  return { startMatch, cleanup };
})();
