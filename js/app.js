/**
 * FIDDY Main Application Shell & Dual-Priority Today Overview Controller
 * 100% Local Offline-First Architecture:
 * - 5-Tab Navigation: Today (1), Study (2), Nutrition (3), Activity (4), Analytics (5)
 * - Dual-Priority Today View: Daily Study Hours Ring next to Calorie/Macro Ring,
 *   Pinned Exam D-Day Countdown, Duolingo-Style Dynamic Streak Widget, SRS Due Queue
 * - Native Android HapticFeedback + Local Smart Reminder Engine + Keyboard Shortcuts
 */
window.FiddyApp = (function () {
  const NAV_TABS = ['today', 'study', 'nutrition', 'activity', 'analytics'];
  let currentView = 'today';
  let lastHapticAt = 0;

  function haptic(modeOrMs) {
    const now = Date.now();
    if (now - lastHapticAt < 35) return;
    lastHapticAt = now;

    try {
      if (typeof modeOrMs === 'string') {
        if (window.Android && typeof window.Android.triggerHaptic === 'function') {
          window.Android.triggerHaptic(modeOrMs);
          return;
        }
        const fallbackMs = modeOrMs === 'heavy' ? 25 : (modeOrMs === 'confirm' || modeOrMs === 'meal') ? 16 : modeOrMs === 'tick' ? 8 : 10;
        if (navigator.vibrate) navigator.vibrate(fallbackMs);
      } else {
        const ms = Number(modeOrMs) || 10;
        if (window.Android && typeof window.Android.vibrate === 'function') {
          window.Android.vibrate(ms);
        } else if (window.Android && typeof window.Android.triggerHaptic === 'function') {
          window.Android.triggerHaptic(ms >= 18 ? 'confirm' : 'tap');
        } else if (navigator.vibrate) {
          navigator.vibrate(ms);
        }
      }
    } catch (_) {}
  }

  function toast(message, options) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const opts = options || {};

    while (container.children.length >= 2) {
      container.firstChild.remove();
    }

    const node = document.createElement('div');
    node.className = 'pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#111111] text-white text-xs font-medium border border-[#333333] transition-opacity duration-200 w-full sm:w-auto';

    const textSpan = document.createElement('span');
    textSpan.className = 'truncate';
    textSpan.textContent = message;
    node.appendChild(textSpan);

    if (opts.undoable) {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'shrink-0 px-2 py-0.5 rounded bg-[#10B981] text-[#000000] text-[11px] font-semibold hover:opacity-90 transition';
      undoBtn.textContent = 'Undo';
      undoBtn.onclick = () => {
        if (window.FiddyStore.undoLastAction()) {
          haptic('tick');
          node.remove();
          toast('Last action undone');
        }
      };
      node.appendChild(undoBtn);
    }

    container.appendChild(node);
    const duration = opts.undoable ? 4200 : 2400;
    setTimeout(() => {
      if (!node.parentNode) return;
      node.style.opacity = '0';
      setTimeout(() => node.remove(), 220);
    }, duration);
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function navigate(viewId) {
    if (!NAV_TABS.includes(viewId)) viewId = 'today';
    if (currentView !== viewId) haptic('tap');
    currentView = viewId;

    document.querySelectorAll('.fiddy-view').forEach((v) => v.classList.add('hidden'));
    const target = document.getElementById(`view-${viewId}`);
    if (target) target.classList.remove('hidden');

    NAV_TABS.forEach((id) => {
      const sideBtn = document.getElementById(`rail-btn-${id}`);
      const mobBtn = document.getElementById(`mob-btn-${id}`);
      const active = id === viewId;
      if (sideBtn) {
        sideBtn.className = active
          ? 'w-full flex items-center justify-center lg:justify-between px-2.5 lg:px-3 py-2.5 lg:py-2 rounded-lg text-xs font-medium bg-[#111111] text-white transition'
          : 'w-full flex items-center justify-center lg:justify-between px-2.5 lg:px-3 py-2.5 lg:py-2 rounded-lg text-xs font-medium text-[#666666] hover:text-[#111111] hover:bg-[#F9F9F8] transition';
      }
      if (mobBtn) {
        mobBtn.className = active
          ? 'flex flex-col items-center justify-center gap-1 py-1 px-2 min-w-[56px] text-[#111111] transition'
          : 'flex flex-col items-center justify-center gap-1 py-1 px-2 min-w-[56px] text-[#666666] transition';
      }
    });

    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderDateRibbon() {
    const ribbon = document.getElementById('today-date-ribbon');
    if (!ribbon) return;
    const st = window.FiddyStore.getState();
    const today = window.FiddyStore.todayStr();
    const anchor = window.FiddyStore.parseDate(st.selectedDate);

    const days = [];
    for (let i = -5; i <= 1; i++) {
      const d = new Date(anchor);
      d.setDate(anchor.getDate() + i);
      days.push(d);
    }

    ribbon.innerHTML = days.map((d) => {
      const dStr = window.FiddyStore.formatDate(d);
      const isSel = dStr === st.selectedDate;
      const isToday = dStr === today;
      const sum = window.FiddyMath.computeDaySummary(st.dailyLogs[dStr], st.targets, st.profile);
      const wk = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dotColor = sum.isFrozen
        ? 'bg-[#38BDF8]'
        : !sum.hasAnyLog
          ? ''
          : sum.adherenceScore >= 80
            ? 'bg-[#10B981]'
            : sum.adherenceScore >= 40
              ? 'bg-[#F59E0B]'
              : 'bg-[#EF4444]';

      return `
        <button type="button" onclick="FiddyApp.selectDate('${dStr}')"
          class="flex-1 min-w-[46px] py-2 px-1 rounded-lg border text-center transition flex flex-col items-center gap-0.5 ${
            isSel ? 'bg-[#111111] text-white border-[#111111]' :
            isToday ? 'bg-[#F9F9F8] text-[#111111] border-[#111111]/40' :
            'bg-white text-[#666666] border-[#E5E5E5] hover:border-[#111111]'
          }">
          <span class="text-[10px] font-medium uppercase">${wk}</span>
          <span class="font-mono tabular-nums text-xs font-semibold">${d.getDate()}</span>
          <span class="w-1.5 h-1.5 rounded-full ${dotColor || 'bg-transparent'}"></span>
        </button>
      `;
    }).join('');
  }

  function renderExamCountdownCardHtml(st) {
    const exam = window.FiddyStore.getPinnedExam();
    const today = window.FiddyStore.parseDate(window.FiddyStore.todayStr());

    if (!exam) {
      return `
        <div class="editorial-card p-4 flex items-center justify-between gap-3">
          <div>
            <div class="text-[10px] font-mono uppercase tracking-[0.16em] text-[#666666]">EXAM D-DAY COUNTDOWN</div>
            <div class="text-xs text-[#111111] font-medium mt-0.5">Pin an exam or deadline to anchor your daily study plan.</div>
          </div>
          <button type="button" onclick="FiddyApp.openExamModal()"
            class="px-3 py-1.5 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg shrink-0 transition">
            + Pin Exam
          </button>
        </div>
      `;
    }

    const targetDate = window.FiddyStore.parseDate(exam.date);
    const diffDays = Math.ceil((targetDate - today) / 86400000);
    const dLabel = diffDays > 0 ? `D-${diffDays}` : diffDays === 0 ? 'D-DAY' : `D+${Math.abs(diffDays)}`;
    const badgeColor = diffDays <= 7 && diffDays >= 0 ? 'text-[#EF4444]' : diffDays <= 21 && diffDays >= 0 ? 'text-[#F59E0B]' : 'text-[#10B981]';

    const startRef = exam.createdDate ? window.FiddyStore.parseDate(exam.createdDate) : today;
    const totalSpan = Math.max(1, Math.round((targetDate - startRef) / 86400000));
    const elapsed = Math.max(0, Math.round((today - startRef) / 86400000));
    const progressPct = diffDays <= 0 ? 100 : Math.min(100, Math.max(4, Math.round((elapsed / totalSpan) * 100)));

    const prettyExamDate = targetDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    return `
      <div class="editorial-card p-4 space-y-3 h-full flex flex-col justify-between">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="text-[10px] font-mono uppercase tracking-[0.16em] text-[#666666]">PINNED EXAM D-DAY</div>
            <div class="flex items-baseline gap-2 mt-1 flex-wrap">
              <span class="font-mono tabular-nums text-2xl font-bold ${badgeColor}">${dLabel}</span>
              <span class="text-sm font-semibold text-[#111111] truncate">• ${escapeHtml(exam.title)}</span>
            </div>
            <div class="text-[11px] font-mono text-[#666666] mt-0.5">${prettyExamDate}${st.exams.length > 1 ? ` · ${st.exams.length} milestones tracked` : ''}</div>
          </div>
          <button type="button" onclick="FiddyApp.openExamModal()"
            class="px-2.5 py-1 bg-white border border-[#E5E5E5] hover:border-[#111111] text-[11px] font-medium text-[#111111] rounded-lg shrink-0 transition">
            Edit
          </button>
        </div>

        <div class="space-y-1.5">
          <div class="h-1.5 w-full rounded-full bg-[#ECECEB] overflow-hidden">
            <div class="h-full rounded-full bg-[#111111] transition-all duration-300" style="width:${progressPct}%"></div>
          </div>
          <div class="flex items-center justify-between text-[10px] font-mono text-[#666666]">
            <span>Countdown active</span>
            <button type="button" onclick="FiddyApp.navigate('study')" class="text-[#111111] font-sans font-medium hover:opacity-70">Open Study Hub →</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderTodayView() {
    const host = document.getElementById('view-today');
    if (!host) return;
    const st = window.FiddyStore.getState();
    const log = window.FiddyStore.ensureDayLog(st.selectedDate);
    const sum = window.FiddyMath.computeDaySummary(log, st.targets, st.profile);
    const brief = window.FiddyMath.computeDailyBriefing(st, st.selectedDate);
    const dueSrs = window.FiddyStore.getDueRevisions(window.FiddyStore.todayStr());
    const today = window.FiddyStore.todayStr();
    const isToday = st.selectedDate === today;

    const selDateObj = window.FiddyStore.parseDate(st.selectedDate);
    const prettyDate = selDateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    const adhColor = sum.adherenceScore >= 80 ? 'text-[#10B981]' : sum.adherenceScore >= 40 ? 'text-[#F59E0B]' : 'text-[#666666]';
    const waterPct = Math.min(100, Math.round((sum.waterMl / Math.max(1000, sum.waterTargetMl)) * 100));

    host.innerHTML = `
      <div class="space-y-5">
        <!-- Editorial Header Row -->
        <div class="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5E5E5] pb-3">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-lg font-semibold tracking-tight text-[#111111]">${isToday ? 'Today' : prettyDate}</h2>
              ${!isToday ? `<button type="button" onclick="FiddyApp.selectDate('${today}')" class="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F9F9F8] border border-[#E5E5E5] text-[#111111] hover:border-[#111111]">Jump to Today</button>` : ''}
              ${sum.isRestDay ? `<span class="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#10B981]/15 text-[#10B981]">Active Recovery</span>` : ''}
            </div>
            <p class="text-xs text-[#666666]">${prettyDate} · Dual-Priority Study & Performance OS</p>
          </div>
          <div class="flex flex-wrap items-center gap-2 font-mono tabular-nums text-xs">
            <button type="button" onclick="FiddyApp.toggleTodayRestDay()"
              class="px-2.5 py-1 rounded-md border text-[11px] font-sans font-medium flex items-center gap-1.5 transition ${
                sum.isRestDay ? 'bg-[#111111] text-white border-[#111111]' : 'bg-[#F9F9F8] text-[#111111] border-[#E5E5E5] hover:border-[#111111]'
              }">
              <i data-lucide="battery-charging" class="w-3.5 h-3.5"></i>
              <span>${sum.isRestDay ? 'Rest Day On' : 'Rest Day'}</span>
            </button>
            <button type="button" onclick="ShareCardModal.openDaily()"
              class="px-2.5 py-1 rounded-md bg-[#F9F9F8] border border-[#E5E5E5] hover:border-[#111111] text-[#111111] text-[11px] font-sans font-medium flex items-center gap-1.5 transition">
              <i data-lucide="share-2" class="w-3.5 h-3.5"></i>
              <span>Share Card</span>
            </button>
            <span class="px-2.5 py-1 rounded-md bg-[#F9F9F8] border border-[#E5E5E5]">
              Score <strong class="${adhColor}">${sum.adherenceScore}%</strong>
            </span>
          </div>
        </div>

        <!-- 7-Day Scrubber Strip -->
        <div id="today-date-ribbon" class="flex items-center gap-1.5 overflow-x-auto no-scrollbar"></div>

        <!-- TOP HERO STRIP: Duolingo-Style Streak Widget + Pinned Exam D-Day Countdown -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div class="lg:col-span-7">${window.StreakWidget.renderMainCardHtml()}</div>
          <div class="lg:col-span-5">${renderExamCountdownCardHtml(st)}</div>
        </div>

        <!-- Proactive Local Daily Briefing -->
        <div class="editorial-card p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="space-y-0.5 min-w-0">
            <div class="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-[#10B981]">
              <i data-lucide="compass" class="w-3.5 h-3.5"></i>
              <span>Daily Briefing · 100% Local</span>
            </div>
            <p class="text-xs text-[#111111] font-medium leading-snug">${escapeHtml(brief.line1)}</p>
            <p class="text-xs text-[#666666] leading-snug">${escapeHtml(brief.line2)}</p>
          </div>
          <button type="button" onclick="CommandPalette.open()"
            class="shrink-0 px-3.5 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg flex items-center justify-center gap-1.5 transition">
            <i data-lucide="zap" class="w-3.5 h-3.5"></i>
            <span>Quick Log</span>
            <span class="hidden lg:inline font-mono text-[10px] opacity-70 ml-1">⌘K</span>
          </button>
        </div>

        <!-- DUAL-PRIORITY RINGS: Daily Study Hours Ring + Calorie/Macro Ring Side-by-Side -->
        <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <div class="editorial-card p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <div class="flex items-center gap-2">
                <i data-lucide="book-open" class="w-4 h-4 text-[#3B82F6]"></i>
                <h3 class="text-xs font-semibold text-[#111111]">Daily Study Hours</h3>
              </div>
              <button type="button" onclick="FiddyApp.navigate('study')" class="text-[11px] font-medium text-[#111111] hover:opacity-70">
                + Start Focus →
              </button>
            </div>
            <div id="today-study-ring"></div>
          </div>

          <div class="editorial-card p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <div class="flex items-center gap-2">
                <i data-lucide="utensils" class="w-4 h-4 text-[#10B981]"></i>
                <h3 class="text-xs font-semibold text-[#111111]">Energy & Macronutrients</h3>
              </div>
              <button type="button" onclick="FiddyApp.navigate('nutrition')" class="text-[11px] font-medium text-[#111111] hover:opacity-70">
                + Log Meal →
              </button>
            </div>
            <div id="today-macro-ring"></div>
          </div>
        </div>

        <!-- Due for Revision Today (SRS Queue surfaced on Today when due) -->
        ${window.StudyHub.renderDueSrsCardHtml(dueSrs, true)}

        <!-- BOTTOM BENTO ROW: Ledger + Hydration + Quick Favorites / Telemetry -->
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 items-start">
          <!-- Daily Unified Ledger -->
          <div class="xl:col-span-6 editorial-card p-5 space-y-3">
            <div class="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <h3 class="text-xs font-semibold text-[#111111]">Daily Study, Meal & Workout Ledger</h3>
              <span class="font-mono tabular-nums text-[11px] text-[#666666]">
                ${log.studyBlocks.length}S · ${log.meals.length}M · ${log.workouts.length}W
              </span>
            </div>

            ${(log.meals.length === 0 && log.workouts.length === 0 && log.studyBlocks.length === 0)
              ? `<div class="py-7 text-center space-y-2.5">
                  <p class="text-xs text-[#666666]">No entries yet for ${st.selectedDate}.</p>
                  <div class="flex flex-wrap items-center justify-center gap-2">
                    <button type="button" onclick="FiddyApp.navigate('study')" class="px-3 py-1.5 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">+ Study Block</button>
                    <button type="button" onclick="FiddyApp.navigate('nutrition')" class="px-3 py-1.5 bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#111111] text-xs font-medium rounded-lg transition">+ Log Meal</button>
                    <button type="button" onclick="FiddyApp.navigate('activity')" class="px-3 py-1.5 bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#111111] text-xs font-medium rounded-lg transition">+ Workout</button>
                  </div>
                </div>`
              : `<div class="divide-y divide-[#E5E5E5] text-xs">
                  ${log.studyBlocks.map((b) => `
                    <div class="py-2.5 flex items-center justify-between gap-2">
                      <div class="min-w-0 flex items-center gap-2">
                        <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${b.color || '#3B82F6'};"></span>
                        <div class="min-w-0">
                          <div class="truncate text-[#111111] font-medium"><span class="text-[10px] font-mono uppercase text-[#666666] mr-1.5">Study</span>${escapeHtml(b.subject)}</div>
                          <div class="text-[10px] font-mono tabular-nums text-[#666666]">${b.startTime ? `${b.startTime}–${b.endTime}` : ''}${b.notes ? ` · ${escapeHtml(b.notes)}` : ''}</div>
                        </div>
                      </div>
                      <span class="font-mono tabular-nums text-[#111111] font-semibold shrink-0">${b.durationMin}m</span>
                    </div>
                  `).join('')}
                  ${log.meals.map((m) => `
                    <div class="py-2.5 flex items-center justify-between gap-2">
                      <div class="min-w-0">
                        <div class="truncate text-[#111111] font-medium"><span class="text-[10px] font-mono uppercase text-[#666666] mr-1.5">Meal</span>${escapeHtml(m.name)}</div>
                        <div class="text-[10px] font-mono tabular-nums text-[#666666]">${escapeHtml(m.servingLabel)} · C ${m.carbs_g}g · F ${m.fat_g}g</div>
                      </div>
                      <span class="font-mono tabular-nums text-[#111111] shrink-0 text-right">${m.calories} kcal<br><span class="text-[10px] text-[#10B981]">${m.protein_g}g P</span></span>
                    </div>
                  `).join('')}
                  ${log.workouts.map((w) => `
                    <div class="py-2.5 flex items-center justify-between gap-2">
                      <div class="min-w-0">
                        <div class="truncate text-[#111111] font-medium"><span class="text-[10px] font-mono uppercase text-[#10B981] mr-1.5">Workout</span>${escapeHtml(w.type)} (${w.durationMin}m)</div>
                        <div class="text-[10px] font-mono tabular-nums text-[#666666]">${w.distanceKm ? `${w.distanceKm}km · ${window.FiddyMath.formatPace(w.durationMin, w.distanceKm)}` : w.reps ? `${w.reps} reps` : w.intensity}</div>
                      </div>
                      <div class="flex items-center gap-2 shrink-0">
                        <span class="font-mono tabular-nums text-[#10B981]">+${w.caloriesBurned} kcal</span>
                        <button type="button" onclick="ShareCardModal.openWorkout('${w.id}')" title="Share Card"
                          class="p-1 text-[#666666] hover:text-[#111111]"><i data-lucide="share-2" class="w-3.5 h-3.5"></i></button>
                      </div>
                    </div>
                  `).join('')}
                </div>`
            }
          </div>

          <!-- Dynamic Hydration + Quick Stats -->
          <div class="xl:col-span-3 space-y-4">
            <div class="editorial-card p-4 space-y-3">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-1.5">
                  <i data-lucide="droplets" class="w-3.5 h-3.5 text-[#10B981]"></i>
                  <h3 class="text-xs font-semibold text-[#111111]">Dynamic Hydration</h3>
                </div>
                <span class="font-mono tabular-nums text-[11px] font-semibold text-[#111111]">${(sum.waterMl / 1000).toFixed(2)} / ${(sum.waterTargetMl / 1000).toFixed(2)}L</span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-[#ECECEB] overflow-hidden">
                <div class="h-full rounded-full bg-[#10B981] transition-all duration-300" style="width:${waterPct}%"></div>
              </div>
              <div class="text-[10px] font-mono tabular-nums text-[#666666]">
                Base ${(sum.waterBaseMl / 1000).toFixed(2)}L${sum.waterSweatBonusMl > 0 ? ` <span class="text-[#10B981]">+${sum.waterSweatBonusMl}ml sweat</span>` : ' · auto-adjusts on cardio'}
              </div>
              <div class="grid grid-cols-2 gap-2">
                <button type="button" onclick="FiddyApp.addHydration(250)"
                  class="py-1.5 bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#111111] text-[11px] font-mono font-medium rounded-lg transition">+250ml</button>
                <button type="button" onclick="FiddyApp.addHydration(500)"
                  class="py-1.5 bg-[#111111] hover:bg-[#333333] text-white text-[11px] font-mono font-medium rounded-lg transition">+500ml</button>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <button type="button" onclick="FiddyApp.navigate('activity')" class="editorial-card p-3 text-left hover:border-[#111111] transition">
                <span class="text-[10px] text-[#666666] block">Training</span>
                <div class="font-mono tabular-nums text-base font-semibold text-[#111111] mt-1">${sum.workoutMin}<span class="text-[10px] font-normal text-[#666666]">/${st.targets.workoutMin}m</span></div>
                <div class="text-[10px] font-mono tabular-nums text-[#10B981] mt-0.5">+${sum.activeBurn} kcal</div>
              </button>
              <button type="button" onclick="FiddyApp.quickLogWeight()" class="editorial-card p-3 text-left hover:border-[#111111] transition">
                <span class="text-[10px] text-[#666666] block">Bodyweight</span>
                <div class="font-mono tabular-nums text-base font-semibold text-[#111111] mt-1">${log.bodyweightKg || st.profile.weightKg}<span class="text-[10px] font-normal text-[#666666]"> kg</span></div>
                <div class="text-[10px] font-mono tabular-nums text-[#666666] mt-0.5">Goal ${st.profile.targetWeightKg}</div>
              </button>
            </div>
          </div>

          <!-- Quick-Log Indian Favorites -->
          <div class="xl:col-span-3 editorial-card p-4 space-y-2.5">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-semibold text-[#111111]">Quick-Log Favorites</h3>
              <button type="button" onclick="FiddyApp.navigate('nutrition')" class="text-[11px] text-[#666666] hover:text-[#111111]">All</button>
            </div>
            <div class="space-y-1.5">
              ${st.favorites.slice(0, 3).map((fav) => `
                <div class="p-2 bg-white border border-[#E5E5E5] rounded-lg flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-medium text-[#111111] truncate">${escapeHtml(fav.name)}</div>
                    <div class="text-[10px] font-mono tabular-nums text-[#666666]">${fav.calories} kcal · P ${fav.protein_g}g</div>
                  </div>
                  <button type="button" onclick="MealLogger.logFav('${fav.id}')"
                    class="shrink-0 px-2.5 py-1 bg-[#111111] hover:bg-[#333333] text-white text-[11px] font-medium rounded-md transition">+ Log</button>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    renderDateRibbon();
    window.StudyRingComponent.render('today-study-ring', log, sum, st.targets, st.subjects);
    window.MacroRingComponent.render('today-macro-ring', sum, st.targets);
    if (window.lucide) window.lucide.createIcons();
  }

  function renderCurrentView() {
    if (currentView === 'today') renderTodayView();
    else if (currentView === 'study') window.StudyHub.render();
    else if (currentView === 'nutrition') window.MealLogger.render();
    else if (currentView === 'activity') window.ActivityTracker.render();
    else if (currentView === 'analytics') window.AnalyticsDashboard.render();

    const streakEl = document.getElementById('rail-streak-val');
    if (streakEl) streakEl.textContent = `${window.FiddyStore.calculateStreak()}d`;
    if (window.StreakWidget) window.StreakWidget.refresh();
  }

  // ==================== EXAM D-DAY MODAL ====================
  function openExamModal() {
    haptic('tap');
    const modal = document.getElementById('exam-modal');
    if (modal) modal.classList.add('open');
    renderExamModalBody();
  }

  function closeExamModal() {
    const modal = document.getElementById('exam-modal');
    if (modal) modal.classList.remove('open');
  }

  function renderExamModalBody() {
    const body = document.getElementById('exam-modal-body');
    if (!body) return;
    const st = window.FiddyStore.getState();
    const defaultDate = window.FiddyStore.addDays(window.FiddyStore.todayStr(), 30);

    body.innerHTML = `
      <form onsubmit="FiddyApp.submitExam(event)" class="space-y-2.5 p-3 rounded-xl bg-[#F9F9F8] border border-[#E5E5E5]">
        <div class="text-xs font-semibold text-[#111111]">Add & Pin New Exam / Milestone</div>
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input type="text" id="exam-title-in" required placeholder="e.g., Semester Finals, GATE 2027"
            class="sm:col-span-7 px-3 py-2 text-xs bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none" />
          <input type="date" id="exam-date-in" required value="${defaultDate}"
            class="sm:col-span-5 px-2.5 py-2 text-xs font-mono bg-white border border-[#E5E5E5] rounded-lg outline-none" />
        </div>
        <button type="submit" class="w-full py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
          + Add & Pin to Today
        </button>
      </form>

      <div class="space-y-1.5">
        ${(st.exams || []).length === 0
          ? `<p class="text-xs text-[#666666] text-center py-3">No exam countdowns yet.</p>`
          : st.exams.map((ex) => {
              const d = Math.ceil((window.FiddyStore.parseDate(ex.date) - window.FiddyStore.parseDate(window.FiddyStore.todayStr())) / 86400000);
              const dStr = d > 0 ? `D-${d}` : d === 0 ? 'D-DAY' : `D+${Math.abs(d)}`;
              return `
                <div class="p-2.5 bg-white border border-[#E5E5E5] rounded-lg flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-medium text-[#111111] truncate">
                      <span class="font-mono font-bold mr-1.5">${dStr}</span>${escapeHtml(ex.title)}
                    </div>
                    <div class="text-[10px] font-mono text-[#666666]">${ex.date}${ex.pinned ? ' · Pinned on Today' : ''}</div>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    ${!ex.pinned ? `<button type="button" onclick="FiddyApp.pinExam('${ex.id}')" class="px-2 py-1 text-[10px] bg-[#F9F9F8] border border-[#E5E5E5] hover:border-[#111111] rounded font-medium">Pin</button>` : ''}
                    <button type="button" onclick="FiddyApp.deleteExam('${ex.id}')" class="p-1 text-[#666666] hover:text-[#EF4444]">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                  </div>
                </div>
              `;
            }).join('')
        }
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
  }

  function submitExam(e) {
    e.preventDefault();
    const title = document.getElementById('exam-title-in').value.trim();
    const date = document.getElementById('exam-date-in').value;
    if (!title || !date) return;
    window.FiddyStore.addExam({ title, date, pinned: true });
    haptic('confirm');
    toast(`Pinned countdown: ${title}`, { undoable: true });
    renderExamModalBody();
  }

  function pinExam(id) {
    window.FiddyStore.pinExam(id);
    haptic('tick');
    renderExamModalBody();
  }

  function deleteExam(id) {
    window.FiddyStore.deleteExam(id);
    haptic('tap');
    renderExamModalBody();
  }

  // ==================== MANUAL DAILY TARGET OVERRIDE MODAL ====================
  function openTargetModal() {
    haptic('tap');
    const modal = document.getElementById('target-override-modal');
    if (modal) modal.classList.add('open');
    renderTargetModalBody();
  }

  function closeTargetModal() {
    const modal = document.getElementById('target-override-modal');
    if (modal) modal.classList.remove('open');
  }

  function updateTargetMacroSanity() {
    const p = Number(document.getElementById('target-pro-in')?.value) || 0;
    const c = Number(document.getElementById('target-carbs-in')?.value) || 0;
    const f = Number(document.getElementById('target-fat-in')?.value) || 0;
    const est = Math.round(p * 4 + c * 4 + f * 9);
    const el = document.getElementById('target-macro-kcal-est');
    if (el) el.textContent = `${est} kcal`;
  }

  function autoSplitTargetMacros() {
    const cal = Math.max(800, Number(document.getElementById('target-cal-in')?.value) || 2000);
    const pro = Math.round((cal * 0.28) / 4);
    const fat = Math.round((cal * 0.25) / 9);
    const carbs = Math.max(20, Math.round((cal - pro * 4 - fat * 9) / 4));
    const fib = Math.max(20, Math.round((cal / 1000) * 14));
    const pEl = document.getElementById('target-pro-in');
    const cEl = document.getElementById('target-carbs-in');
    const fEl = document.getElementById('target-fat-in');
    const fibEl = document.getElementById('target-fib-in');
    if (pEl) pEl.value = String(pro);
    if (cEl) cEl.value = String(carbs);
    if (fEl) fEl.value = String(fat);
    if (fibEl) fibEl.value = String(fib);
    updateTargetMacroSanity();
    haptic('tick');
  }

  function renderTargetModalBody() {
    const body = document.getElementById('target-override-body');
    if (!body) return;
    const st = window.FiddyStore.getState();
    const t = st.targets || {};
    const macroKcal = Math.round((Number(t.protein_g) || 0) * 4 + (Number(t.carbs_g) || 0) * 4 + (Number(t.fat_g) || 0) * 9);

    body.innerHTML = `
      <form onsubmit="FiddyApp.submitManualTargets(event)" class="space-y-3.5">
        <div class="p-3 rounded-lg bg-[#F9F9F8] border border-[#E5E5E5] flex items-center justify-between text-xs font-mono tabular-nums">
          <span class="text-[#666666]">Estimated TDEE: <strong class="text-[#111111]">${t.tdee || 2200} kcal</strong></span>
          <span class="text-[10px] ${t.manualOverride ? 'text-[#10B981]' : 'text-[#666666]'}">${t.manualOverride ? 'Manual Override' : 'Auto Formula'}</span>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label for="target-cal-in" class="text-[11px] font-semibold text-[#111111]">Daily Calories (kcal)</label>
            <button type="button" onclick="FiddyApp.autoSplitTargetMacros()" class="text-[10px] text-[#666666] hover:text-[#111111] underline">Auto-split macros</button>
          </div>
          <input type="number" id="target-cal-in" required min="800" max="8000" step="10" value="${t.calories || 2000}"
            class="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <label for="target-pro-in" class="text-[10px] text-[#666666] block mb-1">Protein (g)</label>
            <input type="number" id="target-pro-in" required min="0" max="500" step="1" value="${t.protein_g || 130}"
              oninput="FiddyApp.updateTargetMacroSanity()"
              class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
          </div>
          <div>
            <label for="target-carbs-in" class="text-[10px] text-[#666666] block mb-1">Carbs (g)</label>
            <input type="number" id="target-carbs-in" required min="0" max="900" step="1" value="${t.carbs_g || 220}"
              oninput="FiddyApp.updateTargetMacroSanity()"
              class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
          </div>
          <div>
            <label for="target-fat-in" class="text-[10px] text-[#666666] block mb-1">Fats (g)</label>
            <input type="number" id="target-fat-in" required min="0" max="300" step="1" value="${t.fat_g || 60}"
              oninput="FiddyApp.updateTargetMacroSanity()"
              class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
          </div>
          <div>
            <label for="target-fib-in" class="text-[10px] text-[#666666] block mb-1">Fiber (g)</label>
            <input type="number" id="target-fib-in" required min="0" max="120" step="1" value="${t.fiber_g || 30}"
              class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
          </div>
        </div>

        <div class="text-[11px] font-mono tabular-nums text-[#666666] flex items-center justify-between">
          <span>Macro energy (4P + 4C + 9F):</span>
          <strong id="target-macro-kcal-est" class="text-[#111111]">${macroKcal} kcal</strong>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E5E5E5]">
          <button type="button" onclick="FiddyApp.resetTargetsToTdee()"
            class="px-3 py-2 text-xs font-medium text-[#666666] hover:text-[#111111] bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg transition">
            Reset to TDEE
          </button>
          <div class="flex items-center gap-2">
            <button type="button" onclick="FiddyApp.closeTargetModal()"
              class="px-3 py-2 text-xs font-medium text-[#666666] hover:text-[#111111]">Cancel</button>
            <button type="submit"
              class="px-4 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
              Save Targets
            </button>
          </div>
        </div>
      </form>
    `;
    if (window.lucide) window.lucide.createIcons();
  }

  function submitManualTargets(e) {
    if (e) e.preventDefault();
    const calories = Number(document.getElementById('target-cal-in')?.value);
    const protein_g = Number(document.getElementById('target-pro-in')?.value);
    const carbs_g = Number(document.getElementById('target-carbs-in')?.value);
    const fat_g = Number(document.getElementById('target-fat-in')?.value);
    const fiber_g = Number(document.getElementById('target-fib-in')?.value);
    if (!calories || calories < 800) {
      toast('Enter a valid calorie target (min 800 kcal)');
      return;
    }
    window.FiddyStore.updateManualTargets({ calories, protein_g, carbs_g, fat_g, fiber_g });
    closeTargetModal();
    haptic('confirm');
    toast(`Daily targets updated (${Math.round(calories)} kcal · ${Math.round(protein_g)}g P)`, { undoable: true });
  }

  function resetTargetsToTdee() {
    const t = window.FiddyStore.resetTargetsToTdee();
    closeTargetModal();
    haptic('confirm');
    toast(`Targets reset to TDEE formula (${t.calories} kcal)`, { undoable: true });
  }

  // ==================== QUICK HELPERS ====================
  function selectDate(dStr) {
    haptic('tick');
    window.FiddyStore.setSelectedDate(dStr);
  }

  function addHydration(ml) {
    window.FiddyStore.addWater(ml);
    haptic('tap');
    toast(`+${ml}ml water logged`, { undoable: true });
  }

  function toggleTodayRestDay() {
    const active = window.FiddyStore.toggleRestDay();
    haptic('confirm');
    toast(active ? 'Marked as Planned Rest / Recovery Day' : 'Rest Day removed', { undoable: true });
  }

  function quickLogWeight() {
    const st = window.FiddyStore.getState();
    const log = window.FiddyStore.ensureDayLog(st.selectedDate);
    const current = log.bodyweightKg || st.profile.weightKg || 70;
    const raw = prompt(`Log bodyweight (kg) for ${st.selectedDate}:`, String(current));
    if (raw === null) return;
    const val = parseFloat(raw);
    if (!val || val < 25 || val > 250) {
      toast('Enter a valid bodyweight between 25 and 250 kg');
      return;
    }
    window.FiddyStore.setBodyweight(val);
    haptic('confirm');
    toast(`Bodyweight saved: ${val} kg`, { undoable: true });
  }

  // ==================== DUAL THEME ENGINE ====================
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#000000' : '#FFFFFF');

    const toggleEl = document.getElementById('settings-dark-mode-toggle');
    if (toggleEl) toggleEl.checked = isDark;

    const statusEl = document.getElementById('settings-theme-status');
    if (statusEl) statusEl.textContent = isDark ? 'OLED Dark (#000000)' : 'Light (#FFFFFF)';

    const sideBadge = document.getElementById('sidebar-theme-badge');
    if (sideBadge) sideBadge.textContent = isDark ? 'ON' : 'OFF';

    const sideIcon = document.getElementById('sidebar-theme-icon');
    if (sideIcon) sideIcon.setAttribute('data-lucide', isDark ? 'sun' : 'moon');

    const mobIcon = document.getElementById('mobile-theme-icon');
    if (mobIcon) mobIcon.setAttribute('data-lucide', isDark ? 'sun' : 'moon');

    if (window.lucide) window.lucide.createIcons();

    try {
      if (window.Android && typeof window.Android.setDarkTheme === 'function') {
        window.Android.setDarkTheme(isDark);
      }
    } catch (_) {}
  }

  function toggleDarkMode(isDark) {
    const next = isDark ? 'dark' : 'light';
    applyTheme(next);
    window.FiddyStore.setTheme(next);
    haptic('tap');
    toast(isDark ? 'OLED Dark Mode enabled' : 'Light Mode enabled');
  }

  function toggleTheme() {
    const isCurrentlyDark = document.documentElement.classList.contains('dark');
    toggleDarkMode(!isCurrentlyDark);
  }

  // ==================== SETTINGS & BACKUP ====================
  function openSettings() {
    haptic('tap');
    const modal = document.getElementById('settings-modal');
    applyTheme(window.FiddyStore.getTheme());
    if (window.ReminderEngine) window.ReminderEngine.renderSettingsSection();
    if (modal) modal.classList.add('open');
  }

  function closeSettings() {
    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.remove('open');
  }

  function exportJson() {
    haptic('confirm');
    const data = window.FiddyStore.exportBackup();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fiddy-backup-${window.FiddyStore.todayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('JSON backup exported');
  }

  function importJson(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        window.FiddyStore.importBackup(e.target.result);
        closeSettings();
        haptic('confirm');
        toast('Backup restored successfully');
      } catch (err) {
        toast('Invalid JSON backup file');
      }
    };
    reader.readAsText(file);
  }

  function resetAllData() {
    if (!confirm('Reset all local FIDDY logs, subjects, syllabus, biometrics, and favorites? This cannot be undone.')) return;
    window.FiddyStore.resetAll();
    closeSettings();
    haptic('heavy');
    toast('All local data cleared');
    window.OnboardingWizard.open(true);
  }

  function closeAllModals() {
    if (window.StudyHub && window.StudyHub.isFocusModeOpen()) window.StudyHub.closeFocusMode();
    if (window.CommandPalette && window.CommandPalette.isOpen()) window.CommandPalette.close();
    if (window.ShareCardModal) window.ShareCardModal.close();
    if (window.AnalyticsDashboard) window.AnalyticsDashboard.closeReport();
    closeTargetModal();
    closeExamModal();
    closeSettings();
    if (window.OnboardingWizard) window.OnboardingWizard.close();
  }

  function handleHardwareBack() {
    if (window.StudyHub && window.StudyHub.isFocusModeOpen()) {
      window.StudyHub.closeFocusMode();
      return;
    }
    const openModals = document.querySelectorAll('.modal-backdrop.open');
    if (openModals.length > 0) {
      closeAllModals();
      return;
    }
    if (currentView !== 'today') {
      navigate('today');
    }
  }

  function bindGlobalShortcutsAndHaptics() {
    // Tactile feedback delegate on primary CTA buttons (bubble phase so explicit meal/confirm haptics fire first)
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn || btn.disabled) return;
      const cls = btn.className || '';
      if (btn.type === 'submit' || cls.includes('bg-[#111111]')) {
        haptic('primary');
      }
    }, false);

    // Desktop keyboard shortcuts: Ctrl/Cmd+K, 1-5 nav, Esc
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (window.CommandPalette.isOpen()) window.CommandPalette.close();
        else window.CommandPalette.open();
        return;
      }

      if (e.key === 'Escape') {
        if (window.StudyHub && window.StudyHub.isFocusModeOpen()) {
          e.preventDefault();
          window.StudyHub.closeFocusMode();
          return;
        }
        const openModals = document.querySelectorAll('.modal-backdrop.open');
        if (openModals.length > 0) {
          e.preventDefault();
          closeAllModals();
        }
        return;
      }

      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;
      if (document.querySelectorAll('.modal-backdrop.open').length > 0) return;
      if (window.StudyHub && window.StudyHub.isFocusModeOpen()) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '1') navigate('today');
      else if (e.key === '2') navigate('study');
      else if (e.key === '3') navigate('nutrition');
      else if (e.key === '4') navigate('activity');
      else if (e.key === '5') navigate('analytics');
    });
  }

  function init() {
    applyTheme(window.FiddyStore.getTheme());
    window.FiddyStore.subscribe(() => renderCurrentView());
    bindGlobalShortcutsAndHaptics();
    navigate('today');
    if (window.ReminderEngine) window.ReminderEngine.start();
    const st = window.FiddyStore.getState();
    if (!st.profile.calibrated) {
      setTimeout(() => window.OnboardingWizard.open(true), 250);
    }
  }

  return {
    init,
    navigate,
    haptic,
    toast,
    selectDate,
    addHydration,
    toggleTodayRestDay,
    quickLogWeight,
    openExamModal,
    closeExamModal,
    submitExam,
    pinExam,
    deleteExam,
    openTargetModal,
    closeTargetModal,
    updateTargetMacroSanity,
    autoSplitTargetMacros,
    submitManualTargets,
    resetTargetsToTdee,
    applyTheme,
    toggleDarkMode,
    toggleTheme,
    openSettings,
    closeSettings,
    exportJson,
    importJson,
    resetAllData,
    handleHardwareBack
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  window.FiddyApp.init();
});
