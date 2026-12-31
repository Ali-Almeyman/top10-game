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
      window.App.toast(`⚡ تم تجهيز «${meta?.name || type}» لـ ${tName} للسؤال القادم!`);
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
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-gold">⚡ <strong>دبل النقاط ×2 مفعّل لـ ${armedTeamName}!</strong> يحصل على <strong>${q.points * 2} نقطة</strong> عند الإجابة الصحيحة (والخصم على ${q.points} نقطة).</div>`;
      } else if (armed.type === 'pit') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-red">🕳️ <strong>حفرة الخصم مفعّلة لـ ${armedTeamName}!</strong> عند إجابته الصحيحة يُخصم ${Math.round(q.points / 2)} نقطة من المنافس!</div>`;
      } else if (armed.type === 'call') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-mint">📞 <strong>تلميح / اتصال بصديق لـ ${armedTeamName}!</strong> أُضيفت +30 ثانية وفُتح التلميح تلقائياً!</div>`;
      } else if (armed.type === 'two_answers') {
        lifelineBanner = `<div class="sj-fs-lifeline-banner banner-blue">✌️ <strong>جاوب جوابين مفعّلة لـ ${armedTeamName}!</strong> يحق للفريق محاولتان للإجابة!</div>`;
      }
    }

    const catIconHTML = col.category.icon
      ? `<img class="sj-fs-cat-icon" src="${col.category.icon}" alt="${col.category.name}" style="object-fit: contain" />`
      : `<span>${col.category.emoji || '💬'}</span>`;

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
            <span class="sj-fs-timer-icon" aria-hidden="true">⏱️</span>
            <span class="sj-fs-timer-val" id="sjQTimerVal">${formatMMSS(timeLeft)}</span>
          </div>
          <button type="button" class="sj-fs-icon-btn" id="sjQTimerReset" title="إعادة ضبط المؤقت">↻</button>
          <button type="button" class="sj-fs-icon-btn" id="sjQTimerPause" title="إيقاف / استئناف المؤقت">⏸</button>
          <button type="button" class="sj-fs-icon-btn sj-fs-boost-btn" id="sjQCallBoost" title="إضافة 30 ثانية">+30ث</button>
        </div>

        <div class="sj-fs-header-left">
          <button type="button" class="sj-fs-close-btn" id="sjFsCloseBtn">
            <span class="sj-fs-close-x" aria-hidden="true">✕</span>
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
                          <button type="button" class="nb-btn nb-btn-gold nb-btn-sm" id="gtpNextClueBtn">➕ كشف التلميح التالي (2 / ${q.clues.length})</button>
                          <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="gtpRevealAllCluesBtn">👁️ كشف كل التلميحات</button>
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
            💡 تلميح: ${q.hint || 'لا يوجد تلميح لهذا السؤال'}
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
          <button type="button" class="sj-fs-reveal-btn" id="sjRevealAnsBtn">🔑 إظهار الإجابة الصحيحة</button>
          ${q.hint ? `<button type="button" class="sj-fs-hint-btn" id="sjShowHintBtn">${hintShown ? 'إخفاء التلميح' : '💡 عرض تلميح'}</button>` : ''}
        </div>

        <div class="sj-fs-lock-hint" id="sjLockHint">
          🔒 اضغط «🔑 إظهار الإجابة الصحيحة» أولاً لتفعيل أزرار احتساب النقاط بالأسفل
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
          if (pauseBtn) pauseBtn.textContent = '▶';
        }
      }, 1000);
    };
    startTick();

    pauseBtn?.addEventListener('click', () => {
      if (timeLeft <= 0) return;
      timerRunning = !timerRunning;
      pauseBtn.textContent = timerRunning ? '⏸' : '▶';
      if (timerRunning && !qTimer) startTick();
      window.SoundFX.click();
    });

    overlay.querySelector('#sjQTimerReset')?.addEventListener('click', () => {
      timeLeft = initialTime;
      timerRunning = true;
      if (timerValEl) timerValEl.textContent = formatMMSS(timeLeft);
      timerBoxEl?.classList.remove('urgent');
      if (pauseBtn) pauseBtn.textContent = '⏸';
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
      e.currentTarget.textContent = hintShown ? 'إخفاء التلميح' : '💡 عرض تلميح';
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
          nextClueBtn.textContent = `➕ كشف التلميح التالي (${revealedClues + 1} / ${q.clues.length})`;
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
      if (pauseBtn) pauseBtn.textContent = '▶';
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
          window.App.toast(`🕳️ حفرة ناجحة! خُصم ${penalty} نقطة من ${settings.redTeamName}`);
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
          window.App.toast(`🕳️ حفرة ناجحة! خُصم ${penalty} نقطة من ${settings.blueTeamName}`);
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
        ? `👑 بطل «${state.matchTitle}»: ${settings.blueTeamName}!`
        : winner === 'red'
          ? `👑 بطل «${state.matchTitle}»: ${settings.redTeamName}!`
          : `🤝 تعادل مثير في «${state.matchTitle}»!`;

    window.Modals.open({
      title: '🏁 النتيجة النهائية — سؤال وجواب',
      bodyHTML: `
        <div class="winner-trophy-box">
          <div class="winner-emoji">${winner === 'blue' ? '🔵🏆' : winner === 'red' ? '🔴🏆' : '🤝'}</div>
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
        <button type="button" class="nb-btn nb-btn-cream" id="sjWinHome">🏠 الرئيسية</button>
        <button type="button" class="nb-btn nb-btn-gold" id="sjWinNew">🎮 مباراة جديدة</button>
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

  function renderLifelinesBar(settings) {
    const enabledList = window.LIFELINE_CATALOG.filter((lf) => state.enabledLifelines[lf.id]);
    if (!enabledList.length) return '';

    const isArmed = (team, id) => state.armedLifeline && state.armedLifeline.team === team && state.armedLifeline.type === id;
    const renderBtns = (team) =>
      enabledList
        .map((lf) => {
          const avail = state.lifelines[team][lf.id];
          return `<button type="button" class="lifeline-chip ${isArmed(team, lf.id) ? 'armed' : ''}" data-life="${team}:${lf.id}" ${!avail ? 'disabled' : ''}>${lf.icon} ${lf.name}</button>`;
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

  function renderTileBtn(colIdx, qIdx, q) {
    if (!q) return '';
    const wonCls = q.answered
      ? q.winner === 'blue'
        ? 'won-blue'
        : q.winner === 'red'
          ? 'won-red'
          : 'won-none'
      : `pts-${q.points}`;
    const sub = q.answered
      ? q.winner === 'blue'
        ? '🔵'
        : q.winner === 'red'
          ? '🔴'
          : '⚪'
      : q.points === 200
        ? 'سهل'
        : q.points === 400
          ? 'متوسط'
          : 'صعب';

    return `
      <button type="button" class="sj-tile ${wonCls}" data-sj-tile="${colIdx}:${qIdx}" ${q.answered ? 'disabled' : ''}>
        <span class="sj-tile-pts">${q.points}</span>
        <span class="sj-tile-sub">${sub}</span>
      </button>
    `;
  }

  function render() {
    const root = document.getElementById('gameView');
    if (!root || !state) return;

    const settings = window.StorageService.getSettings();
    const totalQ = state.columns.reduce((s, c) => s + c.questions.length, 0);
    const doneQ = state.columns.reduce((s, c) => s + c.questions.filter((q) => q.answered).length, 0);

    const columnsHTML = state.columns
      .map((col, colIdx) => {
        const miniIconHTML = col.category.icon
          ? `<img class="sj-hdr-icon" src="${col.category.icon}" alt="${col.category.name}" style="object-fit: contain" />`
          : `<span>${col.category.emoji || '⭐'}</span>`;

        const bigIconHTML = col.category.icon
          ? `<img class="sj-center-icon" src="${col.category.icon}" alt="${col.category.name}" style="object-fit: contain" />`
          : `<div class="sj-center-emoji">${col.category.emoji || '⭐'}</div>`;

        // Split the 6 tiles [200, 200, 400, 400, 600, 600] symmetrically into Right (0,2,4) & Left (1,3,5)
        const rightIndices = [0, 2, 4].filter((i) => i < col.questions.length);
        const leftIndices = [1, 3, 5].filter((i) => i < col.questions.length);

        const rightColHTML = rightIndices.map((qi) => renderTileBtn(colIdx, qi, col.questions[qi])).join('');
        const leftColHTML = leftIndices.map((qi) => renderTileBtn(colIdx, qi, col.questions[qi])).join('');

        return `
          <div class="sj-cat-column">
            <div class="sj-cat-header">
              ${miniIconHTML}
              <span>${col.category.name}</span>
            </div>
            <div class="sj-card-3col">
              <div class="sj-pts-col">${rightColHTML}</div>
              <div class="sj-center-brand">
                ${bigIconHTML}
                <div class="sj-center-title">${col.category.name}</div>
              </div>
              <div class="sj-pts-col">${leftColHTML}</div>
            </div>
          </div>
        `;
      })
      .join('');

    root.innerHTML = `
      <div class="arena-topbar sj-arena-topbar">
        <div class="arena-topbar-group">
          <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="sjBackBtn">→ خروج للفئات</button>
          <span class="arena-cat-chip">💬 ${state.matchTitle} (${doneQ}/${totalQ} سؤال)</span>
        </div>

        <div class="arena-topbar-group">
          <div class="turn-switcher">
            <button type="button" class="turn-btn ${state.activeTurn === 'blue' ? 'active-blue' : ''}" id="sjTurnBlue">🔵 ${settings.blueTeamName}</button>
            <button type="button" class="turn-btn ${state.activeTurn === 'red' ? 'active-red' : ''}" id="sjTurnRed">🔴 ${settings.redTeamName}</button>
          </div>
        </div>
      </div>

      ${renderLifelinesBar(settings)}

      <!-- Full-Width 3×2 Board of 3-Column Category Cards -->
      <div class="sj-board-grid">
        ${columnsHTML}
      </div>

      <div class="arena-actions-bar">
        <span style="font-weight:900;font-size:0.95rem;">تمت الإجابة على ${doneQ} من ${totalQ} سؤال</span>
        <button type="button" class="nb-btn nb-btn-dark" id="sjFinishBtn">🏁 إنهاء المباراة وإعلان الفائز</button>
      </div>
    `;

    root.querySelector('#sjBackBtn')?.addEventListener('click', () => {
      cleanup();
      window.App.showLobbyView('seen_jeem');
    });
    root.querySelector('#sjTurnBlue')?.addEventListener('click', () => {
      state.activeTurn = 'blue';
      window.App.setHeaderActiveTurn('blue');
      render();
    });
    root.querySelector('#sjTurnRed')?.addEventListener('click', () => {
      state.activeTurn = 'red';
      window.App.setHeaderActiveTurn('red');
      render();
    });
    root.querySelector('#sjFinishBtn')?.addEventListener('click', () => {
      const scores = window.StorageService.getScores();
      if (state.finished) showWinnerModal(scores.blue > scores.red ? 'blue' : scores.red > scores.blue ? 'red' : 'draw', scores);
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
