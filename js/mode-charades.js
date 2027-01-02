/**
 * mode-charades.js
 * Upgraded 6×6 «ولا كلمة» (Charades) Stadium Board — Matches Seen Jeem 100vh Layout!
 *  - 6 chosen categories × 6 difficulty/points tiles (200 سهل / 400 متوسط / 600 صعب)
 *  - Clicking any 200 / 400 / 600 tile opens a Full-Screen (100vw × 100vh) QR Acting Stage
 *  - Actor scans the local QR code (`reveal.html?c=...&g=...&i=...`) on their phone to see the secret scene/word
 *  - Full lifeline support (دبل ×2, حفرة الخصم, اتصال +30ث, جاوب جوابين), manual ±100 score controls,
 *    big centered «لمّة» logo in bottom bar, and permanent played-game tracking in `played_games_${email}`!
 */
window.CharadesMode = (function () {
  let state = null;
  let qTimer = null;

  function ico(name, size = 18) {
    return window.LammaIcons ? window.LammaIcons.svg(name, { size }) : '';
  }

  function stopQuestionTimer() {
    if (qTimer) {
      clearInterval(qTimer);
      qTimer = null;
    }
  }

  function closeFullscreenQR() {
    stopQuestionTimer();
    const overlay = document.getElementById('sjFullscreenOverlay');
    if (overlay) {
      overlay.hidden = true;
      overlay.innerHTML = '';
    }
    document.body.classList.remove('fs-question-open');
  }

  function cleanup() {
    closeFullscreenQR();
    window.App.setHeaderActiveTurn(null);
    state = null;
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function encodePayloadBase64Url(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function buildRevealUrl(col, card, cardIdx) {
    const builtin = window.BUILTIN_CATEGORIES || [];
    const bIdx = col.category ? builtin.findIndex((c) => c.id === col.category.id) : -1;

    let relUrl = '';
    if (bIdx !== -1 && typeof col.gameIndex === 'number' && typeof cardIdx === 'number') {
      relUrl = `reveal.html?c=${bIdx}&g=${col.gameIndex}&i=${cardIdx}`;
    } else {
      const payload = encodePayloadBase64Url({
        w: card.word,
        c: col.category ? col.category.name : 'ولا كلمة',
        h: card.hint || '',
        d: card.difficulty || 'متوسط',
        p: card.points || 200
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

  async function startMatch(matchConfig) {
    cleanup();
    const ids = matchConfig.categoryIds || [];
    const columns = [];
    const defaultPts = [200, 200, 400, 400, 600, 600];
    const defaultDiff = ['سهل', 'سهل', 'متوسط', 'متوسط', 'صعب', 'صعب'];

    for (const catId of ids) {
      const cat = window.DataLoader.getCategoryById(catId);
      if (!cat) continue;
      const picked = await window.DataLoader.pickNextUnplayedGame('charades', catId);
      if (!picked.games.length) continue;

      const game = picked.games[picked.index];
      columns.push({
        category: cat,
        games: picked.games,
        gameIndex: picked.index,
        game,
        cards: (game.cards || []).slice(0, 6).map((c, ci) => ({
          ...c,
          points: c.points || defaultPts[ci] || 200,
          difficulty: c.difficulty || defaultDiff[ci] || 'متوسط',
          uid: `${catId}_${ci}`,
          answered: false,
          winner: null
        }))
      });
    }

    if (!columns.length) {
      window.App.toast('لا توجد بطاقات «ولا كلمة» للفئات المختارة.');
      return;
    }

    const enabled = matchConfig.enabledLifelines || { double: true, pit: true, call: true, two_answers: true };
    state = {
      matchTitle: matchConfig.matchTitle || 'تحدي الاستراحة',
      roundTimerSec: matchConfig.roundTimerSec || 60,
      enabledLifelines: enabled,
      columns,
      activeTurn: 'blue',
      finished: false,
      armedLifeline: null,
      lifelines: {
        blue: { ...enabled },
        red: { ...enabled }
      }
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

    if (state.armedLifeline && state.armedLifeline.team === team && state.armedLifeline.type === type) {
      state.armedLifeline = null;
    } else {
      state.armedLifeline = { team, type };
      window.SoundFX.lifeline();
      const meta = window.LIFELINE_CATALOG.find((x) => x.id === type);
      window.App.toast(`تم تجهيز «${meta?.name || type}» لـ ${tName} للتمثيل القادم!`, meta?.iconKey || 'bolt');
    }
    render();
  }

  function openQRModal(colIdx, cIdx) {
    if (!state || state.finished) return;
    const col = state.columns[colIdx];
    const card = col.cards[cIdx];
    if (!card || card.answered) return;

    const overlay = document.getElementById('sjFullscreenOverlay');
    if (!overlay) return;

    closeFullscreenQR();

    const settings = window.StorageService.getSettings();
    const armed = state.armedLifeline;
    const initialTime = state.roundTimerSec + (armed && armed.type === 'call' ? 30 : 0);
    let timeLeft = initialTime;
    let timerRunning = false; // Actor scans QR first, then clicks Start Acting
    let wordShownOnMain = false;

    const bluePts = armed && armed.type === 'double' && armed.team === 'blue' ? card.points * 2 : card.points;
    const redPts = armed && armed.type === 'double' && armed.team === 'red' ? card.points * 2 : card.points;

    let lifelineBanner = '';
    if (armed) {
      const armedTeamName = armed.team === 'blue' ? settings.blueTeamName : settings.redTeamName;
      if (armed.type === 'double') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-gold">${ico('bolt', 18)} <strong>دبل النقاط ×2 مفعّل لـ ${armedTeamName}!</strong> يحصل على <strong>${card.points * 2} نقطة</strong> عند التخمين الصحيح!</div>`;
      } else if (armed.type === 'pit') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-red">${ico('pit', 18)} <strong>حفرة الخصم مفعّلة لـ ${armedTeamName}!</strong> عند التخمين الصحيح يُخصم ${Math.round(card.points / 2)} نقطة من المنافس!</div>`;
      } else if (armed.type === 'call') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-mint">${ico('phone', 18)} <strong>وقت إضافي لـ ${armedTeamName}!</strong> أُضيفت +30 ثانية تلقائياً لوقت التمثيل!</div>`;
      } else if (armed.type === 'two_answers') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-blue">${ico('two', 18)} <strong>جاوب جوابين مفعّلة لـ ${armedTeamName}!</strong> يحق للفريق محاولتان للتخمين!</div>`;
      }
    }

    const catIconHTML = col.category.icon
      ? `<img class="sj-fs-cat-icon" src="${col.category.icon}" alt="${col.category.name}" style="object-fit: contain" />`
      : `<span>${ico(col.category.iconKey || col.category.emoji || 'shush', 20)}</span>`;

    const revealUrl = buildRevealUrl(col, card, cIdx);
    const qrSvg = window.LocalQRCode ? window.LocalQRCode.renderSVG(revealUrl) : '';
    const diffBadgeCls = card.points === 600 ? 'diff-hard' : card.points === 400 ? 'diff-med' : 'diff-easy';

    window.SoundFX.click();

    overlay.innerHTML = `
      <!-- Fullscreen Top Bar -->
      <header class="sj-fs-header">
        <div class="sj-fs-header-right">
          <div class="sj-fs-cat-pill">
            ${catIconHTML}
            <span>${col.category.name} — ${card.points} نقطة (${card.difficulty})</span>
          </div>
          <span class="sj-fs-turn-pill ${state.activeTurn === 'blue' ? 'turn-blue' : 'turn-red'}">
            <span class="team-dot ${state.activeTurn === 'blue' ? 'dot-blue' : 'dot-red'}" aria-hidden="true"></span>
            <span>دور ${state.activeTurn === 'blue' ? settings.blueTeamName : settings.redTeamName}</span>
          </span>
        </div>

        <div class="sj-fs-timer-group">
          <div class="sj-fs-timer-pill" id="chQTimerBox">
            <span class="sj-fs-timer-icon" aria-hidden="true">${ico('timer', 22)}</span>
            <span class="sj-fs-timer-val" id="chQTimerVal">${formatMMSS(timeLeft)}</span>
          </div>
          <button type="button" class="sj-fs-icon-btn ch-timer-play-btn" id="chQTimerToggle" title="بدء / إيقاف المؤقت">${ico('play', 15)} ابدأ التمثيل</button>
          <button type="button" class="sj-fs-icon-btn" id="chQTimerReset" title="إعادة ضبط المؤقت">↻</button>
          <button type="button" class="sj-fs-icon-btn sj-fs-boost-btn" id="chQCallBoost" title="إضافة 30 ثانية">+30ث</button>
        </div>

        <div class="sj-fs-header-left">
          <button type="button" class="sj-fs-close-btn" id="chFsCloseBtn">
            <span class="sj-fs-close-x" aria-hidden="true">${ico('close', 16)}</span>
            <span>إغلاق</span>
          </button>
        </div>
      </header>

      <!-- Fullscreen Center QR Acting Stage -->
      <section class="sj-fs-main ch-fs-main">
        ${lifelineBanner}

        <div class="sj-fs-question-card ch-qr-stage-card">
          <div class="ch-qr-stage-layout">
            <div class="ch-qr-code-column">
              <span class="ch-diff-pill ${diffBadgeCls}">${ico('shush', 17)} ${card.difficulty} — ${card.points} نقطة</span>
              <div class="ch-qr-frame" id="chQrFrame">${qrSvg}</div>
              <div class="ch-qr-scan-note">${ico('mobile', 17)} وجّه كاميرا جوال <strong>الممثّل فقط</strong> لمسح الباركود</div>
            </div>

            <div class="ch-qr-info-column">
              <img class="ch-stage-mascot" src="assets/characters/shush.png" alt="ولا كلمة" style="object-fit: contain" />
              <h2 class="ch-stage-heading">امسح الباركود وابدأ التمثيل الصامت!</h2>
              <p class="ch-stage-sub">ممنوع الكلام أو الإشارة للحروف — الإيماءات والحركات فقط. بعد ما يمسح الممثل الباركود اضغط «ابدأ التمثيل».</p>

              <div class="sj-fs-answer-box ch-secret-reveal-box" id="chSecretBox" hidden>
                <div class="sj-fs-answer-lbl">الكلمة / المشهد السري</div>
                <div class="sj-fs-answer-val">${card.word}</div>
                ${card.hint ? `<div class="ch-secret-hint">${ico('lightbulb', 17)} تلميح التمثيل: ${card.hint}</div>` : ''}
              </div>

              <div class="ch-stage-tools">
                <button type="button" class="sj-fs-hint-btn" id="chToggleSecretBtn">${ico('eye', 17)} كشف الكلمة على الشاشة</button>
                <a class="sj-fs-hint-btn ch-open-link" href="${revealUrl}" target="_blank" rel="noopener">${ico('mobile', 17)} فتح صفحة الممثل</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Fullscreen Bottom Award Bar -->
      <footer class="sj-fs-footer">
        <button type="button" class="sj-fs-award-btn award-blue" id="chAwardBlue">
          <span class="team-dot dot-blue" aria-hidden="true"></span>
          <span>${ico('celebrate', 18)} ${settings.blueTeamName} عرفها (+${bluePts})</span>
        </button>
        <button type="button" class="sj-fs-award-btn award-red" id="chAwardRed">
          <span class="team-dot dot-red" aria-hidden="true"></span>
          <span>${ico('celebrate', 18)} ${settings.redTeamName} عرفها (+${redPts})</span>
        </button>
        <button type="button" class="sj-fs-award-btn award-none" id="chAwardNone">
          <span class="team-dot dot-none" aria-hidden="true"></span>
          <span>${ico('skip', 16)} لا أحد عرفها</span>
        </button>
      </footer>
    `;

    overlay.hidden = false;
    document.body.classList.add('fs-question-open');

    const timerValEl = overlay.querySelector('#chQTimerVal');
    const timerBoxEl = overlay.querySelector('#chQTimerBox');
    const toggleBtn = overlay.querySelector('#chQTimerToggle');

    const startTick = () => {
      stopQuestionTimer();
      qTimer = setInterval(() => {
        if (!timerRunning) return;
        timeLeft -= 1;
        if (timerValEl) timerValEl.textContent = formatMMSS(timeLeft);
        if (timeLeft <= 10 && timeLeft > 0) {
          timerBoxEl?.classList.add('urgent');
          window.SoundFX.tick();
        }
        if (timeLeft <= 0) {
          stopQuestionTimer();
          timerRunning = false;
          window.SoundFX.timeout();
          if (toggleBtn) toggleBtn.innerHTML = `${ico('play', 15)} إعادة البدء`;
          window.App.toast('انتهى وقت التمثيل!', 'alarm');
        }
      }, 1000);
    };

    toggleBtn?.addEventListener('click', () => {
      if (timeLeft <= 0) {
        timeLeft = initialTime;
        if (timerValEl) timerValEl.textContent = formatMMSS(timeLeft);
        timerBoxEl?.classList.remove('urgent');
      }
      timerRunning = !timerRunning;
      toggleBtn.innerHTML = timerRunning ? `${ico('pause', 15)} إيقاف` : `${ico('play', 15)} متابعة`;
      if (timerRunning) startTick();
      else stopQuestionTimer();
      window.SoundFX.click();
    });

    overlay.querySelector('#chQTimerReset')?.addEventListener('click', () => {
      stopQuestionTimer();
      timerRunning = false;
      timeLeft = initialTime;
      if (timerValEl) timerValEl.textContent = formatMMSS(timeLeft);
      timerBoxEl?.classList.remove('urgent');
      if (toggleBtn) toggleBtn.innerHTML = `${ico('play', 15)} ابدأ التمثيل`;
      window.SoundFX.click();
    });

    overlay.querySelector('#chQCallBoost')?.addEventListener('click', () => {
      timeLeft += 30;
      if (timerValEl) timerValEl.textContent = formatMMSS(timeLeft);
      timerBoxEl?.classList.remove('urgent');
      window.SoundFX.lifeline();
      window.App.toast('+30 ثانية إضافية!', 'phone');
    });

    overlay.querySelector('#chToggleSecretBtn')?.addEventListener('click', () => {
      wordShownOnMain = !wordShownOnMain;
      const box = overlay.querySelector('#chSecretBox');
      const btn = overlay.querySelector('#chToggleSecretBtn');
      if (box) box.hidden = !wordShownOnMain;
      if (btn) btn.innerHTML = wordShownOnMain ? `${ico('eyeOff', 17)} إخفاء الكلمة` : `${ico('eye', 17)} كشف الكلمة على الشاشة`;
      window.SoundFX.click();
    });

    overlay.querySelector('#chFsCloseBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      closeFullscreenQR();
    });

    const settle = (winnerTeam) => {
      closeFullscreenQR();
      card.answered = true;
      card.winner = winnerTeam;

      if (armed) {
        state.lifelines[armed.team][armed.type] = false;
      }

      if (winnerTeam === 'blue' || winnerTeam === 'red') {
        const gained = armed && armed.type === 'double' && armed.team === winnerTeam ? card.points * 2 : card.points;
        window.StorageService.addScore(winnerTeam, gained);

        if (armed && armed.type === 'pit' && armed.team === winnerTeam) {
          const opp = winnerTeam === 'blue' ? 'red' : 'blue';
          const pen = Math.round(card.points / 2);
          window.StorageService.addScore(opp, -pen);
          window.App.toast(`حفرة ناجحة! خُصم ${pen} نقطة من المنافس!`, 'pit');
        }

        window.App.refreshScoreboard();
        window.SoundFX.reveal();
        const tName = winnerTeam === 'blue' ? settings.blueTeamName : settings.redTeamName;
        window.App.toast(`+${gained} نقطة لـ ${tName}! (${card.word})`, 'celebrate');
      } else {
        window.SoundFX.wrong();
        window.App.toast(`الكلمة كانت: ${card.word}`, 'skip');
      }

      state.armedLifeline = null;
      state.activeTurn = state.activeTurn === 'blue' ? 'red' : 'blue';
      window.App.setHeaderActiveTurn(state.activeTurn);

      const allDone = state.columns.every((c) => c.cards.every((x) => x.answered));
      if (allDone) {
        finishBoard();
      } else {
        render();
      }
    };

    overlay.querySelector('#chAwardBlue')?.addEventListener('click', () => settle('blue'));
    overlay.querySelector('#chAwardRed')?.addEventListener('click', () => settle('red'));
    overlay.querySelector('#chAwardNone')?.addEventListener('click', () => settle('none'));
  }

  function finishBoard() {
    if (!state || state.finished) return;
    closeFullscreenQR();
    state.finished = true;

    const scores = window.StorageService.getScores();
    const winner = scores.blue > scores.red ? 'blue' : scores.red > scores.blue ? 'red' : 'draw';

    for (const col of state.columns) {
      window.StorageService.markGamePlayed({
        mode: 'charades',
        categoryId: col.category.id,
        categoryName: col.category.name,
        gameId: col.game.id,
        gameTitle: col.game.title,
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
        ? `${ico('crown', 22)} بطل «${state.matchTitle}»: ${settings.blueTeamName}!`
        : winner === 'red'
          ? `${ico('crown', 22)} بطل «${state.matchTitle}»: ${settings.redTeamName}!`
          : `${ico('handshake', 22)} تعادل مثير في «${state.matchTitle}»!`;

    window.Modals.open({
      title: `${ico('flag', 20)} النتيجة النهائية — ولا كلمة`,
      bodyHTML: `
        <div class="winner-trophy-box">
          <div class="winner-emoji">${winner === 'blue' ? `${ico('teamBlue', 36)}${ico('shush', 44)}` : winner === 'red' ? `${ico('teamRed', 36)}${ico('shush', 44)}` : ico('handshake', 46)}</div>
          <div class="winner-headline">${headline}</div>
        </div>
        <div class="form-grid-2">
          <div class="stat-kpi" style="background:#E8F1FF;">
            <div class="stat-kpi-val" style="color:#2E6CD1;">${scores.blue}</div>
            <div class="stat-kpi-lbl">${ico('teamBlue', 15)} ${settings.blueTeamName}</div>
          </div>
          <div class="stat-kpi" style="background:#FFECEA;">
            <div class="stat-kpi-val" style="color:#C84032;">${scores.red}</div>
            <div class="stat-kpi-lbl">${ico('teamRed', 15)} ${settings.redTeamName}</div>
          </div>
        </div>
      `,
      footerHTML: `
        <button type="button" class="nb-btn nb-btn-cream" id="chWinHome">${ico('home', 17)} الرئيسية</button>
        <button type="button" class="nb-btn nb-btn-gold" id="chWinNew">${ico('gamepad', 18)} مباراة جديدة</button>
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

  function renderCircularLifelines(team) {
    const enabledList = window.LIFELINE_CATALOG.filter((lf) => state.enabledLifelines[lf.id]);
    if (!enabledList.length) return '';
    const isArmed = (id) => state.armedLifeline && state.armedLifeline.team === team && state.armedLifeline.type === id;

    const btns = enabledList
      .map((lf) => {
        const avail = state.lifelines[team][lf.id];
        return `
          <button type="button"
            class="sj-life-circle ${isArmed(lf.id) ? 'armed' : ''}"
            data-ch-life="${team}:${lf.id}"
            title="${lf.name}: ${lf.desc}"
            aria-label="${lf.name}"
            ${!avail ? 'disabled' : ''}>
            <span>${lf.icon}</span>
          </button>
        `;
      })
      .join('');

    return `
      <div class="sj-bot-lifelines">
        <span class="sj-bot-life-lbl">وسائل المساعدة</span>
        <div class="sj-bot-life-row">${btns}</div>
      </div>
    `;
  }

  function renderTileBtn(colIdx, cIdx, card, wingSide) {
    if (!card) return '';
    const wonCls = card.answered
      ? card.winner === 'blue'
        ? 'won-blue'
        : card.winner === 'red'
          ? 'won-red'
          : 'won-none'
      : `pts-${card.points}`;
    const dot = card.answered
      ? `<span class="sj-answered-mark">${ico(card.winner === 'blue' ? 'teamBlue' : card.winner === 'red' ? 'teamRed' : 'teamNeutral', 16)}</span>`
      : '';

    return `
      <button type="button" class="sj-tile sj-wing-btn ${wingSide} ${wonCls}" data-ch-tile="${colIdx}:${cIdx}" title="ولا كلمة — ${card.points} نقطة (${card.difficulty})" ${card.answered ? 'disabled' : ''}>
        <span class="sj-tile-pts">${card.points}</span>
        ${dot}
      </button>
    `;
  }

  function adjustManualScore(team, delta) {
    window.StorageService.addScore(team, delta);
    window.App.refreshScoreboard();
    window.SoundFX.click();
    render();
  }

  function render() {
    const root = document.getElementById('gameView');
    if (!root || !state) return;

    const settings = window.StorageService.getSettings();
    const scores = window.StorageService.getScores();
    const totalC = state.columns.reduce((s, c) => s + c.cards.length, 0);
    const doneC = state.columns.reduce((s, c) => s + c.cards.filter((x) => x.answered).length, 0);
    const activeName = state.activeTurn === 'blue' ? settings.blueTeamName : settings.redTeamName;

    const podsHTML = state.columns
      .map((col, colIdx) => {
        const bigIconHTML = col.category.icon
          ? `<img class="sj-pod-icon" src="${col.category.icon}" alt="${col.category.name}" style="object-fit: contain" />`
          : `<div class="sj-pod-emoji">${ico(col.category.iconKey || col.category.emoji || 'shush', 44)}</div>`;

        const rightIndices = [0, 2, 4].filter((i) => i < col.cards.length);
        const leftIndices = [1, 3, 5].filter((i) => i < col.cards.length);

        const rightColHTML = rightIndices.map((ci) => renderTileBtn(colIdx, ci, col.cards[ci], 'wing-right')).join('');
        const leftColHTML = leftIndices.map((ci) => renderTileBtn(colIdx, ci, col.cards[ci], 'wing-left')).join('');

        return `
          <div class="sj-pod sj-cat-column">
            <div class="sj-wing sj-wing-right">${rightColHTML}</div>
            <div class="sj-pod-center">
              <div class="sj-pod-art">${bigIconHTML}</div>
              <div class="sj-pod-label">${col.category.name}</div>
            </div>
            <div class="sj-wing sj-wing-left">${leftColHTML}</div>
          </div>
        `;
      })
      .join('');

    root.innerHTML = `
      <div class="sj-stadium ch-stadium">
        <!-- Slim Single Top Bar (Identical to Seen Jeem Board) -->
        <header class="sj-stadium-topbar">
          <div class="sj-top-right">
            <button type="button" class="sj-top-logo-btn" id="chLogoHomeBtn" title="العودة للرئيسية">
              <img src="assets/icons/lammah_logo.png" alt="لمّة" style="object-fit: contain" />
            </button>
            <button type="button" class="sj-turn-toggle-pill ${state.activeTurn === 'blue' ? 'turn-blue' : 'turn-red'}" id="chToggleTurnBtn" title="اضغط لتبديل الدور بين الفريقين">
              <span>⇄</span>
              <span>دور فريق: ${activeName}</span>
            </button>
          </div>

          <div class="sj-top-center">
            <span class="sj-top-match-title">${ico('shush', 19)} ${state.matchTitle}</span>
            <span class="sj-top-progress">${doneC} / ${totalC}</span>
          </div>

          <div class="sj-top-left">
            <button type="button" class="sj-top-action-btn action-finish" id="chFinishBtn">${ico('flag', 16)} انتهاء اللعبة</button>
            <button type="button" class="sj-top-action-btn" id="chBackBtn">${ico('back', 16)} الرجوع للفئات</button>
            <button type="button" class="sj-top-action-btn" id="chExitHomeBtn">${ico('exit', 16)} خروج</button>
          </div>
        </header>

        <!-- Full-Viewport 3×2 Winged Category Pods (200 / 400 / 600 QR Cards) -->
        <section class="sj-board-grid" aria-label="لوحة ولا كلمة">
          ${podsHTML}
        </section>

        <!-- Bottom Scoreboards + Centered Big Lammah Logo + Circular Lifelines -->
        <footer class="sj-stadium-bottom">
          <div class="sj-bot-side side-blue">
            <div class="sj-bot-team-box ${state.activeTurn === 'blue' ? 'is-active' : ''}">
              <button type="button" class="sj-bot-team-name blue" id="chBotBlueName">${settings.blueTeamName}</button>
              <div class="sj-bot-score-ctrl">
                <button type="button" class="sj-score-step" data-ch-step="blue:100" title="إضافة 100 نقطة">+</button>
                <span class="sj-bot-score-val" id="chBotBlueScore">${scores.blue}</span>
                <button type="button" class="sj-score-step" data-ch-step="blue:-100" title="خصم 100 نقطة">−</button>
              </div>
            </div>
            ${renderCircularLifelines('blue')}
          </div>

          <div class="sj-bot-brand-center" aria-label="لمّة">
            <img src="assets/icons/lammah_logo.png" alt="لمّة" style="object-fit: contain" />
          </div>

          <div class="sj-bot-side side-red">
            ${renderCircularLifelines('red')}
            <div class="sj-bot-team-box ${state.activeTurn === 'red' ? 'is-active' : ''}">
              <button type="button" class="sj-bot-team-name red" id="chBotRedName">${settings.redTeamName}</button>
              <div class="sj-bot-score-ctrl">
                <button type="button" class="sj-score-step" data-ch-step="red:100" title="إضافة 100 نقطة">+</button>
                <span class="sj-bot-score-val" id="chBotRedScore">${scores.red}</span>
                <button type="button" class="sj-score-step" data-ch-step="red:-100" title="خصم 100 نقطة">−</button>
              </div>
            </div>
          </div>
        </footer>
      </div>
    `;

    root.querySelector('#chBackBtn')?.addEventListener('click', () => {
      cleanup();
      window.App.showLobbyView('charades');
    });
    root.querySelector('#chExitHomeBtn')?.addEventListener('click', () => {
      cleanup();
      window.App.showHomeView();
    });
    root.querySelector('#chLogoHomeBtn')?.addEventListener('click', () => {
      cleanup();
      window.App.showHomeView();
    });
    root.querySelector('#chToggleTurnBtn')?.addEventListener('click', () => {
      state.activeTurn = state.activeTurn === 'blue' ? 'red' : 'blue';
      window.App.setHeaderActiveTurn(state.activeTurn);
      window.SoundFX.click();
      render();
    });
    root.querySelector('#chBotBlueName')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openTeamEditorModal();
    });
    root.querySelector('#chBotRedName')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openTeamEditorModal();
    });
    root.querySelectorAll('[data-ch-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [team, deltaStr] = btn.getAttribute('data-ch-step').split(':');
        adjustManualScore(team, Number(deltaStr));
      });
    });
    root.querySelector('#chFinishBtn')?.addEventListener('click', () => {
      const sc = window.StorageService.getScores();
      if (state.finished) showWinnerModal(sc.blue > sc.red ? 'blue' : sc.red > sc.blue ? 'red' : 'draw', sc);
      else finishBoard();
    });
    root.querySelectorAll('[data-ch-life]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [team, type] = btn.getAttribute('data-ch-life').split(':');
        armLifeline(team, type);
      });
    });
    root.querySelectorAll('[data-ch-tile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [cIdx, cardIdx] = btn.getAttribute('data-ch-tile').split(':').map(Number);
        openQRModal(cIdx, cardIdx);
      });
    });
  }

  return { startMatch, cleanup };
})();
