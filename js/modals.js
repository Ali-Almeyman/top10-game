/**
 * modals.js
 * Neo-Brutalist modal manager + all platform dialogs:
 *  - Email-only Login / Switch Account (preserves `played_games_${email}` permanently)
 *  - Team Score & Name Editor
 *  - Game Settings Modal
 *  - Statistics Modal (per-email breakdown across all 3 modes & 12 categories)
 *  - How to Play Modal (interactive guide for all 3 modes)
 *  - Add Custom Category Modal
 */
window.Modals = (function () {
  let currentOnClose = null;

  function ico(name, size = 18) {
    return window.LammaIcons ? window.LammaIcons.svg(name, { size }) : '';
  }

  function open({ title, bodyHTML, footerHTML = '', wide = false, onMount = null, onClose = null }) {
    const backdrop = document.getElementById('modalBackdrop');
    const dialog = document.getElementById('modalDialog');
    if (!backdrop || !dialog) return;

    currentOnClose = onClose;
    dialog.className = wide ? 'modal-dialog modal-wide' : 'modal-dialog';
    dialog.innerHTML = `
      <div class="modal-header">
        <h3 class="modal-title">${title}</h3>
        <button type="button" class="modal-close" id="modalCloseX" aria-label="إغلاق">${ico('close', 17)}</button>
      </div>
      <div class="modal-body">${bodyHTML}</div>
      ${footerHTML ? `<div class="modal-footer">${footerHTML}</div>` : ''}
    `;

    backdrop.hidden = false;
    dialog.querySelector('#modalCloseX')?.addEventListener('click', close);

    if (typeof onMount === 'function') onMount(dialog);
  }

  function close() {
    const backdrop = document.getElementById('modalBackdrop');
    if (backdrop) backdrop.hidden = true;
    if (typeof currentOnClose === 'function') {
      const fn = currentOnClose;
      currentOnClose = null;
      fn();
    }
  }

  // Close when clicking backdrop outside dialog or pressing Escape
  document.addEventListener('click', (e) => {
    const backdrop = document.getElementById('modalBackdrop');
    if (backdrop && !backdrop.hidden && e.target === backdrop) {
      close();
    }
  });
  document.addEventListener('keydown', (e) => {
    const backdrop = document.getElementById('modalBackdrop');
    if (e.key === 'Escape' && backdrop && !backdrop.hidden) {
      close();
    }
  });

  // ==================== 1. EMAIL LOGIN / SWITCH MODAL ====================
  function openAccountModal() {
    const currentEmail = window.StorageService.getCurrentEmail();
    const knownEmails = window.StorageService.getAllKnownEmails();

    const savedListHTML = knownEmails
      .map((em) => {
        const rec = window.StorageService.getPlayedRecord(em);
        const total =
          Object.values(rec.top10).reduce((s, a) => s + a.length, 0) +
          Object.values(rec.seen_jeem).reduce((s, a) => s + a.length, 0) +
          Object.values(rec.charades).reduce((s, a) => s + a.length, 0);
        const isActive = em === currentEmail;
        return `
          <button type="button" class="nb-btn nb-btn-sm ${isActive ? 'nb-btn-gold' : 'nb-btn-cream'}" data-switch-email="${em}" style="justify-content:space-between;width:100%;">
            <span style="direction:ltr;">${em}</span>
            <span>${isActive ? `${ico('checkCircle', 16)} الحساب النشط` : `لُعب ${total}`}</span>
          </button>
        `;
      })
      .join('');

    open({
      title: `${ico('user', 20)} الدخول بالإيميل وسجل الألعاب الدائم`,
      bodyHTML: `
        <div class="info-box">
          يتم حفظ جميع الألعاب التي لعبتها بشكل دائم لكل إيميل في المفتاح <code>played_games_${currentEmail}</code> <strong>بدون تصفير أبداً</strong> لضمان عدم تكرار الأسئلة عند العودة لاحقاً!
        </div>
        <form id="emailLoginForm" style="display:flex;flex-direction:column;gap:10px;">
          <div class="form-group">
            <label class="form-label" for="emailInput">أدخل إيميلك (بدون كلمة مرور):</label>
            <input type="email" id="emailInput" class="form-input" style="direction:ltr;text-align:left;" value="${currentEmail}" required placeholder="name@example.com" />
          </div>
          <button type="submit" class="nb-btn nb-btn-gold">حفظ وتفعيل الحساب ${ico('check', 16)}</button>
        </form>
        <div class="form-group">
          <div class="form-label">الحسابات المحفوظة على هذا الجهاز:</div>
          <div style="display:flex;flex-direction:column;gap:7px;">${savedListHTML}</div>
        </div>
      `,
      onMount(dialog) {
        dialog.querySelector('#emailLoginForm')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const val = dialog.querySelector('#emailInput')?.value.trim();
          if (window.StorageService.setCurrentEmail(val)) {
            window.SoundFX.reveal();
            close();
            window.App.refreshAll();
            window.App.toast(`تم تسجيل الدخول بحساب: ${val}`, 'user');
          } else {
            window.App.toast('يرجى إدخال إيميل صحيح', 'warning');
          }
        });
        dialog.querySelectorAll('[data-switch-email]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const em = btn.getAttribute('data-switch-email');
            window.StorageService.setCurrentEmail(em);
            window.SoundFX.click();
            close();
            window.App.refreshAll();
            window.App.toast(`تم التبديل إلى: ${em}`, 'user');
          });
        });
      }
    });
  }

  // ==================== 2. TEAM SCORE & NAME QUICK MODAL ====================
  function openTeamEditorModal() {
    const settings = window.StorageService.getSettings();
    const scores = window.StorageService.getScores();

    open({
      title: `${ico('medal', 20)} إدارة الفريقين والنقاط`,
      bodyHTML: `
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">${ico('teamRed', 16)} اسم الفريق الأحمر</label>
            <input type="text" class="form-input" id="editRedName" value="${settings.redTeamName}" />
            <label class="form-label" style="margin-top:6px;">نقاط الأحمر</label>
            <input type="number" class="form-input" id="editRedScore" value="${scores.red}" min="0" step="50" />
          </div>
          <div class="form-group">
            <label class="form-label">${ico('teamBlue', 16)} اسم الفريق الأزرق</label>
            <input type="text" class="form-input" id="editBlueName" value="${settings.blueTeamName}" />
            <label class="form-label" style="margin-top:6px;">نقاط الأزرق</label>
            <input type="number" class="form-input" id="editBlueScore" value="${scores.blue}" min="0" step="50" />
          </div>
        </div>
        <div class="info-box">
          ملاحظة: تصفير نقاط الجلسة الحالية يعيد عدّاد الفريقين إلى 0 فقط، ولا يمس سجل الألعاب الملعوبة المحفوظ لكل إيميل.
        </div>
      `,
      footerHTML: `
        <button type="button" class="nb-btn nb-btn-red nb-btn-sm" id="resetScoresOnlyBtn">تصفير نقاط الجلسة</button>
        <button type="button" class="nb-btn nb-btn-gold" id="saveTeamsBtn">حفظ التعديلات ${ico('check', 16)}</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#resetScoresOnlyBtn')?.addEventListener('click', () => {
          dialog.querySelector('#editRedScore').value = 0;
          dialog.querySelector('#editBlueScore').value = 0;
          window.SoundFX.click();
        });
        dialog.querySelector('#saveTeamsBtn')?.addEventListener('click', () => {
          window.StorageService.saveSettings({
            redTeamName: dialog.querySelector('#editRedName').value.trim() || 'الفريق الأحمر',
            blueTeamName: dialog.querySelector('#editBlueName').value.trim() || 'الفريق الأزرق'
          });
          window.StorageService.saveScores({
            red: Number(dialog.querySelector('#editRedScore').value) || 0,
            blue: Number(dialog.querySelector('#editBlueScore').value) || 0
          });
          window.SoundFX.reveal();
          close();
          window.App.refreshScoreboard();
          window.App.toast('تم تحديث أسماء ونقاط الفريقين', 'checkCircle');
        });
      }
    });
  }

  // ==================== 3. GAME SETTINGS MODAL ====================
  function openSettingsModal() {
    const s = window.StorageService.getSettings();

    open({
      title: `${ico('settings', 20)} إعدادات اللعبة`,
      bodyHTML: `
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">${ico('teamRed', 16)} اسم الفريق الأحمر</label>
            <input type="text" class="form-input" id="setRedName" value="${s.redTeamName}" />
          </div>
          <div class="form-group">
            <label class="form-label">${ico('teamBlue', 16)} اسم الفريق الأزرق</label>
            <input type="text" class="form-input" id="setBlueName" value="${s.blueTeamName}" />
          </div>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">${ico('timer', 16)} مؤقت جولة توب 10 (بالثواني)</label>
            <select class="form-select" id="setTop10Time">
              ${[30, 45, 60, 90, 120].map((v) => `<option value="${v}" ${s.top10TimerSec === v ? 'selected' : ''}>${v} ثانية</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">${ico('timer', 16)} مؤقت سؤال س ج (بالثواني)</label>
            <select class="form-select" id="setSjTime">
              ${[30, 45, 60, 90].map((v) => `<option value="${v}" ${s.seenJeemTimerSec === v ? 'selected' : ''}>${v} ثانية</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">${ico('timer', 16)} مؤقت التمثيل في ولا كلمة</label>
            <select class="form-select" id="setChTime">
              ${[45, 60, 90, 120].map((v) => `<option value="${v}" ${s.charadesTimerSec === v ? 'selected' : ''}>${v} ثانية</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">${ico('ban', 16)} خصم الكلمة المحظورة الافتراضي (توب 10)</label>
            <select class="form-select" id="setForbiddenPenalty">
              <option value="200" ${s.forbiddenPenalty !== 300 ? 'selected' : ''}>-200 نقطة</option>
              <option value="300" ${s.forbiddenPenalty === 300 ? 'selected' : ''}>-300 نقطة</option>
            </select>
          </div>
        </div>

        <label style="display:flex;align-items:center;gap:10px;font-weight:900;cursor:pointer;">
          <input type="checkbox" id="setAllowNeg" ${s.allowNegativeScore ? 'checked' : ''} style="width:20px;height:20px;" />
          <span>${ico('minus', 15)} السماح بنزول النقاط تحت الصفر (سالب) عند الوقوع في فخ الكلمات المحظورة</span>
        </label>

        <div class="form-group">
          <label class="form-label">${ico('mobile', 16)} رابط الشبكة المحلية لباركود ولا كلمة (اختياري)</label>
          <input type="text" class="form-input" style="direction:ltr;text-align:left;" id="setQrBase" value="${s.qrBaseUrl || ''}" placeholder="مثال: http://192.168.1.10:8000" />
        </div>

        <div class="settings-audio-panel">
          <div class="settings-audio-title">${ico('trumpet', 20)} الصوتيات ومشاهد الانتقالات الكرتونية (1930s Swing)</div>

          <label class="settings-check-row">
            <input type="checkbox" id="setTransitions" ${s.transitionsEnabled !== false ? 'checked' : ''} />
            <span>${ico('clapper', 17)} تفعيل مشاهد الانتقالات الكرتونية الكوميدية (قابلة للتخطي بالضغط)</span>
          </label>

          <label class="settings-check-row">
            <input type="checkbox" id="setBgm" ${s.bgmEnabled !== false ? 'checked' : ''} />
            <span>${ico('music', 17)} تفعيل موسيقى الجاز الكرتونية الخلفية (تتوقف تلقائياً أثناء الأسئلة)</span>
          </label>

          <label class="settings-check-row">
            <input type="checkbox" id="setSound" ${s.sfxEnabled !== false ? 'checked' : ''} />
            <span>${ico('volume', 17)} تفعيل المؤثرات الصوتية الكرتونية (SFX)</span>
          </label>

          <div class="settings-vol-row">
            <label class="form-label" for="setVolume" style="margin:0;">${ico('sliders', 17)} مستوى الصوت العام: <strong id="setVolVal">${Math.round((s.masterVolume ?? 0.45) * 100)}%</strong></label>
            <input type="range" id="setVolume" class="settings-vol-slider" min="0" max="100" step="5" value="${Math.round((s.masterVolume ?? 0.45) * 100)}" />
          </div>

          <div class="form-group" style="margin-top:4px;">
            <label class="form-label" style="font-size:0.82rem;">${ico('music', 15)} ملف موسيقى محلي بديل (اختياري — مثال: assets/audio/retro-swing.mp3)</label>
            <input type="text" class="form-input" style="direction:ltr;text-align:left;font-size:0.84rem;" id="setCustomBgm" value="${s.customBgmUrl || ''}" placeholder="اتركه فارغاً لاستخدام محرك الجاز المدمج تلقائياً" />
          </div>
        </div>
      `,
      footerHTML: `
        <button type="button" class="nb-btn nb-btn-cream" id="cancelSetBtn">إلغاء</button>
        <button type="button" class="nb-btn nb-btn-gold" id="saveSetBtn">حفظ الإعدادات ${ico('check', 16)}</button>
      `,
      onMount(dialog) {
        const volSlider = dialog.querySelector('#setVolume');
        const volVal = dialog.querySelector('#setVolVal');
        volSlider?.addEventListener('input', () => {
          const pct = Number(volSlider.value) || 0;
          if (volVal) volVal.textContent = `${pct}%`;
          window.SoundFX?.setMasterVolume(pct / 100);
        });

        dialog.querySelector('#cancelSetBtn')?.addEventListener('click', close);
        dialog.querySelector('#saveSetBtn')?.addEventListener('click', () => {
          const sfxOn = dialog.querySelector('#setSound').checked;
          const bgmOn = dialog.querySelector('#setBgm').checked;
          const transOn = dialog.querySelector('#setTransitions').checked;
          const vol01 = Math.max(0, Math.min(1, (Number(volSlider?.value) || 45) / 100));

          window.StorageService.saveSettings({
            redTeamName: dialog.querySelector('#setRedName').value.trim() || 'الفريق الأحمر',
            blueTeamName: dialog.querySelector('#setBlueName').value.trim() || 'الفريق الأزرق',
            top10TimerSec: Number(dialog.querySelector('#setTop10Time').value) || 60,
            seenJeemTimerSec: Number(dialog.querySelector('#setSjTime').value) || 45,
            charadesTimerSec: Number(dialog.querySelector('#setChTime').value) || 60,
            forbiddenPenalty: Number(dialog.querySelector('#setForbiddenPenalty').value) === 300 ? 300 : 200,
            allowNegativeScore: dialog.querySelector('#setAllowNeg').checked,
            qrBaseUrl: dialog.querySelector('#setQrBase').value.trim(),
            soundEnabled: sfxOn,
            sfxEnabled: sfxOn,
            bgmEnabled: bgmOn,
            transitionsEnabled: transOn,
            masterVolume: vol01,
            customBgmUrl: dialog.querySelector('#setCustomBgm')?.value.trim() || ''
          });
          window.SoundFX?.refreshAudioSettings();
          window.SoundFX?.reveal();
          window.App.refreshAudioQuickButtons?.();
          close();
          window.App.refreshScoreboard();
          window.App.toast('تم حفظ إعدادات اللعبة والصوتيات بنجاح', 'settings');
        });
      }
    });
  }

  // ==================== 4. STATISTICS MODAL ====================
  function openStatsModal() {
    const email = window.StorageService.getCurrentEmail();
    const rec = window.StorageService.getPlayedRecord(email);
    const cats = window.DataLoader.getAllCategories();

    const countMode = (m) => Object.values(rec[m] || {}).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
    const t10Count = countMode('top10');
    const sjCount = countMode('seen_jeem');
    const chCount = countMode('charades');

    const rowsHTML = cats
      .map((cat) => {
        const ex = Array.isArray(cat.excludedModes) ? cat.excludedModes : [];
        const t10Excluded = ex.includes('top10');
        const sjExcluded = ex.includes('seen_jeem');
        const chExcluded = ex.includes('charades');
        const t1 = t10Excluded ? 0 : window.DataLoader.getActualGameCount('top10', cat.id);
        const t2 = sjExcluded ? 0 : window.DataLoader.getActualGameCount('seen_jeem', cat.id);
        const t3 = chExcluded ? 0 : window.DataLoader.getActualGameCount('charades', cat.id);
        const r1 = t10Excluded ? 0 : Math.max(0, t1 - window.StorageService.getPlayedCount('top10', cat.id, email));
        const r2 = sjExcluded ? 0 : Math.max(0, t2 - window.StorageService.getPlayedCount('seen_jeem', cat.id, email));
        const r3 = chExcluded ? 0 : Math.max(0, t3 - window.StorageService.getPlayedCount('charades', cat.id, email));
        return `
          <div style="display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;gap:8px;align-items:center;padding:7px 10px;background:#FFFDF7;border:2px solid #11372F;border-radius:9px;font-weight:800;font-size:0.84rem;">
            <span>${cat.name}</span>
            <span style="text-align:center;">${t10Excluded ? '—' : `${ico('trophy', 15)} باقي ${r1}/${t1}`}</span>
            <span style="text-align:center;">${sjExcluded ? '—' : `${ico('chat', 15)} باقي ${r2}/${t2}`}</span>
            <span style="text-align:center;">${chExcluded ? '—' : `${ico('shush', 15)} باقي ${r3}/${t3}`}</span>
          </div>
        `;
      })
      .join('');

    const recentHTML = rec.stats.history.length
      ? rec.stats.history
          .slice(0, 6)
          .map((h) => {
            const modeName = window.GAME_MODES[h.mode]?.name || h.mode;
            const wBadge = h.winner === 'blue' ? `${ico('teamBlue', 14)} فوز الأزرق` : h.winner === 'red' ? `${ico('teamRed', 14)} فوز الأحمر` : `${ico('handshake', 15)} تعادل`;
            return `<div style="display:flex;justify-content:space-between;padding:6px 10px;background:#FFFDF7;border:2px solid #11372F;border-radius:8px;font-size:0.82rem;font-weight:800;">
              <span>[${modeName}] ${h.categoryName} — ${h.gameTitle}</span>
              <span>${wBadge}</span>
            </div>`;
          })
          .join('')
      : `<div style="text-align:center;color:#5D756F;font-weight:800;padding:10px;">لم تُسجّل مباريات مكتملة بعد لهذا الحساب.</div>`;

    open({
      title: `${ico('stats', 20)} الإحصائيات الدائمة — ${email}`,
      wide: true,
      bodyHTML: `
        <div class="stats-summary-grid">
          <div class="stat-kpi">
            <div class="stat-kpi-val">${t10Count}</div>
            <div class="stat-kpi-lbl">${ico('trophy', 16)} توب 10</div>
          </div>
          <div class="stat-kpi">
            <div class="stat-kpi-val">${sjCount}</div>
            <div class="stat-kpi-lbl">${ico('chat', 16)} س ج</div>
          </div>
          <div class="stat-kpi">
            <div class="stat-kpi-val">${chCount}</div>
            <div class="stat-kpi-lbl">${ico('shush', 16)} ولا كلمة</div>
          </div>
          <div class="stat-kpi" style="background:#FFF7DE;">
            <div class="stat-kpi-val">${rec.stats.redWins} : ${rec.stats.blueWins}</div>
            <div class="stat-kpi-lbl">${ico('teamRed', 14)} انتصارات ${ico('teamBlue', 14)}</div>
          </div>
        </div>

        <div class="form-group">
          <div class="form-label">الألعاب المتبقية لكل فئة (العدد الفعلي — بدون تصفير تلقائي):</div>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow-y:auto;">${rowsHTML}</div>
        </div>

        <div class="form-group">
          <div class="form-label">آخر الجولات المسجلة:</div>
          <div style="display:flex;flex-direction:column;gap:6px;">${recentHTML}</div>
        </div>
      `,
      footerHTML: `
        <button type="button" class="nb-btn nb-btn-teal nb-btn-sm" id="exportStatsBtn">${ico('download', 16)} تصدير سجل الحساب JSON</button>
        <button type="button" class="nb-btn nb-btn-gold" id="closeStatsBtn">إغلاق</button>
      `,
      onMount(dialog) {
        dialog.querySelector('#closeStatsBtn')?.addEventListener('click', close);
        dialog.querySelector('#exportStatsBtn')?.addEventListener('click', () => {
          const blob = new Blob([JSON.stringify(rec, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `played_games_${email.replace(/[^a-z0-9]/gi, '_')}.json`;
          a.click();
          URL.revokeObjectURL(url);
          window.App.toast('تم تصدير سجل الإحصائيات', 'download');
        });
      }
    });
  }

  // ==================== 5. HOW TO PLAY MODAL ====================
  function openHowToPlayModal() {
    open({
      title: `${ico('question', 20)} كيف نلعب؟ — دليل الأوضاع الثلاثة`,
      wide: true,
      bodyHTML: `
        <div class="info-box" style="background:#FFF3CC;">
          <strong>${ico('trophy', 17)} 1. وضع توب 10 (النقاط العكسية + 6 فخاخ + باركود الحكم / الكتابة الذكية):</strong><br>
          • <strong>النقاط العكسية:</strong> المركز 1 = 100 نقطة، المركز 2 = 200... حتى المركز 10 = <strong>1000 نقطة</strong> (وتُضاعف عند دبل ×2)!<br>
          • <strong>باركود الحكم السري:</strong> قبل الجولة 1 يمسح الحكم الباركود بجواله لعرض الإجابات الـ 10 و<strong>6 كلمات محظورة (3 فخاخ -200 و3 فخاخ ثقيلة -300)</strong>، أو اختر «تخطي» لتفعيل <strong>${ico('quill', 15)} الكتابة الذكية</strong> مع زر «${ico('back', 14)} تراجع عن آخر حركة».<br>
          • <strong>الكلمات المحظورة (الفخ):</strong> إذا ذكر الفريق كلمة محظورة يُخصم 200 أو 300 نقطة مع تنبيه واهتزاز وتحويل الدور!
        </div>

        <div class="info-box" style="background:#E4F6EF;">
          <strong>${ico('chat', 17)} 2. وضع س ج — أسئلة وأجوبة (200 / 400 / 600):</strong><br>
          • لوحة الـ 6 فئات × 6 أسئلة (36 سؤالاً بقيم 200 / 400 / 600).<br>
          • لكل فريق وسائل مساعدة: <strong>${ico('bolt', 15)} ×2 دبل النقاط</strong>، <strong>${ico('phone', 15)} اتصال بصديق (+30ث)</strong>، <strong>${ico('pit', 15)} حفرة الخصم</strong>، و<strong>${ico('two', 15)} جاوب جوابين</strong>.
        </div>

        <div class="info-box" style="background:#E8F1FF;">
          <strong>${ico('shush', 17)} 3. وضع ولا كلمة (التمثيل الصامت بالباركود QR):</strong><br>
          • يظهر باركود محلي فوري على الشاشة الرئيسية لكل بطاقة.<br>
          • يمسح الممثل الباركود بجواله ليظهر التحدي على جوال الممثل وحده!<br>
          • يشغّل المقدم المؤقت ويبدأ التمثيل بدون أي كلام حتى يخمّن فريقه الإجابة.
        </div>
      `,
      footerHTML: `<button type="button" class="nb-btn nb-btn-gold" id="closeHelpBtn">فهمت، لنبدأ اللعب! ${ico('gamepad', 18)}</button>`,
      onMount(dialog) {
        dialog.querySelector('#closeHelpBtn')?.addEventListener('click', close);
      }
    });
  }

  // ==================== 6. ADD CUSTOM CATEGORY MODAL ====================
  function openAddCustomCategoryModal() {
    const presets = window.LammaIcons?.CUSTOM_CATEGORY_PRESETS || [{ key: 'star', label: 'نجمة' }];
    let selectedIconKey = 'clapper';

    const presetButtonsHTML = presets
      .map(
        (p) => `
          <button type="button" class="custom-icon-opt ${p.key === selectedIconKey ? 'active' : ''}" data-pick-ico="${p.key}" title="${p.label}">
            ${ico(p.key, 22)}
          </button>
        `
      )
      .join('');

    open({
      title: `${ico('plus', 19)} إضافة فئة مخصصة جديدة`,
      wide: true,
      bodyHTML: `
        <form id="customCatForm" style="display:flex;flex-direction:column;gap:12px;">
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">اسم الفئة</label>
              <input type="text" class="form-input" id="custName" required placeholder="مثال: مسلسلات عربية" />
            </div>
            <div class="form-group">
              <label class="form-label">لون خلفية البطاقة</label>
              <input type="color" class="form-input" id="custColor" value="#F5B731" style="width:90px;padding:4px;" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">اختر أيقونة الفئة (هوية لمّة)</label>
            <div class="custom-icon-picker" id="custIconPicker">${presetButtonsHTML}</div>
          </div>

          <div class="form-group">
            <label class="form-label">${ico('trophy', 16)} عنوان لعبة «توب 10» الأولى في هذه الفئة</label>
            <input type="text" class="form-input" id="custTop10Title" required placeholder="مثال: أشهر 10 مسلسلات خليجية" />
          </div>

          <div class="form-group">
            <label class="form-label">أدخل 10 إجابات (سطر لكل إجابة — يمكنك إضافة الإحصائية بعد علامة | مثل: الاسم | 2020)</label>
            <textarea class="form-textarea" id="custTop10Items" rows="6" required placeholder="1. الإجابة الأولى | إحصائية&#10;2. الإجابة الثانية | إحصائية&#10;..."></textarea>
          </div>

          <div class="form-group">
            <label class="form-label">${ico('shush', 16)} كلمات «ولا كلمة» (اختياري — 6 سطور)</label>
            <textarea class="form-textarea" id="custCharades" rows="3" placeholder="كلمة 1&#10;كلمة 2&#10;..."></textarea>
          </div>
        </form>
      `,
      footerHTML: `
        <button type="button" class="nb-btn nb-btn-cream" id="cancelCustBtn">إلغاء</button>
        <button type="button" class="nb-btn nb-btn-gold" id="saveCustBtn">إضافة الفئة للمنصة ${ico('check', 16)}</button>
      `,
      onMount(dialog) {
        dialog.querySelectorAll('[data-pick-ico]').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedIconKey = btn.getAttribute('data-pick-ico') || 'star';
            dialog.querySelectorAll('[data-pick-ico]').forEach((b) => b.classList.toggle('active', b === btn));
            window.SoundFX.click();
          });
        });

        dialog.querySelector('#cancelCustBtn')?.addEventListener('click', close);
        dialog.querySelector('#saveCustBtn')?.addEventListener('click', () => {
          const name = dialog.querySelector('#custName').value.trim();
          const color = dialog.querySelector('#custColor').value || '#F5B731';
          const t10Title = dialog.querySelector('#custTop10Title').value.trim();
          const lines = dialog
            .querySelector('#custTop10Items')
            .value.split('\n')
            .map((l) => l.trim())
            .filter(Boolean);

          if (!name || !t10Title || lines.length < 3) {
            window.App.toast('يرجى كتابة اسم الفئة وعنوان توب 10 و3 إجابات على الأقل', 'warning');
            return;
          }

          const items = [];
          for (let i = 0; i < 10; i++) {
            const raw = lines[i] || `إجابة رقم ${i + 1}`;
            const [ans, stat] = raw.split('|').map((s) => s.trim());
            items.push({
              rank: i + 1,
              answer: ans.replace(/^\d+[\.\-\)]\s*/, ''),
              stat: stat || `#${i + 1}`
            });
          }

          const charLines = dialog
            .querySelector('#custCharades')
            .value.split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
          const chCards = (charLines.length ? charLines : items.slice(0, 6).map((x) => x.answer)).slice(0, 6).map((w, idx) => ({
            id: `c-${idx + 1}`,
            word: w,
            hint: name,
            difficulty: idx >= 4 ? 'صعب' : 'متوسط'
          }));

          const sjQuestions = [200, 200, 400, 400, 600, 600].map((pts, idx) => ({
            id: `q-${idx + 1}`,
            points: pts,
            question: `في قائمة «${t10Title}»، ما هي الإجابة صاحبة المركز رقم ${idx + 1}؟`,
            answer: items[idx]?.answer || '-',
            hint: items[idx]?.stat || ''
          }));

          const id = 'custom-' + Date.now();
          window.StorageService.addCustomCategory({
            id,
            name,
            custom: true,
            iconKey: selectedIconKey,
            color,
            totalGames: 1,
            keywords: [name],
            games: {
              top10: [{ id: `${id}-t10-1`, title: t10Title, subtitle: 'فئة مخصصة', items }],
              seen_jeem: [{ id: `${id}-sj-1`, title: `تحدي ${name}`, questions: sjQuestions }],
              charades: [{ id: `${id}-ch-1`, title: `تمثيل ${name}`, cards: chCards }]
            }
          });

          window.DataLoader.invalidateCache();
          window.SoundFX.win();
          close();
          window.App.refreshAll();
          window.App.toast(`تمت إضافة فئة «${name}» بنجاح!`, 'sparkles');
        });
      }
    });
  }

  return {
    open,
    close,
    openAccountModal,
    openTeamEditorModal,
    openSettingsModal,
    openStatsModal,
    openHowToPlayModal,
    openAddCustomCategoryModal
  };
})();
