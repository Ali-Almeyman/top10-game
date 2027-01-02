/**
 * mode-seen-jeem.js
 * Complete 6-Category × 6-Question (36 Questions) Seen Jeem Match Engine (Screen 4):
 *  - 3×2 board where each category card has 3 horizontal columns:
 *      Right: 200 / 400 / 600 | Center: Large official PNG logo + title | Left: 200 / 400 / 600
 *  - Dedicated Fullscreen Question View (100vw × 100vh) replacing the small modal:
 *      Top bar (Category + pts, Turn badge, Large digital MM:SS timer + Pause/Reset/+30s, Close),
 *      Center big readable question box (with Huroof golden hex & Guess-the-Player cumulative clues),
 *      Reveal Answer + Hint buttons, and Full-Width Bottom Award Bar (Blue / Red / None).
 *  - Supports all 4 configurable lifelines (double ×2, pit, call +30s, two_answers)
 *  - Permanently saves played category games in `played_games_${email}`
 */
window.SeenJeemMode = (function () {
  let state = null;
  let qTimer = null;
  let escHandler = null;

  function ico(name, size = 18) {
    return window.LammaIcons ? window.LammaIcons.svg(name, { size }) : '';
  }

  function stopQuestionTimer() {
    if (qTimer) {
      clearInterval(qTimer);
      qTimer = null;
    }
  }

  function formatMMSS(totalSec) {
    const safe = Math.max(0, Number(totalSec) || 0);
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function closeFullscreenQuestion() {
    stopQuestionTimer();
    if (escHandler) {
      document.removeEventListener('keydown', escHandler);
      escHandler = null;
    }
    const overlay = document.getElementById('sjFullscreenOverlay');
    if (overlay) {
      overlay.hidden = true;
      overlay.innerHTML = '';
    }
    document.body.classList.remove('fs-question-open');
  }

  function cleanup() {
    closeFullscreenQuestion();
    window.App.setHeaderActiveTurn(null);
    state = null;
  }

  async function startMatch(matchConfig) {
    cleanup();
    const ids = matchConfig.categoryIds || [];
    const columns = [];

    for (const catId of ids) {
      if (catId === 'silent-anime') continue;
      const cat = window.DataLoader.getCategoryById(catId);
      if (!cat || (Array.isArray(cat.excludedModes) && cat.excludedModes.includes('seen_jeem'))) continue;
      const picked = await window.DataLoader.pickNextUnplayedGame('seen_jeem', catId);
      if (!picked.games.length) continue;

      const game = picked.games[picked.index];
      columns.push({
        category: cat,
        games: picked.games,
        gameIndex: picked.index,
        game,
        questions: (game.questions || []).slice(0, 6).map((q, qi) => ({
          ...q,
          uid: `${catId}_${qi}`,
          answered: false,
          winner: null
        }))
      });
    }

    if (!columns.length) {
      window.App.toast('لا توجد أسئلة متوفرة للفئات المختارة.');
      return;
    }

    const enabled = matchConfig.enabledLifelines || { double: true, pit: true, call: true, two_answers: true };
    state = {
      matchTitle: matchConfig.matchTitle || 'تحدي الاستراحة',
      roundTimerSec: matchConfig.roundTimerSec || 45,
      enabledLifelines: enabled,
      columns,
      activeTurn: 'blue',
      roundBlue: 0,
      roundRed: 0,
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
      window.App.toast(`تم تجهيز «${meta?.name || type}» لـ ${tName} للسؤال القادم!`, meta?.iconKey || 'bolt');
    }
    render();
  }

  function openQuestionModal(colIdx, qIdx) {
    if (!state || state.finished) return;
    const col = state.columns[colIdx];
    const q = col.questions[qIdx];
    if (!q || q.answered) return;

    const overlay = document.getElementById('sjFullscreenOverlay');
    if (!overlay) return;

    closeFullscreenQuestion();

    const settings = window.StorageService.getSettings();
    const armed = state.armedLifeline;
    const initialTime = state.roundTimerSec + (armed && armed.type === 'call' ? 30 : 0);
    let timeLeft = initialTime;
    let timerRunning = true;
    let hintShown = !!(armed && armed.type === 'call');

    const bluePts = armed && armed.type === 'double' && armed.team === 'blue' ? q.points * 2 : q.points;
    const redPts = armed && armed.type === 'double' && armed.team === 'red' ? q.points * 2 : q.points;

    let lifelineBanner = '';
    if (armed) {
      const armedTeamName = armed.team === 'blue' ? settings.blueTeamName : settings.redTeamName;
      if (armed.type === 'double') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-gold">${ico('bolt', 18)} <strong>دبل النقاط ×2 مفعّل لـ ${armedTeamName}!</strong> يحصل على <strong>${q.points * 2} نقطة</strong> عند الإجابة الصحيحة (والخصم على ${q.points} نقطة).</div>`;
      } else if (armed.type === 'pit') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-red">${ico('pit', 18)} <strong>حفرة الخصم مفعّلة لـ ${armedTeamName}!</strong> عند إجابته الصحيحة يُخصم ${Math.round(q.points / 2)} نقطة من المنافس!</div>`;
      } else if (armed.type === 'call') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-mint">${ico('phone', 18)} <strong>تلميح / اتصال بصديق لـ ${armedTeamName}!</strong> أُضيفت +30 ثانية وفُتح التلميح تلقائياً!</div>`;
      } else if (armed.type === 'two_answers') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-blue">${ico('two', 18)} <strong>جاوب جوابين مفعّلة لـ ${armedTeamName}!</strong> يحق للفريق محاولتان للإجابة!</div>`;
      }
    }

    const catIconHTML = col.category.icon
      ? `<img class="sj-fs-cat-icon" src="${col.category.icon}" alt="${col.category.name}" style="object-fit: contain" />`
      : `<span>${ico(col.category.iconKey || col.category.emoji || 'chat', 20)}</span>`;

    window.SoundFX.click();

    overlay.innerHTML = `
      <!-- Fullscreen Top Bar -->
      <header class="sj-fs-header">
        <div class="sj-fs-header-right">
          <div class="sj-fs-cat-pill">
            ${catIconHTML}
            <span>${col.category.name} — سؤال ${q.points} نقطة</span>
          </div>
          <span class="sj-fs-turn-pill ${state.activeTurn === 'blue' ? 'turn-blue' : 'turn-red'}">
            <span class="team-dot ${state.activeTurn === 'blue' ? 'dot-blue' : 'dot-red'}" aria-hidden="true"></span>
            <span>دور ${state.activeTurn === 'blue' ? settings.blueTeamName : settings.redTeamName}</span>
          </span>
        </div>

        <div class="sj-fs-timer-group">
          <div class="sj-fs-timer-pill" id="sjQTimerBox">
            <span class="sj-fs-timer-icon" aria-hidden="true">${ico('timer', 22)}</span>
            <span class="sj-fs-timer-val" id="sjQTimerVal">${formatMMSS(timeLeft)}</span>
          </div>
          <button type="button" class="sj-fs-icon-btn" id="sjQTimerReset" title="إعادة ضبط المؤقت">↻</button>
          <button type="button" class="sj-fs-icon-btn" id="sjQTimerPause" title="إيقاف / استئناف المؤقت">${ico('pause', 16)}</button>
          <button type="button" class="sj-fs-icon-btn sj-fs-boost-btn" id="sjQCallBoost" title="إضافة 30 ثانية">+30ث</button>
        </div>

        <div class="sj-fs-header-left">
          <button type="button" class="sj-fs-close-btn" id="sjFsCloseBtn">
            <span class="sj-fs-close-x" aria-hidden="true">${ico('close', 16)}</span>
            <span>إغلاق</span>
          </button>
        </div>
      </header>

      <!-- Fullscreen Center Question Stage -->
      <section class="sj-fs-main">
        ${lifelineBanner}

        <div class="sj-fs-question-card">
          <span class="sj-fs-q-badge">السؤال</span>

          ${
            q.letter && String(q.letter).trim()
              ? `
                <div class="huroof-letter-stage" aria-label="حرف الإجابة">
                  <div class="huroof-hex-glow">
                    <div class="huroof-hex-frame">
                      <div class="huroof-hex-inner">
                        <span class="huroof-hex-char">${String(q.letter).trim()}</span>
                      </div>
                    </div>
                  </div>
                  <div class="huroof-letter-caption">الإجابة تبدأ بحرف: <strong>(${String(q.letter).trim()})</strong></div>
                </div>
              `
              : ''
          }

          <div class="sj-fs-q-text">${q.question}</div>

          ${
            Array.isArray(q.clues) && q.clues.length
              ? `
                <div class="gtp-clues-stage" id="gtpCluesStage">
                  ${q.clues
                    .map(
                      (cl, idx) => `
                        <div class="gtp-clue-card" data-clue-idx="${idx}" ${idx === 0 ? '' : 'hidden'}>
                          <span class="gtp-clue-num">تلميح ${idx + 1}</span>
                          <span class="gtp-clue-text">${cl}</span>
                        </div>
                      `
                    )
                    .join('')}
                  <div class="gtp-clue-actions" id="gtpClueActions">
                    ${
                      q.clues.length > 1
                        ? `
                          <button type="button" class="nb-btn nb-btn-gold nb-btn-sm" id="gtpNextClueBtn">${ico('plus', 15)} كشف التلميح التالي (2 / ${q.clues.length})</button>
                          <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="gtpRevealAllCluesBtn">${ico('eye', 16)} كشف كل التلميحات</button>
                        `
                        : ''
                    }
                  </div>
                </div>
              `
              : ''
          }

          ${
            q.question_image
              ? `<div class="sj-qa-img-wrap"><img class="sj-qa-img" src="${q.question_image}" alt="صورة السؤال" style="object-fit: contain" /></div>`
              : ''
          }

          <div class="sj-fs-hint-box" id="sjHintBox" ${hintShown ? '' : 'hidden'}>
            ${ico('lightbulb', 18)} تلميح: ${q.hint || 'لا يوجد تلميح لهذا السؤال'}
          </div>

          <div class="sj-fs-answer-box" id="sjAnswerBox" hidden>
            <div class="sj-fs-answer-lbl">الإجابة الصحيحة</div>
            <div class="sj-fs-answer-val">${q.answer}</div>
            ${
              q.answer_image
                ? `<div class="sj-qa-img-wrap"><img class="sj-qa-img" src="${q.answer_image}" alt="${q.answer}" style="object-fit: contain" /></div>`
                : ''
            }
          </div>
        </div>

        <div class="sj-fs-mid-actions">
          <button type="button" class="sj-fs-reveal-btn" id="sjRevealAnsBtn">${ico('key', 18)} إظهار الإجابة الصحيحة</button>
          ${q.hint ? `<button type="button" class="sj-fs-hint-btn" id="sjShowHintBtn">${hintShown ? 'إخفاء التلميح' : `${ico('lightbulb', 17)} عرض تلميح`}</button>` : ''}
        </div>

        <div class="sj-fs-lock-hint" id="sjLockHint">
          ${ico('lock', 15)} اضغط «إظهار الإجابة الصحيحة» أولاً لتفعيل أزرار احتساب النقاط بالأسفل
        </div>
      </section>

      <!-- Fullscreen Full-Width Bottom Award Bar -->
      <footer class="sj-fs-footer">
        <button type="button" class="sj-fs-award-btn award-blue" id="sjAwardBlue" disabled>
          <span class="team-dot dot-blue" aria-hidden="true"></span>
          <span>${settings.blueTeamName} (+${bluePts})</span>
        </button>
        <button type="button" class="sj-fs-award-btn award-red" id="sjAwardRed" disabled>
          <span class="team-dot dot-red" aria-hidden="true"></span>
          <span>${settings.redTeamName} (+${redPts})</span>
        </button>
        <button type="button" class="sj-fs-award-btn award-none" id="sjAwardNone" disabled>
          <span class="team-dot dot-none" aria-hidden="true"></span>
          <span>لا أحد أجاب</span>
        </button>
      </footer>
    `;

    overlay.hidden = false;
    document.body.classList.add('fs-question-open');

    const timerValEl = overlay.querySelector('#sjQTimerVal');
    const timerBoxEl = overlay.querySelector('#sjQTimerBox');
    const pauseBtn = overlay.querySelector('#sjQTimerPause');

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
          if (pauseBtn) pauseBtn.innerHTML = ico('play', 16);
        }
      }, 1000);
    };
    startTick();

    pauseBtn?.addEventListener('click', () => {
      if (timeLeft <= 0) return;
      timerRunning = !timerRunning;
      pauseBtn.innerHTML = ico(timerRunning ? 'pause' : 'play', 16);
      if (timerRunning && !qTimer) startTick();
      window.SoundFX.click();
    });

    overlay.querySelector('#sjQTimerReset')?.addEventListener('click', () => {
      timeLeft = initialTime;
      timerRunning = true;
      if (timerValEl) timerValEl.textContent = formatMMSS(timeLeft);
      timerBoxEl?.classList.remove('urgent');
      if (pauseBtn) pauseBtn.innerHTML = ico('pause', 16);
      startTick();
      window.SoundFX.click();
    });

    overlay.querySelector('#sjQCallBoost')?.addEventListener('click', () => {
      timeLeft += 30;
      if (timerValEl) timerValEl.textContent = formatMMSS(timeLeft);
      timerBoxEl?.classList.remove('urgent');
      if (!qTimer && timerRunning) startTick();
      window.SoundFX.lifeline();
    });

    overlay.querySelector('#sjFsCloseBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      closeFullscreenQuestion();
    });

    escHandler = (e) => {
      if (e.key === 'Escape') {
        closeFullscreenQuestion();
      }
    };
    document.addEventListener('keydown', escHandler);

    overlay.querySelector('#sjShowHintBtn')?.addEventListener('click', (e) => {
      hintShown = !hintShown;
      const hb = overlay.querySelector('#sjHintBox');
      if (hb) hb.hidden = !hintShown;
      e.currentTarget.innerHTML = hintShown ? 'إخفاء التلميح' : `${ico('lightbulb', 17)} عرض تلميح`;
      window.SoundFX.click();
    });

    // Progressive cumulative clues for «خمن اللاعب» (guess-the-player)
    if (Array.isArray(q.clues) && q.clues.length > 1) {
      let revealedClues = 1;
      const nextClueBtn = overlay.querySelector('#gtpNextClueBtn');
      const allCluesBtn = overlay.querySelector('#gtpRevealAllCluesBtn');
      const clueCards = overlay.querySelectorAll('.gtp-clue-card');

      const syncCluesUI = () => {
        clueCards.forEach((card, idx) => {
          card.hidden = idx >= revealedClues;
        });
        if (revealedClues >= q.clues.length) {
          if (nextClueBtn) nextClueBtn.hidden = true;
          if (allCluesBtn) allCluesBtn.hidden = true;
        } else if (nextClueBtn) {
          nextClueBtn.innerHTML = `${ico('plus', 15)} كشف التلميح التالي (${revealedClues + 1} / ${q.clues.length})`;
        }
      };

      nextClueBtn?.addEventListener('click', () => {
        if (revealedClues < q.clues.length) {
          revealedClues += 1;
          syncCluesUI();
          window.SoundFX.click();
        }
      });

      allCluesBtn?.addEventListener('click', () => {
        revealedClues = q.clues.length;
        syncCluesUI();
        window.SoundFX.click();
      });
    }

    overlay.querySelector('#sjRevealAnsBtn')?.addEventListener('click', (e) => {
      stopQuestionTimer();
      timerRunning = false;
      if (pauseBtn) pauseBtn.innerHTML = ico('play', 16);
      const ab = overlay.querySelector('#sjAnswerBox');
      if (ab) ab.hidden = false;
      const lh = overlay.querySelector('#sjLockHint');
      if (lh) lh.hidden = true;
      ['#sjAwardBlue', '#sjAwardRed', '#sjAwardNone'].forEach((sel) => {
        const btn = overlay.querySelector(sel);
        if (btn) btn.disabled = false;
      });
      e.currentTarget.disabled = true;
      window.SoundFX.reveal();
    });

    function resolveQuestion(winnerTeam) {
      closeFullscreenQuestion();
      q.answered = true;
      q.winner = winnerTeam;

      if (armed) {
        state.lifelines[armed.team][armed.type] = false;
        state.armedLifeline = null;
      }

      if (winnerTeam === 'blue') {
        const pts = armed && armed.type === 'double' && armed.team === 'blue' ? q.points * 2 : q.points;
        state.roundBlue += pts;
        window.StorageService.addScore('blue', pts);
        if (armed && armed.type === 'pit' && armed.team === 'blue') {
          const penalty = Math.round(q.points / 2);
          state.roundRed = Math.max(0, state.roundRed - penalty);
          window.StorageService.addScore('red', -penalty);
          window.App.toast(`حفرة ناجحة! خُصم ${penalty} نقطة من ${settings.redTeamName}`, 'pit');
        }
        window.SoundFX.reveal();
      } else if (winnerTeam === 'red') {
        const pts = armed && armed.type === 'double' && armed.team === 'red' ? q.points * 2 : q.points;
        state.roundRed += pts;
        window.StorageService.addScore('red', pts);
        if (armed && armed.type === 'pit' && armed.team === 'red') {
          const penalty = Math.round(q.points / 2);
          state.roundBlue = Math.max(0, state.roundBlue - penalty);
          window.StorageService.addScore('blue', -penalty);
          window.App.toast(`حفرة ناجحة! خُصم ${penalty} نقطة من ${settings.blueTeamName}`, 'pit');
        }
        window.SoundFX.reveal();
      } else {
        window.SoundFX.wrong();
      }

      state.activeTurn = state.activeTurn === 'blue' ? 'red' : 'blue';
      window.App.setHeaderActiveTurn(state.activeTurn);
      window.App.refreshScoreboard();
      render();

      const allDone = state.columns.every((c) => c.questions.every((item) => item.answered));
      if (allDone) {
        setTimeout(() => finishBoard(), 400);
      }
    }

    overlay.querySelector('#sjAwardBlue')?.addEventListener('click', () => resolveQuestion('blue'));
    overlay.querySelector('#sjAwardRed')?.addEventListener('click', () => resolveQuestion('red'));
    overlay.querySelector('#sjAwardNone')?.addEventListener('click', () => resolveQuestion('none'));
  }

  function finishBoard() {
    if (!state || state.finished) return;
    state.finished = true;
    const scores = window.StorageService.getScores();
    const winner = scores.blue > scores.red ? 'blue' : scores.red > scores.blue ? 'red' : 'draw';

    for (const col of state.columns) {
      window.StorageService.markGamePlayed({
        mode: 'seen_jeem',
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
      title: `${ico('flag', 20)} النتيجة النهائية — سؤال وجواب`,
      bodyHTML: `
        <div class="winner-trophy-box">
          <div class="winner-emoji">${winner === 'blue' ? `${ico('teamBlue', 36)}${ico('trophy', 44)}` : winner === 'red' ? `${ico('teamRed', 36)}${ico('trophy', 44)}` : ico('handshake', 46)}</div>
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
        <button type="button" class="nb-btn nb-btn-cream" id="sjWinHome">${ico('home', 17)} الرئيسية</button>
        <button type="button" class="nb-btn nb-btn-gold" id="sjWinNew">${ico('gamepad', 18)} مباراة جديدة</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#sjWinHome')?.addEventListener('click', () => {
          window.Modals.close();
          window.App.showHomeView();
        });
        dialog.querySelector('#sjWinNew')?.addEventListener('click', () => {
          window.Modals.close();
          window.App.showLobbyView('seen_jeem');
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
            data-life="${team}:${lf.id}"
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

  function renderTileBtn(colIdx, qIdx, q, wingSide) {
    if (!q) return '';
    const wonCls = q.answered
      ? q.winner === 'blue'
        ? 'won-blue'
        : q.winner === 'red'
          ? 'won-red'
          : 'won-none'
      : `pts-${q.points}`;
    const dot = q.answered
      ? `<span class="sj-answered-mark">${ico(q.winner === 'blue' ? 'teamBlue' : q.winner === 'red' ? 'teamRed' : 'teamNeutral', 16)}</span>`
      : '';

    return `
      <button type="button" class="sj-tile sj-wing-btn ${wingSide} ${wonCls}" data-sj-tile="${colIdx}:${qIdx}" ${q.answered ? 'disabled' : ''}>
        <span class="sj-tile-pts">${q.points}</span>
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
    const totalQ = state.columns.reduce((s, c) => s + c.questions.length, 0);
    const doneQ = state.columns.reduce((s, c) => s + c.questions.filter((q) => q.answered).length, 0);
    const activeName = state.activeTurn === 'blue' ? settings.blueTeamName : settings.redTeamName;

    const podsHTML = state.columns
      .map((col, colIdx) => {
        const bigIconHTML = col.category.icon
          ? `<img class="sj-pod-icon" src="${col.category.icon}" alt="${col.category.name}" style="object-fit: contain" />`
          : `<div class="sj-pod-emoji">${ico(col.category.iconKey || col.category.emoji || 'star', 44)}</div>`;

        const rightIndices = [0, 2, 4].filter((i) => i < col.questions.length);
        const leftIndices = [1, 3, 5].filter((i) => i < col.questions.length);

        const rightColHTML = rightIndices.map((qi) => renderTileBtn(colIdx, qi, col.questions[qi], 'wing-right')).join('');
        const leftColHTML = leftIndices.map((qi) => renderTileBtn(colIdx, qi, col.questions[qi], 'wing-left')).join('');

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
      <div class="sj-stadium">
        <!-- Slim Single Top Bar (SeenJeem Style in Lammah Palette) -->
        <header class="sj-stadium-topbar">
          <div class="sj-top-right">
            <button type="button" class="sj-top-logo-btn" id="sjLogoHomeBtn" title="العودة للرئيسية">
              <img src="assets/icons/lammah_logo.png" alt="لمّة" style="object-fit: contain" />
            </button>
            <button type="button" class="sj-turn-toggle-pill ${state.activeTurn === 'blue' ? 'turn-blue' : 'turn-red'}" id="sjToggleTurnBtn" title="اضغط لتبديل الدور بين الفريقين">
              <span>⇄</span>
              <span>دور فريق: ${activeName}</span>
            </button>
          </div>

          <div class="sj-top-center">
            <span class="sj-top-match-title">${state.matchTitle}</span>
            <span class="sj-top-progress">${doneQ} / ${totalQ}</span>
          </div>

          <div class="sj-top-left">
            <button type="button" class="sj-top-action-btn action-finish" id="sjFinishBtn">${ico('flag', 16)} انتهاء اللعبة</button>
            <button type="button" class="sj-top-action-btn" id="sjBackBtn">${ico('back', 16)} الرجوع للفئات</button>
            <button type="button" class="sj-top-action-btn" id="sjExitHomeBtn">${ico('exit', 16)} خروج</button>
          </div>
        </header>

        <!-- Full-Viewport 3×2 Winged Category Pods -->
        <section class="sj-board-grid" aria-label="لوحة أسئلة سؤال وجواب">
          ${podsHTML}
        </section>

        <!-- Bottom Scoreboards + Centered Big Lammah Logo + Circular Lifelines -->
        <footer class="sj-stadium-bottom">
          <!-- Right: Blue Team Score + Lifelines -->
          <div class="sj-bot-side side-blue">
            <div class="sj-bot-team-box ${state.activeTurn === 'blue' ? 'is-active' : ''}">
              <button type="button" class="sj-bot-team-name blue" id="sjBotBlueName">${settings.blueTeamName}</button>
              <div class="sj-bot-score-ctrl">
                <button type="button" class="sj-score-step" data-score-step="blue:100" title="إضافة 100 نقطة">+</button>
                <span class="sj-bot-score-val" id="sjBotBlueScore">${scores.blue}</span>
                <button type="button" class="sj-score-step" data-score-step="blue:-100" title="خصم 100 نقطة">−</button>
              </div>
            </div>
            ${renderCircularLifelines('blue')}
          </div>

          <!-- Center: Big Official Lammah Logo -->
          <div class="sj-bot-brand-center" aria-label="لمّة">
            <img src="assets/icons/lammah_logo.png" alt="لمّة" style="object-fit: contain" />
          </div>

          <!-- Left: Red Team Lifelines + Score -->
          <div class="sj-bot-side side-red">
            ${renderCircularLifelines('red')}
            <div class="sj-bot-team-box ${state.activeTurn === 'red' ? 'is-active' : ''}">
              <button type="button" class="sj-bot-team-name red" id="sjBotRedName">${settings.redTeamName}</button>
              <div class="sj-bot-score-ctrl">
                <button type="button" class="sj-score-step" data-score-step="red:100" title="إضافة 100 نقطة">+</button>
                <span class="sj-bot-score-val" id="sjBotRedScore">${scores.red}</span>
                <button type="button" class="sj-score-step" data-score-step="red:-100" title="خصم 100 نقطة">−</button>
              </div>
            </div>
          </div>
        </footer>
      </div>
    `;

    root.querySelector('#sjBackBtn')?.addEventListener('click', () => {
      cleanup();
      window.App.showLobbyView('seen_jeem');
    });
    root.querySelector('#sjExitHomeBtn')?.addEventListener('click', () => {
      cleanup();
      window.App.showHomeView();
    });
    root.querySelector('#sjLogoHomeBtn')?.addEventListener('click', () => {
      cleanup();
      window.App.showHomeView();
    });
    root.querySelector('#sjToggleTurnBtn')?.addEventListener('click', () => {
      state.activeTurn = state.activeTurn === 'blue' ? 'red' : 'blue';
      window.App.setHeaderActiveTurn(state.activeTurn);
      window.SoundFX.click();
      render();
    });
    root.querySelector('#sjBotBlueName')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openTeamEditorModal();
    });
    root.querySelector('#sjBotRedName')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openTeamEditorModal();
    });
    root.querySelectorAll('[data-score-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [team, deltaStr] = btn.getAttribute('data-score-step').split(':');
        adjustManualScore(team, Number(deltaStr));
      });
    });
    root.querySelector('#sjFinishBtn')?.addEventListener('click', () => {
      const sc = window.StorageService.getScores();
      if (state.finished) showWinnerModal(sc.blue > sc.red ? 'blue' : sc.red > sc.blue ? 'red' : 'draw', sc);
      else finishBoard();
    });

    root.querySelectorAll('[data-life]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [team, type] = btn.getAttribute('data-life').split(':');
        armLifeline(team, type);
      });
    });

    root.querySelectorAll('[data-sj-tile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [cIdx, qIdx] = btn.getAttribute('data-sj-tile').split(':').map(Number);
        openQuestionModal(cIdx, qIdx);
      });
    });
  }

  return { startMatch, cleanup };
})();
