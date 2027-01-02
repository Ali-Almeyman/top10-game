/**
 * app.js
 * Complete 4-Screen Platform Controller:
 *  Screen 1 (`homeView`): 3 Official PNG Mode Cards (NO team scorecards)
 *  Screen 2 (`lobbyView`): 8 Collapsible Sections + 6-Category Toggle Picker + Preserved Random-Pick Animation (NO team scorecards)
 *  Screen 3 (`setupView`): Match Title, Team Names, Lifelines, Round Timer, 6-Category Summary (NO team scorecards)
 *  Screen 4 (`gameView`): Active 6-Category Match — Team Scorecards appear ONLY HERE!
 */
window.App = (function () {
  const MAX_SELECTION = 6;
  let activeMode = 'top10';
  let searchQuery = '';
  let activeSectionFilter = 'all';
  let isPickingRandom = false;
  let selectedCategoryIds = []; // ordered array of up to 6 category IDs
  const collapsedSections = new Set(); // section IDs currently collapsed

  // Draft setup config persisted across Screen 2 <-> Screen 3 edits
  let setupDraft = {
    matchTitle: 'تحدي الاستراحة',
    roundTimerSec: 60,
    forbiddenPenalty: 200,
    allowNegativeScore: false,
    enabledLifelines: {
      double: true,
      pit: true,
      call: true,
      two_answers: true
    }
  };

  function ico(name, size = 18) {
    return window.LammaIcons ? window.LammaIcons.svg(name, { size }) : '';
  }

  function toast(message, iconName = null) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    if (iconName && window.LammaIcons) {
      el.innerHTML = `${window.LammaIcons.svg(iconName, { size: 18 })}<span></span>`;
      el.querySelector('span').textContent = message;
    } else {
      el.textContent = message;
    }
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  function renderCatIconHTML(cat, size = 'card') {
    if (cat.icon) {
      if (size === 'card') {
        return `<img class="card-icon" src="${cat.icon}" alt="${cat.name}" style="object-fit: contain" loading="lazy" />`;
      }
      if (size === 'dock') {
        return `<img class="dock-cat-icon" src="${cat.icon}" alt="${cat.name}" style="object-fit: contain" />`;
      }
      return `<img class="setup-cat-icon" src="${cat.icon}" alt="${cat.name}" style="object-fit: contain" />`;
    }
    const key = cat.iconKey || cat.emoji || 'star';
    if (size === 'card') {
      return `<div class="category-emoji-medallion" style="background:${cat.color || '#F5B731'};">${ico(key, 40)}</div>`;
    }
    if (size === 'dock') {
      return `<span style="display:inline-flex;flex-shrink:0;">${ico(key, 20)}</span>`;
    }
    return `<div style="width:52px;height:52px;border-radius:11px;border:2.5px solid #11372F;background:${cat.color || '#F5B731'};display:flex;align-items:center;justify-content:center;">${ico(key, 28)}</div>`;
  }

  function renderSectionIconHTML(sec, cls = 'section-header-icon') {
    if (sec.sectionIcon) {
      return `<img class="${cls}" src="${sec.sectionIcon}" alt="${sec.title}" style="object-fit: contain" />`;
    }
    return `<span style="display:inline-flex;align-items:center;">${ico(sec.iconKey || sec.emoji || 'star', 22)}</span>`;
  }

  function refreshAccountHeader() {
    const email = window.StorageService.getCurrentEmail();
    const label = document.getElementById('accountLabel');
    const btn = document.getElementById('accountBtn');
    if (label) label.textContent = window.StorageService.getDisplayEmail(email);
    if (btn) btn.title = `الحساب النشط: ${email} — اضغط للتبديل`;
  }

  function refreshScoreboard() {
    const settings = window.StorageService.getSettings();
    const scores = window.StorageService.getScores();
    const redName = document.getElementById('redTeamName');
    const blueName = document.getElementById('blueTeamName');
    const redScore = document.getElementById('redTeamScore');
    const blueScore = document.getElementById('blueTeamScore');

    if (redName) redName.textContent = `${settings.redTeamName}:`;
    if (blueName) blueName.textContent = `${settings.blueTeamName}:`;
    if (redScore) redScore.textContent = scores.red;
    if (blueScore) blueScore.textContent = scores.blue;
  }

  function setHeaderActiveTurn(team) {
    const redCard = document.getElementById('redTeamCard');
    const blueCard = document.getElementById('blueTeamCard');
    const redBadge = document.getElementById('redTurnBadge');
    const blueBadge = document.getElementById('blueTurnBadge');
    if (!redCard || !blueCard) return;

    redCard.classList.toggle('active-turn', team === 'red');
    blueCard.classList.toggle('active-turn', team === 'blue');
    if (redBadge) redBadge.hidden = team !== 'red';
    if (blueBadge) blueBadge.hidden = team !== 'blue';
  }

  function isCategoryAvailableForMode(cat, mode) {
    if (!cat) return false;
    if (Array.isArray(cat.excludedModes) && cat.excludedModes.includes(mode)) return false;
    return true;
  }

  function getCategoryCounts(mode, catId, email) {
    const total = window.DataLoader.getActualGameCount(mode, catId);
    const playedRaw = window.StorageService.getPlayedCount(mode, catId, email);
    const played = Math.min(playedRaw, total);
    const remaining = Math.max(0, total - played);
    return { total, played, remaining };
  }

  function updateVersionFooter() {
    const cats = window.DataLoader.getAllCategories();
    const email = window.StorageService.getCurrentEmail();
    const pill = document.getElementById('versionPill');
    if (!pill) return;

    const homeVisible = !document.getElementById('homeView')?.hidden;
    if (homeVisible) {
      let totalAll = 0;
      let remAll = 0;
      ['top10', 'seen_jeem', 'charades'].forEach((mk) => {
        cats.forEach((c) => {
          if (!isCategoryAvailableForMode(c, mk)) return;
          const { total, remaining } = getCategoryCounts(mk, c.id, email);
          totalAll += total;
          remAll += remaining;
        });
      });
      pill.textContent = `الإصدار 1.0 — باقي ${remAll} / ${totalAll} لعبة (${cats.length} فئة)`;
    } else {
      let totalMode = 0;
      let remMode = 0;
      cats.forEach((c) => {
        if (!isCategoryAvailableForMode(c, activeMode)) return;
        const { total, remaining } = getCategoryCounts(activeMode, c.id, email);
        totalMode += total;
        remMode += remaining;
      });
      const modeName = window.GAME_MODES[activeMode]?.name || activeMode;
      pill.textContent = `الإصدار 1.0 — باقي ${remMode} / ${totalMode} لعبة في ${modeName}`;
    }
  }

  // ==================== SCREEN 1: HOME / LANDING ====================
  const MODE_FEATURE_TAGS = {
    top10: [
      { icon: 'target', text: 'نقاط عكسية 100 → 1000' },
      { icon: 'ban', text: '6 فخاخ سرية (-200 / -300)' },
      { icon: 'mobile', text: 'باركود الحكم + كتابة ذكية' }
    ],
    seen_jeem: [
      { icon: 'puzzle', text: 'لوحة 6 فئات × 6 أسئلة' },
      { icon: 'bolt', text: '4 وسائل مساعدة لكل فريق' },
      { icon: 'letters', text: 'يشمل حروف + خمن اللاعب' }
    ],
    charades: [
      { icon: 'mobile', text: 'باركود سري لجوال الممثل' },
      { icon: 'timer', text: 'مؤقت جولات حماسي' },
      { icon: 'masks', text: '6 فئات تمثيل صامت منوّعة' }
    ]
  };

  function renderHomeModeCards() {
    const grid = document.getElementById('modesHubGrid');
    if (!grid) return;

    const email = window.StorageService.getCurrentEmail();
    const cats = window.DataLoader.getAllCategories();
    const order = ['top10', 'seen_jeem', 'charades'];

    let totalAllGames = 0;
    let totalRemGames = 0;

    grid.innerHTML = order
      .map((modeKey) => {
        const m = window.GAME_MODES[modeKey];
        const modeCats = cats.filter((c) => isCategoryAvailableForMode(c, modeKey));
        let totalAvail = 0;
        let totalRemaining = 0;
        modeCats.forEach((c) => {
          const { total, remaining } = getCategoryCounts(modeKey, c.id, email);
          totalAvail += total;
          totalRemaining += remaining;
        });
        totalAllGames += totalAvail;
        totalRemGames += totalRemaining;

        const pillClass =
          totalAvail > 0 && totalRemaining === 0
            ? 'completed'
            : totalRemaining < totalAvail
              ? 'has-progress'
              : '';
        const isFeatured = modeKey === 'top10';
        const featTags = (MODE_FEATURE_TAGS[modeKey] || [])
          .map((t) => `<span class="mode-feat-chip">${ico(t.icon, 16)} ${t.text}</span>`)
          .join('');

        return `
          <article class="mode-hub-card ${isFeatured ? 'featured' : ''}" data-enter-mode="${modeKey}">
            <div class="mode-hub-artwork">
              <span class="mode-hub-badge">${m.badge}</span>
              <img class="mode-hub-img" src="${m.image}" alt="${m.name}" style="object-fit: contain" />
            </div>
            <div class="mode-hub-body">
              <h2 class="mode-hub-title">${m.name}</h2>
              <p class="mode-hub-desc">${m.description}</p>
              <div class="mode-feat-list">${featTags}</div>
              <div class="mode-hub-stats">
                <span class="played-pill">${ico('gamepad', 16)} ${modeCats.length} فئة</span>
                <span class="played-pill ${pillClass}">باقي ${totalRemaining} / ${totalAvail}</span>
              </div>
            </div>
            <button type="button" class="mode-hub-cta" data-enter-mode-btn="${modeKey}">
              <span>ابدأ وضع ${m.name}</span>
              <span class="play-tri" aria-hidden="true">${ico('play', 14)}</span>
            </button>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-enter-mode]').forEach((card) => {
      card.addEventListener('click', () => {
        const mode = card.getAttribute('data-enter-mode');
        window.SoundFX.click();
        if (window.CartoonTransitions) {
          window.CartoonTransitions.playForMode(mode, () => showLobbyView(mode));
        } else {
          showLobbyView(mode);
        }
      });
    });

    // Render Hero live KPIs
    const kpiWrap = document.getElementById('homeHeroKpis');
    if (kpiWrap) {
      const playedCount = Math.max(0, totalAllGames - totalRemGames);
      kpiWrap.innerHTML = `
        <span class="hero-kpi-pill">${ico('books', 17)} ${cats.length} فئة</span>
        <span class="hero-kpi-pill">${ico('gamepad', 17)} ${totalRemGames} لعبة متاحة</span>
        <span class="hero-kpi-pill">${ico('trophy', 17)} ${playedCount} مكتملة</span>
      `;
    }

    // Render Popular Playable Categories Showcase Strip
    const showcase = document.getElementById('homeShowcaseChips');
    if (showcase) {
      const featuredIds = [
        'guess-the-player',
        'el-clasico',
        'la-liga',
        'ucl',
        'premier-league',
        'world-cup',
        'huroof',
        'huroof-anime',
        'huroof-cars',
        'quran',
        'islamic-history',
        'capitals',
        'general-knowledge'
      ];
      const chipCats = featuredIds
        .map((id) => window.DataLoader.getCategoryById(id))
        .filter(Boolean);

      showcase.innerHTML = chipCats
        .map(
          (cat) => `
            <button type="button" class="showcase-cat-chip" data-quick-cat="${cat.id}" title="العب فئة ${cat.name} في سؤال وجواب">
              ${cat.icon ? `<img src="${cat.icon}" alt="${cat.name}" style="object-fit: contain" />` : `<span>${ico(cat.iconKey || cat.emoji || 'star', 18)}</span>`}
              <span>${cat.name}</span>
            </button>
          `
        )
        .join('');

      showcase.querySelectorAll('[data-quick-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cid = btn.getAttribute('data-quick-cat');
          window.SoundFX.click();
          showLobbyView('seen_jeem');
          if (!selectedCategoryIds.includes(cid) && selectedCategoryIds.length < MAX_SELECTION) {
            selectedCategoryIds.push(cid);
            updateSelectionVisualsOnly();
          }
          toast(`تمت إضافة «${window.DataLoader.getCategoryById(cid)?.name || cid}» — أكمل اختيار 6 فئات!`, 'sparkles');
        });
      });
    }
  }

  // ==================== SCREEN 2: COLLAPSIBLE 8-SECTION 6-CATEGORY PICKER ====================
  function getOrganizedSections() {
    const sections = window.CATEGORY_SECTIONS.map((sec) => ({
      ...sec,
      categories: sec.categories.filter((c) => isCategoryAvailableForMode(c, activeMode))
    })).filter((sec) => sec.categories.length > 0);
    const customCats = window.StorageService.getCustomCategories().filter((c) => isCategoryAvailableForMode(c, activeMode));
    if (customCats.length) {
      sections.unshift({
        id: 'custom',
        title: 'فئاتك المخصصة',
        iconKey: 'star',
        defaultOpen: true,
        categories: customCats
      });
    }
    return sections;
  }

  function categoryMatchesSearch(cat, q) {
    if (!q) return true;
    if (cat.name.toLowerCase().includes(q)) return true;
    if (Array.isArray(cat.keywords) && cat.keywords.some((kw) => kw.toLowerCase().includes(q))) return true;
    return false;
  }

  function toggleCategorySelection(catId) {
    const existingIdx = selectedCategoryIds.indexOf(catId);
    if (existingIdx !== -1) {
      selectedCategoryIds.splice(existingIdx, 1);
      window.SoundFX.deselectCat();
    } else {
      if (selectedCategoryIds.length >= MAX_SELECTION) {
        window.SoundFX.wrong();
        toast('تم اختيار 6 فئات بالفعل — أزل فئة أو اضغط «اذهب إلى إعداد اللعبة»', 'warning');
        return;
      }
      selectedCategoryIds.push(catId);
      window.SoundFX.selectCat();
      if (selectedCategoryIds.length === MAX_SELECTION) {
        toast('اكتمل اختيار 6 فئات (6/6)! اضغط «ابدأ إعداد اللعبة» بالأسفل', 'celebrate');
      }
    }
    updateSelectionVisualsOnly();
  }

  function renderSectionJumpBar(sections) {
    const bar = document.getElementById('sectionJumpBar');
    if (!bar) return;

    const allPill = `
      <button type="button" class="section-jump-pill ${activeSectionFilter === 'all' ? 'is-active' : ''}" data-filter-sec="all">
        <span>الكل</span>
      </button>
    `;

    const secPills = sections
      .map((sec) => {
        const selCount = sec.categories.filter((c) => selectedCategoryIds.includes(c.id)).length;
        const isActive = activeSectionFilter === sec.id;
        return `
          <button type="button" class="section-jump-pill ${isActive ? 'is-active' : ''} ${selCount > 0 ? 'has-sel' : ''}" data-filter-sec="${sec.id}">
            ${renderSectionIconHTML(sec, 'section-jump-icon')}
            <span>${sec.title}</span>
            ${selCount > 0 ? `<span class="jump-sel-count">${selCount}</span>` : ''}
          </button>
        `;
      })
      .join('');

    bar.innerHTML = allPill + secPills;

    bar.querySelectorAll('[data-filter-sec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const secId = btn.getAttribute('data-filter-sec');
        if (secId === 'all' || activeSectionFilter === secId) {
          activeSectionFilter = 'all';
        } else {
          activeSectionFilter = secId;
          collapsedSections.delete(secId);
        }
        window.SoundFX.click();
        renderSections();
      });
    });
  }

  function renderSelectionDock() {
    const avatarRow = document.getElementById('dockAvatarRow');
    const slotsEl = document.getElementById('dockSlots');
    const proceedBtn = document.getElementById('goToSetupBtn');
    const n = selectedCategoryIds.length;
    const settings = window.StorageService.getSettings();

    if (avatarRow) {
      let circles = '';
      for (let i = 0; i < MAX_SELECTION; i++) {
        const catId = selectedCategoryIds[i];
        const cat = catId ? window.DataLoader.getCategoryById(catId) : null;
        if (cat) {
          circles += `
            <button type="button" class="dock-avatar-circle filled" data-remove-cat="${cat.id}" title="إزالة ${cat.name}">
              ${cat.icon ? `<img src="${cat.icon}" alt="${cat.name}" style="object-fit: contain" />` : `<span>${ico(cat.iconKey || cat.emoji || 'star', 20)}</span>`}
              <span class="dock-avatar-x" aria-hidden="true">×</span>
            </button>
          `;
        } else {
          circles += `<span class="dock-avatar-circle empty" aria-hidden="true">${i + 1}</span>`;
        }
      }
      avatarRow.innerHTML = `
        <div class="dock-count-text">اخترت <strong>${n}</strong> من ${MAX_SELECTION}</div>
        <div class="dock-avatars-list">${circles}</div>
      `;
      avatarRow.querySelectorAll('[data-remove-cat]').forEach((btn) => {
        btn.addEventListener('click', () => toggleCategorySelection(btn.getAttribute('data-remove-cat')));
      });
    }

    if (slotsEl) {
      const buildTeamRow = (startIdx, teamCls, label) => {
        let pills = '';
        for (let i = startIdx; i < startIdx + 3; i++) {
          const slotNum = i - startIdx + 1;
          const catId = selectedCategoryIds[i];
          const cat = catId ? window.DataLoader.getCategoryById(catId) : null;
          if (cat) {
            pills += `
              <button type="button" class="dock-slot filled ${teamCls}" data-remove-cat="${cat.id}" title="إزالة ${cat.name}">
                <span class="dock-slot-name">${cat.name}</span>
                <span class="dock-slot-x" aria-hidden="true">×</span>
              </button>
            `;
          } else {
            pills += `<div class="dock-slot ${teamCls}"><span>خانة ${slotNum}</span></div>`;
          }
        }
        return `
          <div class="dock-team-row ${teamCls}-row">
            <span class="dock-team-pill ${teamCls}-pill">${label}</span>
            <div class="dock-team-slots-row">${pills}</div>
          </div>
        `;
      };

      slotsEl.innerHTML =
        buildTeamRow(0, 'team1-slot', settings.blueTeamName || 'الفريق الأزرق') +
        buildTeamRow(3, 'team2-slot', settings.redTeamName || 'الفريق الأحمر');

      slotsEl.querySelectorAll('[data-remove-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          toggleCategorySelection(btn.getAttribute('data-remove-cat'));
        });
      });
    }

    if (proceedBtn) {
      const ready = n === MAX_SELECTION;
      proceedBtn.disabled = !ready;
      proceedBtn.textContent = ready
        ? 'ابدأ إعداد اللعبة ‹'
        : `اختر ${MAX_SELECTION - n} فئات أخرى (${n}/${MAX_SELECTION})`;
    }
  }

  function renderSections() {
    const container = document.getElementById('sectionsContainer');
    const emptyState = document.getElementById('emptySearchState');
    const toggleAllBtn = document.getElementById('toggleAllSectionsBtn');
    if (!container) return;

    const allSections = getOrganizedSections();
    const q = searchQuery.trim().toLowerCase();
    const email = window.StorageService.getCurrentEmail();

    const filteredByTab =
      !q && activeSectionFilter !== 'all'
        ? allSections.filter((sec) => sec.id === activeSectionFilter)
        : allSections;

    const visibleSections = filteredByTab
      .map((sec) => ({
        ...sec,
        categories: sec.categories.filter((cat) => categoryMatchesSearch(cat, q))
      }))
      .filter((sec) => sec.categories.length > 0);

    renderSectionJumpBar(allSections);

    if (!visibleSections.length) {
      container.innerHTML = '';
      if (emptyState) emptyState.hidden = false;
      renderSelectionDock();
      return;
    }
    if (emptyState) emptyState.hidden = true;

    const allCollapsed = visibleSections.every((s) => collapsedSections.has(s.id));
    if (toggleAllBtn) {
      toggleAllBtn.textContent = allCollapsed ? '+ فتح كل الأقسام' : '− طي كل الأقسام';
    }

    container.innerHTML = visibleSections
      .map((sec, secIdx) => {
        const isCollapsed = !q && collapsedSections.has(sec.id);
        const selectedInSec = sec.categories.filter((c) => selectedCategoryIds.includes(c.id)).length;
        const isLastSec = secIdx === visibleSections.length - 1;

        const cardsHTML = sec.categories
          .map((cat) => {
            const { total, remaining } = getCategoryCounts(activeMode, cat.id, email);
            const selIdx = selectedCategoryIds.indexOf(cat.id);
            const isSelected = selIdx !== -1;

            const statusText =
              total === 0
                ? 'بانتظار الأسئلة'
                : remaining === 0
                  ? `مكتملة ${total}/${total}`
                  : `باقي ${remaining}/${total}`;
            const statusCls = total === 0 ? 'status-empty' : remaining === 0 ? 'status-done' : '';

            const deleteBtn = cat.custom
              ? `<button type="button" class="custom-delete-btn" data-del-cat="${cat.id}" title="حذف الفئة المخصصة">${ico('close', 13)}</button>`
              : '';

            const resetInline =
              total > 0 && remaining === 0
                ? `<button type="button" class="cat-mini-reset" data-reset-cat="${cat.id}" title="إعادة تصفير ألعاب هذه الفئة">↺</button>`
                : '';

            return `
              <article class="category-card ${isSelected ? 'is-selected' : ''}" data-cat-id="${cat.id}" data-has-games="${total > 0 ? '1' : '0'}">
                <div class="cat-top-status ${statusCls}">
                  <span>${statusText}</span>
                  ${resetInline}
                </div>
                <button type="button" class="cat-info-btn" data-info-cat="${cat.id}" title="تفاصيل فئة ${cat.name}" aria-label="تفاصيل ${cat.name}">i</button>
                ${isSelected ? `<span class="selected-check-badge" title="مختار #${selIdx + 1}">${ico('check', 14)}</span>` : deleteBtn}
                <div class="card-icon-wrap">
                  ${renderCatIconHTML(cat, 'card')}
                </div>
                <div class="card-gold-footer">
                  <h3 class="card-title">${cat.name}</h3>
                </div>
              </article>
            `;
          })
          .join('');

        const addCustomCardHTML = isLastSec
          ? `
            <button type="button" class="category-card add-custom-card" id="lobbyAddCustomCard">
              <span class="add-custom-plus" aria-hidden="true">+</span>
              <span class="add-custom-label">أضف فئة مخصصة</span>
            </button>
          `
          : '';

        return `
          <div class="cat-section ${isCollapsed ? 'collapsed' : ''}" id="sec-${sec.id}">
            <div class="cat-section-cap-wrap">
              <button type="button" class="cat-section-header" data-toggle-sec="${sec.id}">
                <span class="cat-section-title-group">
                  ${renderSectionIconHTML(sec, 'section-header-icon')}
                  <span>${sec.title}</span>
                </span>
                <span class="cat-section-badges">
                  ${selectedInSec > 0 ? `<span class="sec-sel-pill">${ico('check', 13)} ${selectedInSec}</span>` : ''}
                  <span class="sec-count-pill">${sec.categories.length} فئات</span>
                  <span class="sec-chevron" aria-hidden="true">${ico(isCollapsed ? 'chevronLeft' : 'chevronDown', 15)}</span>
                </span>
              </button>
            </div>
            <div class="cat-section-grid">${cardsHTML}${addCustomCardHTML}</div>
          </div>
        `;
      })
      .join('');

    // Bind collapse/expand section headers
    container.querySelectorAll('[data-toggle-sec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const secId = btn.getAttribute('data-toggle-sec');
        if (collapsedSections.has(secId)) collapsedSections.delete(secId);
        else collapsedSections.add(secId);
        window.SoundFX.click();
        renderSections();
      });
    });

    // Bind card toggle selection (NO instant game launch!)
    container.querySelectorAll('.category-card[data-cat-id]').forEach((card) => {
      card.addEventListener('click', () => {
        if (isPickingRandom) return;
        const catId = card.getAttribute('data-cat-id');
        toggleCategorySelection(catId);
      });
    });

    // Bind info button on card
    container.querySelectorAll('[data-info-cat]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const catId = btn.getAttribute('data-info-cat');
        const cat = window.DataLoader.getCategoryById(catId);
        const { total, remaining } = getCategoryCounts(activeMode, catId, email);
        window.SoundFX.click();
        toast(`${cat?.name || catId}: ${total > 0 ? `${total} ألعاب متاحة (متبقي ${remaining})` : 'بانتظار إضافة الأسئلة قريباً'}`, 'info');
      });
    });

    // Bind add custom category card
    container.querySelector('#lobbyAddCustomCard')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openAddCustomCategoryModal();
    });

    // Bind custom delete
    container.querySelectorAll('[data-del-cat]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const catId = btn.getAttribute('data-del-cat');
        selectedCategoryIds = selectedCategoryIds.filter((id) => id !== catId);
        window.StorageService.removeCustomCategory(catId);
        window.DataLoader.invalidateCache();
        refreshAll();
        toast('تم حذف الفئة المخصصة', 'trash');
      });
    });

    // Bind explicit per-category reset when remaining == 0
    container.querySelectorAll('[data-reset-cat]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const catId = btn.getAttribute('data-reset-cat');
        const cat = window.DataLoader.getCategoryById(catId);
        window.StorageService.resetCategoryProgress(activeMode, catId);
        window.SoundFX.click();
        refreshAll();
        toast(`↺ تم إعادة تصفير فئة «${cat?.name || catId}» بنجاح!`);
      });
    });

    renderSelectionDock();
  }

  // Fast DOM sync on selection toggle without losing scroll position or breaking random animation
  function updateSelectionVisualsOnly() {
    document.querySelectorAll('.category-card[data-cat-id]').forEach((card) => {
      const id = card.getAttribute('data-cat-id');
      const selIdx = selectedCategoryIds.indexOf(id);
      const isSel = selIdx !== -1;
      card.classList.toggle('is-selected', isSel);

      let badge = card.querySelector('.selected-check-badge');
      if (isSel) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'selected-check-badge';
          card.appendChild(badge);
        }
        badge.innerHTML = ico('check', 14);
        badge.title = `مختار #${selIdx + 1}`;
      } else if (badge) {
        badge.remove();
      }
    });

    // Update section selected counts & jump pills & sticky dock
    const sections = getOrganizedSections();
    renderSectionJumpBar(sections);
    sections.forEach((sec) => {
      const secEl = document.getElementById(`sec-${sec.id}`);
      if (!secEl) return;
      const selCount = sec.categories.filter((c) => selectedCategoryIds.includes(c.id)).length;
      const badgesWrap = secEl.querySelector('.cat-section-badges');
      if (badgesWrap) {
        const isCol = secEl.classList.contains('collapsed');
        const visibleCards = secEl.querySelectorAll('.category-card[data-cat-id]').length;
        badgesWrap.innerHTML = `
          ${selCount > 0 ? `<span class="sec-sel-pill">${ico('check', 13)} ${selCount}</span>` : ''}
          <span class="sec-count-pill">${visibleCards} فئات</span>
          <span class="sec-chevron" aria-hidden="true">${ico(isCol ? 'chevronLeft' : 'chevronDown', 15)}</span>
        `;
      }
    });
    renderSelectionDock();
  }

  /**
   * PRESERVED RANDOM PICK SLOT-MACHINE ANIMATION:
   * Keeps the exact `.random-highlight` 90ms highlight ticks & SoundFX.tick()/reveal(),
   * now filling all remaining empty slots up to 6 categories (or re-rolling all 6 if already 6/6)!
   */
  function pickRandomCategories() {
    if (isPickingRandom) return;

    // Ensure all sections are open & unfiltered so every candidate card visibly participates in the animation
    if (collapsedSections.size > 0 || activeSectionFilter !== 'all') {
      collapsedSections.clear();
      activeSectionFilter = 'all';
      renderSections();
    }

    // If 6/6 already full, clear to re-roll a fresh random set of 6
    if (selectedCategoryIds.length >= MAX_SELECTION) {
      selectedCategoryIds = [];
      updateSelectionVisualsOnly();
    }

    const allVisibleCards = Array.from(document.querySelectorAll('#sectionsContainer .category-card[data-cat-id]'));
    const playableVisibleCards = allVisibleCards.filter((c) => c.getAttribute('data-has-games') !== '0');
    const candidateCards = playableVisibleCards.length >= MAX_SELECTION ? playableVisibleCards : allVisibleCards;
    if (candidateCards.length < MAX_SELECTION) {
      toast('يرجى مسح البحث لتتوفر 6 فئات على الأقل للاختيار العشوائي', 'warning');
      return;
    }

    isPickingRandom = true;
    window.SoundFX.click();

    function animateNextSlot() {
      if (selectedCategoryIds.length >= MAX_SELECTION) {
        allVisibleCards.forEach((c) => c.classList.remove('random-highlight'));
        isPickingRandom = false;
        window.SoundFX.win();
        toast('تم اختيار 6 فئات عشوائياً بنجاح! انتقل الآن إلى إعداد اللعبة', 'dice');
        return;
      }

      const poolCards = candidateCards.filter(
        (c) => !selectedCategoryIds.includes(c.getAttribute('data-cat-id'))
      );
      if (!poolCards.length) {
        isPickingRandom = false;
        return;
      }

      let ticks = 0;
      const totalTicks = 7; // crisp slot-machine sweep per slot
      let lastIdx = -1;

      const interval = setInterval(() => {
        allVisibleCards.forEach((c) => c.classList.remove('random-highlight'));
        let idx = Math.floor(Math.random() * poolCards.length);
        if (poolCards.length > 1 && idx === lastIdx) idx = (idx + 1) % poolCards.length;
        lastIdx = idx;

        const targetCard = poolCards[idx];
        targetCard?.classList.add('random-highlight');
        window.SoundFX.tick();
        ticks++;

        if (ticks >= totalTicks) {
          clearInterval(interval);
          const chosenId = targetCard.getAttribute('data-cat-id');
          selectedCategoryIds.push(chosenId);
          window.SoundFX.reveal();
          updateSelectionVisualsOnly();

          setTimeout(() => {
            targetCard?.classList.remove('random-highlight');
            animateNextSlot();
          }, 180);
        }
      }, 90);
    }

    animateNextSlot();
  }

  function setMode(mode) {
    if (!window.GAME_MODES[mode]) return;
    activeMode = mode;

    // Remove any selected category that is excluded from the newly active mode (e.g. silent-anime in seen_jeem)
    selectedCategoryIds = selectedCategoryIds.filter((id) => {
      const cat = window.DataLoader.getCategoryById(id);
      return isCategoryAvailableForMode(cat, activeMode);
    });

    document.querySelectorAll('.mode-tab').forEach((tab) => {
      const isMatch = tab.getAttribute('data-mode') === mode;
      tab.classList.toggle('active', isMatch);
      tab.setAttribute('aria-selected', String(isMatch));
    });

    const modeMeta = window.GAME_MODES[mode];
    const subtitle = document.getElementById('brandSubtitle');
    if (subtitle) subtitle.textContent = `منصة ألعاب الاستراحة الجماعية — اختيار فئات ${modeMeta.name}`;
    const lobbyHeading = document.getElementById('lobbyBrandHeading');
    if (lobbyHeading) lobbyHeading.textContent = `اختيار فئات ${modeMeta.name}`;

    // Sync default timer & trap settings in draft to active mode's saved preference
    const s = window.StorageService.getSettings();
    setupDraft.roundTimerSec =
      mode === 'top10'
        ? s.top10TimerSec || 60
        : mode === 'seen_jeem'
          ? s.seenJeemTimerSec || 45
          : s.charadesTimerSec || 60;
    setupDraft.forbiddenPenalty = s.forbiddenPenalty === 300 ? 300 : 200;
    setupDraft.allowNegativeScore = !!s.allowNegativeScore;

    renderSections();
    updateVersionFooter();
  }

  // ==================== SCREEN 3: GAME SETUP SCREEN ====================
  function renderSetupScreen() {
    const root = document.getElementById('setupView');
    if (!root) return;

    const settings = window.StorageService.getSettings();
    const modeMeta = window.GAME_MODES[activeMode];
    const chosenCats = selectedCategoryIds
      .map((id) => window.DataLoader.getCategoryById(id))
      .filter(Boolean);

    const summaryHTML = chosenCats
      .map((cat, i) => {
        const cls = i < 3 ? 't1' : 't2';
        const teamTag = i < 3 ? 'فريق 1' : 'فريق 2';
        return `
          <div class="setup-cat-chip ${cls}">
            <span style="font-size:0.7rem;font-weight:900;opacity:0.75;">${teamTag} • #${i + 1}</span>
            ${renderCatIconHTML(cat, 'setup')}
            <span class="setup-cat-chip-name">${cat.name}</span>
          </div>
        `;
      })
      .join('');

    const lifelinesHTML = window.LIFELINE_CATALOG.map((lf) => {
      const enabled = !!setupDraft.enabledLifelines[lf.id];
      return `
        <button type="button" class="lifeline-toggle-card ${enabled ? 'enabled' : ''}" data-setup-life="${lf.id}">
          <div class="lifeline-toggle-top">
            <span>${lf.icon} ${lf.name}</span>
            <span>${enabled ? `${ico('checkCircle', 16)} مفعّل` : `${ico('ban', 16)} معطّل`}</span>
          </div>
          <div class="lifeline-toggle-desc">${lf.desc}</div>
        </button>
      `;
    }).join('');

    const timerOptions = [30, 45, 60, 90];
    const timerHTML = timerOptions
      .map(
        (sec) => `
          <button type="button" class="timer-choice-btn ${setupDraft.roundTimerSec === sec ? 'active' : ''}" data-setup-timer="${sec}">
            ${ico('timer', 16)} ${sec} ثانية
          </button>
        `
      )
      .join('');

    root.innerHTML = `
      <!-- 1. Selected 6 Categories Summary -->
      <section class="setup-card">
        <div class="setup-card-header">
          <div class="setup-card-title">
            <img src="${modeMeta.image}" alt="${modeMeta.name}" style="width:42px;height:28px;object-fit:contain;" />
            <span>إعداد مباراة «${modeMeta.name}» — الفئات الـ 6 المختارة</span>
          </div>
          <button type="button" class="nb-btn nb-btn-cream nb-btn-sm" id="setupEditCatsBtn">${ico('edit', 16)} تعديل الفئات</button>
        </div>
        <div class="setup-selected-grid">${summaryHTML}</div>
      </section>

      <!-- 2. Match Name + Two Team Names -->
      <section class="setup-card">
        <div class="setup-card-header">
          <div class="setup-card-title">${ico('tag', 19)} اسم الجلسة وأسماء الفريقين</div>
        </div>

        <div class="form-group">
          <label class="form-label" for="setupMatchTitle">اسم اللعبة / الجلسة</label>
          <input type="text" id="setupMatchTitle" class="form-input" value="${setupDraft.matchTitle}" placeholder="مثال: تحدي شباب الاستراحة" />
        </div>

        <div class="form-grid-2">
          <div class="setup-team-box blue-box">
            <label class="form-label" for="setupBlueName">${ico('teamBlue', 16)} اسم الفريق الأول (فئات 1 - 3)</label>
            <input type="text" id="setupBlueName" class="form-input" value="${settings.blueTeamName}" placeholder="الفريق الأزرق" />
          </div>
          <div class="setup-team-box red-box">
            <label class="form-label" for="setupRedName">${ico('teamRed', 16)} اسم الفريق الثاني (فئات 4 - 6)</label>
            <input type="text" id="setupRedName" class="form-input" value="${settings.redTeamName}" placeholder="الفريق الأحمر" />
          </div>
        </div>
      </section>

      <!-- 3. Lifelines + Round Timer -->
      <section class="setup-card">
        <div class="setup-card-header">
          <div class="setup-card-title">${ico('bolt', 19)} وسائل المساعدة المتاحة لكل فريق ووقت الجولة</div>
        </div>

        <div class="lifelines-toggle-grid">${lifelinesHTML}</div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding-top:6px;">
          <div>
            <div class="form-label" style="margin-bottom:6px;">${ico('timer', 16)} وقت الجولة / السؤال:</div>
            <div class="timer-pills-row">${timerHTML}</div>
          </div>

          ${
            activeMode === 'top10'
              ? `
                <div class="setup-trap-panel">
                  <div class="form-label" style="margin-bottom:6px;">${ico('ban', 16)} خصم الكلمة المحظورة (الفخ) ونظام النقاط:</div>
                  <div class="timer-pills-row" style="margin-bottom:8px;">
                    <button type="button" class="timer-choice-btn ${setupDraft.forbiddenPenalty === 200 ? 'active' : ''}" data-setup-penalty="200">${ico('ban', 15)} -200 نقطة</button>
                    <button type="button" class="timer-choice-btn ${setupDraft.forbiddenPenalty === 300 ? 'active' : ''}" data-setup-penalty="300">${ico('ban', 15)} -300 نقطة</button>
                  </div>
                  <label style="display:inline-flex;align-items:center;gap:8px;font-weight:800;font-size:0.86rem;cursor:pointer;">
                    <input type="checkbox" id="setupAllowNeg" ${setupDraft.allowNegativeScore ? 'checked' : ''} style="width:18px;height:18px;" />
                    <span>السماح بنزول النقاط تحت الصفر (سالب) عند الوقوع في الفخ</span>
                  </label>
                  <div style="margin-top:6px;font-size:0.82rem;font-weight:800;color:#2B534A;">
                    ${ico('trophy', 16)} نظام النقاط العكسي مفعّل تلقائياً: المركز 1 = 100 نقطة حتى المركز 10 = 1000 نقطة (+ باركود الحكم السري قبل الجولة 1).
                  </div>
                </div>
              `
              : ''
          }
        </div>
      </section>

      <!-- 4. Launch Match CTA -->
      <button type="button" class="setup-start-btn" id="setupLaunchMatchBtn">
        ابدأ اللعب ${ico('play', 18)}
      </button>
    `;

    root.querySelector('#setupEditCatsBtn')?.addEventListener('click', () => {
      setupDraft.matchTitle = root.querySelector('#setupMatchTitle')?.value.trim() || 'تحدي الاستراحة';
      window.SoundFX.click();
      showLobbyView(activeMode);
    });

    root.querySelectorAll('[data-setup-life]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-setup-life');
        setupDraft.enabledLifelines[key] = !setupDraft.enabledLifelines[key];
        setupDraft.matchTitle = root.querySelector('#setupMatchTitle')?.value.trim() || 'تحدي الاستراحة';
        window.SoundFX.click();
        renderSetupScreen();
      });
    });

    root.querySelectorAll('[data-setup-timer]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setupDraft.roundTimerSec = Number(btn.getAttribute('data-setup-timer')) || 60;
        setupDraft.matchTitle = root.querySelector('#setupMatchTitle')?.value.trim() || 'تحدي الاستراحة';
        window.SoundFX.click();
        renderSetupScreen();
      });
    });

    root.querySelectorAll('[data-setup-penalty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setupDraft.forbiddenPenalty = Number(btn.getAttribute('data-setup-penalty')) === 300 ? 300 : 200;
        setupDraft.matchTitle = root.querySelector('#setupMatchTitle')?.value.trim() || 'تحدي الاستراحة';
        window.SoundFX.click();
        renderSetupScreen();
      });
    });

    root.querySelector('#setupAllowNeg')?.addEventListener('change', (e) => {
      setupDraft.allowNegativeScore = !!e.target.checked;
    });

    root.querySelector('#setupLaunchMatchBtn')?.addEventListener('click', () => {
      const matchTitle = root.querySelector('#setupMatchTitle')?.value.trim() || 'تحدي الاستراحة';
      const blueTeamName = root.querySelector('#setupBlueName')?.value.trim() || 'الفريق الأزرق';
      const redTeamName = root.querySelector('#setupRedName')?.value.trim() || 'الفريق الأحمر';
      const allowNegEl = root.querySelector('#setupAllowNeg');

      setupDraft.matchTitle = matchTitle;
      if (allowNegEl) setupDraft.allowNegativeScore = !!allowNegEl.checked;

      const settingsUpdate = { blueTeamName, redTeamName };
      if (activeMode === 'top10') {
        settingsUpdate.top10TimerSec = setupDraft.roundTimerSec;
        settingsUpdate.forbiddenPenalty = setupDraft.forbiddenPenalty;
        settingsUpdate.allowNegativeScore = setupDraft.allowNegativeScore;
      } else if (activeMode === 'seen_jeem') {
        settingsUpdate.seenJeemTimerSec = setupDraft.roundTimerSec;
      } else {
        settingsUpdate.charadesTimerSec = setupDraft.roundTimerSec;
      }

      window.StorageService.saveSettings(settingsUpdate);
      // Fresh match starts cleanly at 0 - 0 (permanent played_games_${email} is NEVER touched!)
      window.StorageService.saveScores({ blue: 0, red: 0 });
      refreshScoreboard();
      window.SoundFX.win();

      const matchConfig = {
        mode: activeMode,
        matchTitle,
        categoryIds: selectedCategoryIds.slice(0, MAX_SELECTION),
        blueTeamName,
        redTeamName,
        roundTimerSec: setupDraft.roundTimerSec,
        forbiddenPenalty: setupDraft.forbiddenPenalty,
        allowNegativeScore: setupDraft.allowNegativeScore,
        enabledLifelines: { ...setupDraft.enabledLifelines }
      };

      if (window.CartoonTransitions) {
        window.CartoonTransitions.playStartGame(() => launchConfiguredMatch(matchConfig));
      } else {
        launchConfiguredMatch(matchConfig);
      }
    });
  }

  function launchConfiguredMatch(matchConfig) {
    if (matchConfig.mode === 'top10') {
      window.Top10Mode.startMatch(matchConfig);
    } else if (matchConfig.mode === 'seen_jeem') {
      window.SeenJeemMode.startMatch(matchConfig);
    } else if (matchConfig.mode === 'charades') {
      window.CharadesMode.startMatch(matchConfig);
    }
  }

  // ==================== 4-SCREEN NAVIGATION (TEAMS VISIBLE ONLY ON SCREEN 4!) ====================
  function hideAllMainViews() {
    ['homeView', 'lobbyView', 'setupView', 'gameView'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    });
    const teams = document.getElementById('headerTeams');
    const backHome = document.getElementById('backToHomeBtn');
    const backCats = document.getElementById('backToCategoriesBtn');
    const homeBrand = document.getElementById('homeBrandPill');
    const lobbyBrand = document.getElementById('lobbyBrandGroup');
    const homeActions = document.getElementById('homeHeaderActions');
    const centerBrand = document.getElementById('centerBrandWrap');
    const accBtn = document.getElementById('accountBtn');
    if (teams) teams.hidden = true;
    if (backHome) backHome.hidden = true;
    if (backCats) backCats.hidden = true;
    if (homeBrand) homeBrand.hidden = true;
    if (lobbyBrand) lobbyBrand.hidden = true;
    if (homeActions) homeActions.hidden = true;
    if (centerBrand) centerBrand.hidden = true;
    if (accBtn) accBtn.hidden = false;
  }

  function showHomeView() {
    window.Top10Mode.cleanup();
    window.SeenJeemMode.cleanup();
    window.CharadesMode.cleanup();
    hideAllMainViews();

    document.getElementById('appShell')?.setAttribute('data-view', 'home');
    document.getElementById('appShell')?.removeAttribute('data-game-mode');
    const home = document.getElementById('homeView');
    const game = document.getElementById('gameView');
    const homeBrand = document.getElementById('homeBrandPill');
    const homeActions = document.getElementById('homeHeaderActions');
    const subtitle = document.getElementById('brandSubtitle');
    if (home) home.hidden = false;
    if (game) game.innerHTML = '';
    if (homeBrand) homeBrand.hidden = false;
    if (homeActions) homeActions.hidden = false;
    if (subtitle) subtitle.textContent = 'منصة ألعاب الاستراحة الجماعية — 3 أوضاع مستقلة';

    setHeaderActiveTurn(null);
    window.SoundFX?.setScreenContext('home');
    refreshAudioQuickButtons();
    refreshAll();
  }

  function showLobbyView(optionalMode = null) {
    window.Top10Mode.cleanup();
    window.SeenJeemMode.cleanup();
    window.CharadesMode.cleanup();
    hideAllMainViews();

    document.getElementById('appShell')?.setAttribute('data-view', 'lobby');
    document.getElementById('appShell')?.removeAttribute('data-game-mode');
    const lobby = document.getElementById('lobbyView');
    const game = document.getElementById('gameView');
    const backHome = document.getElementById('backToHomeBtn');
    const lobbyBrand = document.getElementById('lobbyBrandGroup');
    if (lobby) lobby.hidden = false;
    if (game) game.innerHTML = '';
    if (backHome) backHome.hidden = false;
    if (lobbyBrand) lobbyBrand.hidden = false;

    activeSectionFilter = 'all';
    setHeaderActiveTurn(null);
    setMode(optionalMode || activeMode);
    window.SoundFX?.setScreenContext('lobby');
    refreshAudioQuickButtons();
    refreshAccountHeader();
    updateVersionFooter();
  }

  function showSetupView() {
    if (selectedCategoryIds.length !== MAX_SELECTION) {
      toast(`يرجى اختيار ${MAX_SELECTION} فئات أولاً`, 'warning');
      return;
    }
    hideAllMainViews();

    document.getElementById('appShell')?.setAttribute('data-view', 'setup');
    document.getElementById('appShell')?.removeAttribute('data-game-mode');
    const setup = document.getElementById('setupView');
    const backCats = document.getElementById('backToCategoriesBtn');
    const centerBrand = document.getElementById('centerBrandWrap');
    const subtitle = document.getElementById('brandSubtitle');
    if (setup) setup.hidden = false;
    if (backCats) backCats.hidden = false;
    if (centerBrand) centerBrand.hidden = false;
    if (subtitle) subtitle.textContent = `إعداد الجلسة — ${window.GAME_MODES[activeMode].name}`;

    setHeaderActiveTurn(null);
    window.SoundFX?.setScreenContext('setup');
    renderSetupScreen();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showGameView() {
    hideAllMainViews();

    document.getElementById('appShell')?.setAttribute('data-view', 'game');
    document.getElementById('appShell')?.setAttribute('data-game-mode', activeMode);
    window.SoundFX?.setScreenContext('game');
    const game = document.getElementById('gameView');
    const teams = document.getElementById('headerTeams');
    const centerBrand = document.getElementById('centerBrandWrap');
    const accBtn = document.getElementById('accountBtn');
    const subtitle = document.getElementById('brandSubtitle');
    if (game) game.hidden = false;
    if (teams) teams.hidden = false; // Team scorecards visible ONLY in Screen 4 (Actual Gameplay)!
    if (centerBrand) centerBrand.hidden = false;
    if (accBtn) accBtn.hidden = true; // Compact bar inside gameplay handles navigation cleanly
    if (subtitle) subtitle.textContent = `جلسة اللعب — ${window.GAME_MODES[activeMode]?.name || ''}`;

    refreshScoreboard();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function refreshAll() {
    refreshAccountHeader();
    refreshScoreboard();
    updateVersionFooter();
    renderHomeModeCards();
    if (!document.getElementById('lobbyView')?.hidden) {
      renderSections();
    }
  }

  function refreshAudioQuickButtons() {
    const s = window.StorageService.getSettings();
    const bgmBtn = document.getElementById('quickBgmBtn');
    const sfxBtn = document.getElementById('quickSfxBtn');
    if (bgmBtn) {
      bgmBtn.classList.toggle('is-muted', !s.bgmEnabled);
      bgmBtn.setAttribute('aria-pressed', String(!!s.bgmEnabled));
      const icoEl = bgmBtn.querySelector('span[aria-hidden]');
      if (icoEl) icoEl.innerHTML = ico(s.bgmEnabled ? 'music' : 'musicOff', 17);
    }
    if (sfxBtn) {
      sfxBtn.classList.toggle('is-muted', !s.sfxEnabled);
      sfxBtn.setAttribute('aria-pressed', String(!!s.sfxEnabled));
      const icoEl = sfxBtn.querySelector('span[aria-hidden]');
      if (icoEl) icoEl.innerHTML = ico(s.sfxEnabled ? 'volume' : 'volumeOff', 17);
    }
  }

  function init() {
    document.getElementById('quickBgmBtn')?.addEventListener('click', () => {
      const on = window.SoundFX.toggleBgm();
      refreshAudioQuickButtons();
      toast(on ? 'تم تشغيل موسيقى الجاز الكرتونية' : 'تم كتم الموسيقى الخلفية', on ? 'music' : 'musicOff');
    });
    document.getElementById('quickSfxBtn')?.addEventListener('click', () => {
      const on = window.SoundFX.toggleSfx();
      refreshAudioQuickButtons();
      toast(on ? 'تم تفعيل المؤثرات الصوتية' : 'تم كتم المؤثرات الصوتية', on ? 'volume' : 'volumeOff');
    });

    document.getElementById('accountBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openAccountModal();
    });
    document.getElementById('homeLogoBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      showHomeView();
    });
    document.getElementById('homeBrandPill')?.addEventListener('click', () => {
      window.SoundFX.click();
      showHomeView();
    });
    document.getElementById('lobbyLogoHomeBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      showHomeView();
    });
    document.getElementById('backToHomeBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      showHomeView();
    });
    document.getElementById('backToCategoriesBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      showLobbyView(activeMode);
    });
    document.getElementById('redTeamCard')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openTeamEditorModal();
    });
    document.getElementById('blueTeamCard')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openTeamEditorModal();
    });

    // Mode Tabs in Screen 2
    document.querySelectorAll('.mode-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const nextMode = tab.getAttribute('data-mode');
        if (!nextMode || nextMode === activeMode) return;
        window.SoundFX.click();
        if (window.CartoonTransitions) {
          window.CartoonTransitions.playForMode(nextMode, () => setMode(nextMode));
        } else {
          setMode(nextMode);
        }
      });
    });

    // Search & Random Picker & Collapse/Expand All & Sticky Dock Actions
    const searchInput = document.getElementById('categorySearchInput');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value || '';
      renderSections();
    });
    document.getElementById('clearSearchBtn')?.addEventListener('click', () => {
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      renderSections();
    });
    document.getElementById('randomPickBtn')?.addEventListener('click', pickRandomCategories);

    document.getElementById('toggleAllSectionsBtn')?.addEventListener('click', () => {
      const allSecs = getOrganizedSections();
      const allClosed = allSecs.every((s) => collapsedSections.has(s.id));
      if (allClosed) collapsedSections.clear();
      else allSecs.forEach((s) => collapsedSections.add(s.id));
      window.SoundFX.click();
      renderSections();
    });

    document.getElementById('dockClearBtn')?.addEventListener('click', () => {
      if (!selectedCategoryIds.length) return;
      selectedCategoryIds = [];
      window.SoundFX.click();
      updateSelectionVisualsOnly();
      toast('تم مسح جميع الفئات المختارة', 'trash');
    });

    document.getElementById('goToSetupBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      showSetupView();
    });

    // Footer buttons
    document.getElementById('howToPlayBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openHowToPlayModal();
    });
    document.getElementById('statsBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openStatsModal();
    });
    document.getElementById('addCustomBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openAddCustomCategoryModal();
    });
    document.getElementById('settingsBtn')?.addEventListener('click', () => {
      window.SoundFX.click();
      window.Modals.openSettingsModal();
    });

    // Start directly on Screen 1 (Landing / Home)
    showHomeView();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    toast,
    refreshAll,
    refreshScoreboard,
    refreshAudioQuickButtons,
    setHeaderActiveTurn,
    showHomeView,
    showLobbyView,
    showSetupView,
    showGameView,
    setMode,
    renderCatIconHTML
  };
})();
