/**
 * mode-seen-jeem.js
 * Complete 6-Category × 6-Question (36 Questions) Seen Jeem Match Engine (Screen 4):
 *  - Launches all 6 selected categories from Screen 2 in a 3×2 board (200 / 400 / 600 × 2 per category = 36 tiles)
 *  - Supports all 4 configurable lifelines from Screen 3 (double ×2, pit, call +30s, two_answers)
 *  - Question modal with countdown timer, hint toggle, reveal answer, team points award
 *  - Permanently saves played category games in `played_games_${email}`
 */
window.SeenJeemMode = (function () {
  let state = null;
  let qTimer = null;

  function stopQuestionTimer() {
    if (qTimer) {
      clearInterval(qTimer);
      qTimer = null;
    }
  }

  function cleanup() {
    stopQuestionTimer();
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

    const settings = window.StorageService.getSettings();
    const armed = state.armedLifeline;
    let timeLeft = state.roundTimerSec;
    let timerRunning = true;
    let hintShown = false;

    const bluePts = armed && armed.type === 'double' && armed.team === 'blue' ? q.points * 2 : q.points;
    const redPts = armed && armed.type === 'double' && armed.team === 'red' ? q.points * 2 : q.points;
    let lifelineBanner = '';
    let titleSuffix = `سؤال ${q.points} نقطة`;
    if (armed) {
      const armedTeamName = armed.team === 'blue' ? settings.blueTeamName : settings.redTeamName;
      if (armed.type === 'double') {
        titleSuffix = `سؤال ${q.points} نقطة (⚡ ×2 = ${q.points * 2} لـ ${armedTeamName})`;
        lifelineBanner = `<div class="info-box" style="background:#FCE6A6;">⚡ <strong>×2 دبل النقاط مفعّل لـ ${armedTeamName}!</strong> يحصل على <strong>${q.points * 2} نقطة</strong> عند الإجابة الصحيحة (والخصم على ${q.points} نقطة).</div>`;
      } else if (armed.type === 'pit') {
        lifelineBanner = `<div class="info-box" style="background:#FFE2DF;">🕳️ <strong>حفرة الخصم مفعّلة لـ ${armedTeamName}!</strong> عند إجابته الصحيحة يُخصم ${Math.round(q.points / 2)} نقطة من المنافس!</div>`;
      } else if (armed.type === 'call') {
        timeLeft += 30;
        hintShown = true;
        lifelineBanner = `<div class="info-box" style="background:#D3F2E7;">📞 <strong>اتصال بصديق / تلميح لـ ${armedTeamName}!</strong> أُضيفت +30 ثانية وفُتح التلميح تلقائياً!</div>`;
      } else if (armed.type === 'two_answers') {
        lifelineBanner = `<div class="info-box" style="background:#E8F1FF;">✌️ <strong>جاوب جوابين مفعّلة لـ ${armedTeamName}!</strong> يحق للفريق محاولتان للإجابة!</div>`;
      }
    }

    window.SoundFX.click();

    window.Modals.open({
      title: `💬 ${col.category.name} — ${titleSuffix}`,
      wide: true,
      bodyHTML: `
        ${lifelineBanner}
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <span class="round-score-pill ${state.activeTurn === 'blue' ? 'blue' : 'red'}">
            ${state.activeTurn === 'blue' ? '🔵 دور ' + settings.blueTeamName : '🔴 دور ' + settings.redTeamName}
          </span>
          <div class="timer-box" id="sjQTimerBox">
            <span>⏱️</span>
            <span class="timer-display" id="sjQTimerVal">${timeLeft}ث</span>
            <button type="button" class="timer-mini-btn" id="sjQTimerPause">⏸</button>
            <button type="button" class="timer-mini-btn" id="sjQCallBoost">+30ث</button>
          </div>
        </div>

        <div class="top10-question-banner" style="padding:20px 18px;">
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
          <div class="top10-q-title" style="font-size:1.38rem;">${q.question}</div>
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
          <div id="sjHintBox" ${hintShown ? '' : 'hidden'} style="margin-top:12px;background:#FFFDF7;border:2px dashed #11372F;border-radius:9px;padding:8px 12px;font-weight:800;font-size:0.9rem;">
            💡 تلميح: ${q.hint || 'لا يوجد تلميح لهذا السؤال'}
          </div>
        </div>

        <div id="sjAnswerBox" hidden style="background:#D3F2E7;border:3px solid #11372F;border-radius:13px;padding:16px;text-align:center;">
          <div style="font-size:0.85rem;font-weight:800;color:#11372F;margin-bottom:4px;">الإجابة الصحيحة</div>
          <div style="font-size:1.45rem;font-weight:900;color:#11372F;">${q.answer}</div>
          ${
            q.answer_image
              ? `<div class="sj-qa-img-wrap"><img class="sj-qa-img" src="${q.answer_image}" alt="${q.answer}" style="object-fit: contain" /></div>`
              : ''
          }
        </div>

        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          ${q.hint ? `<button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="sjShowHintBtn">${hintShown ? 'إخفاء التلميح' : '💡 عرض تلميح'}</button>` : ''}
          <button type="button" class="nb-btn nb-btn-gold" id="sjRevealAnsBtn">👁️ إظهار الإجابة الصحيحة</button>
        </div>
        <div id="sjLockHint" style="text-align:center;font-size:0.84rem;font-weight:800;color:#5D756F;">
          🔒 اضغط «👁️ إظهار الإجابة الصحيحة» أولاً لتفعيل أزرار احتساب النقاط
        </div>
      `,
      footerHTML: `
        <button type="button" class="nb-btn nb-btn-blue" id="sjAwardBlue" disabled>🔵 ${settings.blueTeamName} (+${bluePts})</button>
        <button type="button" class="nb-btn nb-btn-red" id="sjAwardRed" disabled>🔴 ${settings.redTeamName} (+${redPts})</button>
        <button type="button" class="nb-btn nb-btn-cream" id="sjAwardNone" disabled>⚪ لا أحد أجاب</button>
      `,
      onClose() {
        stopQuestionTimer();
      },
      onMount(dialog) {
        const timerValEl = dialog.querySelector('#sjQTimerVal');
        const timerBoxEl = dialog.querySelector('#sjQTimerBox');
        const pauseBtn = dialog.querySelector('#sjQTimerPause');

        qTimer = setInterval(() => {
          if (!timerRunning) return;
          timeLeft -= 1;
          if (timerValEl) timerValEl.textContent = `${timeLeft}ث`;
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

        pauseBtn?.addEventListener('click', () => {
          timerRunning = !timerRunning;
          pauseBtn.textContent = timerRunning ? '⏸' : '▶';
          window.SoundFX.click();
        });

        dialog.querySelector('#sjQCallBoost')?.addEventListener('click', () => {
          timeLeft += 30;
          if (timerValEl) timerValEl.textContent = `${timeLeft}ث`;
          timerBoxEl?.classList.remove('urgent');
          window.SoundFX.lifeline();
        });

        dialog.querySelector('#sjShowHintBtn')?.addEventListener('click', (e) => {
          hintShown = !hintShown;
          const hb = dialog.querySelector('#sjHintBox');
          if (hb) hb.hidden = !hintShown;
          e.currentTarget.textContent = hintShown ? 'إخفاء التلميح' : '💡 عرض تلميح';
          window.SoundFX.click();
        });

        // Progressive cumulative clues for «خمن اللاعب» (guess-the-player)
        if (Array.isArray(q.clues) && q.clues.length > 1) {
          let revealedClues = 1;
          const nextClueBtn = dialog.querySelector('#gtpNextClueBtn');
          const allCluesBtn = dialog.querySelector('#gtpRevealAllCluesBtn');
          const clueCards = dialog.querySelectorAll('.gtp-clue-card');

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

        dialog.querySelector('#sjRevealAnsBtn')?.addEventListener('click', (e) => {
          stopQuestionTimer();
          const ab = dialog.querySelector('#sjAnswerBox');
          if (ab) ab.hidden = false;
          const lh = dialog.querySelector('#sjLockHint');
          if (lh) lh.hidden = true;
          ['#sjAwardBlue', '#sjAwardRed', '#sjAwardNone'].forEach((sel) => {
            const btn = dialog.querySelector(sel);
            if (btn) btn.disabled = false;
          });
          e.currentTarget.disabled = true;
          window.SoundFX.reveal();
        });

        function resolveQuestion(winnerTeam) {
          stopQuestionTimer();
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
          window.Modals.close();
          render();

          const allDone = state.columns.every((c) => c.questions.every((item) => item.answered));
          if (allDone) {
            setTimeout(() => finishBoard(), 400);
          }
        }

        dialog.querySelector('#sjAwardBlue')?.addEventListener('click', () => resolveQuestion('blue'));
        dialog.querySelector('#sjAwardRed')?.addEventListener('click', () => resolveQuestion('red'));
        dialog.querySelector('#sjAwardNone')?.addEventListener('click', () => resolveQuestion('none'));
      }
    });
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

  function render() {
    const root = document.getElementById('gameView');
    if (!root || !state) return;

    const settings = window.StorageService.getSettings();
    const totalQ = state.columns.reduce((s, c) => s + c.questions.length, 0);
    const doneQ = state.columns.reduce((s, c) => s + c.questions.filter((q) => q.answered).length, 0);

    const columnsHTML = state.columns
      .map((col, colIdx) => {
        const iconHTML = col.category.icon
          ? `<img src="${col.category.icon}" alt="${col.category.name}" style="object-fit: contain" />`
          : `<span style="font-size:1.35rem;">${col.category.emoji || '⭐'}</span>`;

        const tilesHTML = col.questions
          .map((q, qIdx) => {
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
                  : 'صعب 🔥';

            return `
              <button type="button" class="sj-tile ${wonCls}" data-sj-tile="${colIdx}:${qIdx}" ${q.answered ? 'disabled' : ''}>
                <span>${q.points}</span>
                <span class="sj-tile-sub">${sub}</span>
              </button>
            `;
          })
          .join('');

        return `
          <div class="sj-cat-column">
            <div class="sj-cat-header">
              ${iconHTML}
              <span>${col.category.name}</span>
            </div>
            <div class="sj-tiers-grid">${tilesHTML}</div>
          </div>
        `;
      })
      .join('');

    root.innerHTML = `
      <div class="arena-topbar">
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

      <!-- Full 6-Category x 6-Question (36 Tiles) Board (responsive via CSS) -->
      <div class="sj-board-grid">
        ${columnsHTML}
      </div>

      <div class="arena-actions-bar">
        <span style="font-weight:900;font-size:0.92rem;">تمت الإجابة على ${doneQ} من ${totalQ} سؤال</span>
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
