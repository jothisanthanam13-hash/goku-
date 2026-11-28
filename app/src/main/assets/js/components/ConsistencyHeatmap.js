/**
 * ConsistencyHeatmap Component
 * GitHub / Strava-style interactive Monthly & Yearly Consistency Heatmap:
 * - Keyboard arrow-key navigation (Left/Right/Up/Down + Enter to open day)
 * - Planned Rest Day / Active Recovery toggle (nutrition + hydration keep cell Emerald)
 * - Streak Freeze Tokens (1 earned per 14 consecutive days logged)
 */
window.ConsistencyHeatmap = (function () {
  let mode = 'year'; // 'month' | 'year' (defaults to full-width yearly grid on Analytics)
  let cursorDate = new Date();
  let inspectedDate = window.FiddyStore.todayStr();

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function scoreColor(summary) {
    if (summary.isFrozen) return '#10B981';
    if (!summary.hasAnyLog) return 'var(--heatmap-empty)';
    if (summary.adherenceScore >= 80) return '#10B981';
    if (summary.adherenceScore >= 55) return '#6EE7B7';
    if (summary.adherenceScore >= 30) return '#F59E0B';
    return '#EF4444';
  }

  function shiftMonth(delta) {
    cursorDate = new Date(cursorDate.getFullYear(), cursorDate.getMonth() + delta, 1);
    window.FiddyApp.haptic('tick');
    render();
  }

  function shiftYear(delta) {
    cursorDate = new Date(cursorDate.getFullYear() + delta, cursorDate.getMonth(), 1);
    window.FiddyApp.haptic('tick');
    render();
  }

  function inspectDate(dateStr) {
    inspectedDate = dateStr;
    const d = window.FiddyStore.parseDate(dateStr);
    cursorDate = new Date(d.getFullYear(), d.getMonth(), 1);
    window.FiddyApp.haptic('tick');
    render();
  }

  function openDayInApp(dateStr) {
    window.FiddyStore.setSelectedDate(dateStr);
    window.FiddyApp.haptic('tap');
    window.FiddyApp.navigate('today');
    window.FiddyApp.toast(`Viewing ${dateStr}`);
  }

  function toggleInspectedRestDay() {
    const next = window.FiddyStore.toggleRestDay(inspectedDate);
    window.FiddyApp.haptic('tap');
    window.FiddyApp.toast(next ? `${inspectedDate}: Active Recovery Day enabled` : `${inspectedDate}: Rest Day cleared`);
  }

  function freezeInspectedDay() {
    const ok = window.FiddyStore.applyStreakFreeze(inspectedDate);
    if (ok) {
      window.FiddyApp.haptic('confirm');
      window.FiddyApp.toast(`Applied Streak Freeze Token to ${inspectedDate}`);
    } else {
      window.FiddyApp.toast('No Freeze Tokens available (earn 1 per 14 consecutive days)');
    }
  }

  function handleKeyDown(e) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Enter') {
      openDayInApp(inspectedDate);
      return;
    }
    const d = window.FiddyStore.parseDate(inspectedDate);
    if (mode === 'month') {
      if (e.key === 'ArrowLeft') d.setDate(d.getDate() - 1);
      if (e.key === 'ArrowRight') d.setDate(d.getDate() + 1);
      if (e.key === 'ArrowUp') d.setDate(d.getDate() - 7);
      if (e.key === 'ArrowDown') d.setDate(d.getDate() + 7);
    } else {
      // Yearly grid flows vertically by weekday (7 rows per column)
      if (e.key === 'ArrowUp') d.setDate(d.getDate() - 1);
      if (e.key === 'ArrowDown') d.setDate(d.getDate() + 1);
      if (e.key === 'ArrowLeft') d.setDate(d.getDate() - 7);
      if (e.key === 'ArrowRight') d.setDate(d.getDate() + 7);
    }
    inspectDate(window.FiddyStore.formatDate(d));
    const hostEl = document.getElementById('heatmap-keyboard-surface');
    if (hostEl) hostEl.focus({ preventScroll: true });
  }

  function render() {
    const host = document.getElementById('consistency-heatmap-host');
    if (!host) return;
    const st = window.FiddyStore.getState();
    const today = window.FiddyStore.todayStr();
    const streakMeta = window.FiddyStore.getStreakMeta();

    let gridHtml = '';
    let navLabel = '';

    if (mode === 'month') {
      const year = cursorDate.getFullYear();
      const month = cursorDate.getMonth();
      navLabel = cursorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const blanks = Array.from({ length: firstDay }, () => `<div class="h-10"></div>`).join('');

      const cells = Array.from({ length: daysInMonth }, (_, idx) => {
        const d = idx + 1;
        const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const sum = window.FiddyMath.computeDaySummary(st.dailyLogs[dStr], st.targets, st.profile);
        const bg = scoreColor(sum);
        const isSelected = dStr === inspectedDate;
        const isToday = dStr === today;
        const textColor = sum.hasAnyLog
          ? (sum.adherenceScore >= 80 || sum.adherenceScore < 30 ? 'text-white' : 'text-[#000000]')
          : 'text-[#111111]';

        return `
          <button type="button" onclick="ConsistencyHeatmap.inspect('${dStr}')"
            class="h-10 rounded-lg flex flex-col items-center justify-center transition border relative ${isSelected ? 'border-[#111111] ring-1 ring-[#111111]' : isToday ? 'border-[#111111]/40' : 'border-transparent'}"
            style="background-color:${bg};" title="${dStr}: ${sum.adherenceScore}% adherence${sum.isRestDay ? ' (Rest Day)' : ''}">
            <span class="font-mono tabular-nums text-[11px] font-semibold ${textColor}">${d}</span>
            ${sum.isFrozen ? `<span class="text-[8px] font-mono ${textColor}">FREEZE</span>` : (sum.isRestDay ? `<span class="text-[8px] font-mono ${textColor}">REST</span>` : (sum.hasAnyLog ? `<span class="font-mono tabular-nums text-[9px] ${textColor} opacity-90">${sum.adherenceScore}%</span>` : ''))}
          </button>
        `;
      }).join('');

      gridHtml = `
        <div class="grid grid-cols-7 gap-1.5 text-center text-[10px] font-mono text-[#666666] mb-1.5">
          <span>SUN</span><span>MON</span><span>TUE</span><span>WED</span><span>THU</span><span>FRI</span><span>SAT</span>
        </div>
        <div class="grid grid-cols-7 gap-1.5">${blanks}${cells}</div>
      `;
    } else {
      const year = cursorDate.getFullYear();
      navLabel = `${year} Yearly Grid`;
      const start = new Date(year, 0, 1);
      const end = new Date(year, 11, 31);
      const padStart = start.getDay();
      const cells = [];

      for (let p = 0; p < padStart; p++) {
        cells.push(`<div class="w-3.5 h-3.5"></div>`);
      }

      const cur = new Date(start);
      while (cur <= end) {
        const dStr = window.FiddyStore.formatDate(cur);
        const sum = window.FiddyMath.computeDaySummary(st.dailyLogs[dStr], st.targets, st.profile);
        const bg = scoreColor(sum);
        const isSel = dStr === inspectedDate;
        cells.push(`
          <button type="button" onclick="ConsistencyHeatmap.inspect('${dStr}')"
            class="w-3.5 h-3.5 rounded-[3px] transition ${isSel ? 'ring-2 ring-[#111111] scale-110' : ''}"
            style="background-color:${bg};"
            title="${dStr} · ${sum.adherenceScore}%${sum.isRestDay ? ' (Rest Day)' : ''}${sum.isFrozen ? ' (Frozen)' : ''} · ${sum.caloriesIn} kcal"></button>
        `);
        cur.setDate(cur.getDate() + 1);
      }

      gridHtml = `
        <div class="overflow-x-auto pb-2">
          <div class="grid grid-rows-7 grid-flow-col gap-1 w-max">${cells.join('')}</div>
        </div>
      `;
    }

    const log = st.dailyLogs[inspectedDate] || { meals: [], workouts: [], studyBlocks: [], waterMl: 0, isRestDay: false, isFrozen: false, bodyweightKg: null };
    const sum = window.FiddyMath.computeDaySummary(log, st.targets, st.profile);

    host.innerHTML = `
      <div id="heatmap-keyboard-surface" tabindex="0" onkeydown="ConsistencyHeatmap.onKey(event)"
        class="editorial-card p-5 space-y-4 outline-none focus:border-[#111111]">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] pb-3">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-xs font-semibold text-[#111111]">Consistency Heatmap</h3>
              <span class="text-[10px] font-mono tabular-nums px-2 py-0.5 rounded bg-white border border-[#E5E5E5] text-[#111111]">
                Freeze Tokens: <strong class="${streakMeta.availableTokens > 0 ? 'text-[#10B981]' : ''}">${streakMeta.availableTokens}</strong>
                <span class="text-[#666666]">(${streakMeta.daysToNextFreeze}d to next)</span>
              </span>
            </div>
            <p class="text-[11px] text-[#666666] mt-0.5">Click any date or use arrow keys + Enter to inspect logs & toggle Rest Days.</p>
          </div>
          <div class="flex items-center gap-2">
            <div class="flex bg-white border border-[#E5E5E5] rounded-lg p-0.5 text-[11px]">
              <button type="button" onclick="ConsistencyHeatmap.setMode('month')"
                class="px-2.5 py-1 rounded font-medium ${mode === 'month' ? 'bg-[#111111] text-white' : 'text-[#666666]'}">Month</button>
              <button type="button" onclick="ConsistencyHeatmap.setMode('year')"
                class="px-2.5 py-1 rounded font-medium ${mode === 'year' ? 'bg-[#111111] text-white' : 'text-[#666666]'}">Year</button>
            </div>
            <div class="flex items-center gap-1 bg-white border border-[#E5E5E5] rounded-lg px-1.5 py-0.5">
              <button type="button" onclick="ConsistencyHeatmap.shift(-1)" class="p-1 text-[#666666] hover:text-[#111111]">
                <i data-lucide="chevron-left" class="w-3.5 h-3.5"></i>
              </button>
              <span class="text-[11px] font-medium text-[#111111] px-1 min-w-[105px] text-center">${navLabel}</span>
              <button type="button" onclick="ConsistencyHeatmap.shift(1)" class="p-1 text-[#666666] hover:text-[#111111]">
                <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          </div>
        </div>

        ${gridHtml}

        <!-- Legend -->
        <div class="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#666666] pt-1">
          <div class="flex flex-wrap items-center gap-2">
            <span>Adherence:</span>
            <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm border border-[#E5E5E5]" style="background:var(--heatmap-empty);"></span>No log</span>
            <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm bg-[#EF4444]"></span>&lt;30%</span>
            <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]"></span>30–54%</span>
            <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm bg-[#6EE7B7]"></span>55–79%</span>
            <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm bg-[#10B981]"></span>80%+ / Rest Hit</span>
          </div>
          <span class="font-mono hidden sm:inline">← ↑ ↓ → navigate · Enter open</span>
        </div>

        <!-- Inspected Historical Day Card -->
        <div class="p-3.5 bg-white border border-[#E5E5E5] rounded-xl space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold text-[#111111] font-mono tabular-nums">${inspectedDate}</span>
              <span class="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded bg-[#F9F9F8] border border-[#E5E5E5] ${sum.adherenceScore >= 80 ? 'text-[#10B981]' : sum.adherenceScore >= 40 ? 'text-[#F59E0B]' : 'text-[#666666]'}">
                ${sum.isFrozen ? 'Protected (Freeze Token)' : (sum.hasAnyLog ? `${sum.adherenceScore}% adherence${sum.isRestDay ? ' · Rest Day' : ''}` : 'No logs recorded')}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" onclick="ConsistencyHeatmap.toggleRest()"
                class="px-2 py-1 text-[10px] font-medium rounded-md border transition ${sum.isRestDay ? 'bg-[#10B981] text-white border-[#10B981]' : 'bg-[#F9F9F8] text-[#111111] border-[#E5E5E5] hover:border-[#111111]'}">
                ${sum.isRestDay ? 'Rest Day ✓' : 'Mark Rest Day'}
              </button>
              ${!sum.hasAnyLog && !sum.isFrozen && streakMeta.availableTokens > 0 ? `
                <button type="button" onclick="ConsistencyHeatmap.freezeDay()"
                  class="px-2 py-1 text-[10px] font-medium rounded-md bg-[#111111] text-white transition">
                  Use Freeze Token
                </button>
              ` : ''}
              <button type="button" onclick="ConsistencyHeatmap.openDay('${inspectedDate}')"
                class="text-[11px] font-medium text-[#111111] underline underline-offset-2 hover:opacity-70">
                Open Day →
              </button>
            </div>
          </div>
          ${sum.hasAnyLog ? `
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
              <div class="p-2 bg-[#F9F9F8] rounded-lg border border-[#E5E5E5]">
                <span class="text-[#666666] block text-[10px]">Intake</span>
                <strong class="text-[#111111]">${sum.caloriesIn} kcal</strong>
              </div>
              <div class="p-2 bg-[#F9F9F8] rounded-lg border border-[#E5E5E5]">
                <span class="text-[#666666] block text-[10px]">Protein</span>
                <strong class="text-[#111111]">${sum.proteinIn}g</strong>
              </div>
              <div class="p-2 bg-[#F9F9F8] rounded-lg border border-[#E5E5E5]">
                <span class="text-[#666666] block text-[10px]">Activity / Water</span>
                <strong class="text-[#111111]">${sum.workoutMin}m · ${(sum.waterMl / 1000).toFixed(1)}L</strong>
              </div>
              <div class="p-2 bg-[#F9F9F8] rounded-lg border border-[#E5E5E5]">
                <span class="text-[#666666] block text-[10px]">Deep Work / Wt</span>
                <strong class="text-[#111111]">${sum.studyMin}m${sum.bodyweightKg ? ` · ${sum.bodyweightKg}kg` : ''}</strong>
              </div>
            </div>
            ${log.meals.length ? `<div class="text-[11px] text-[#666666] truncate">Meals: ${log.meals.map((m) => escapeHtml(m.name)).join(', ')}</div>` : ''}
          ` : `<p class="text-[11px] text-[#666666]">Nothing logged on ${inspectedDate}. Mark as a Planned Rest Day or click “Open Day” to backfill.</p>`}
        </div>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons();
  }

  return {
    render,
    setMode: (m) => { mode = m; window.FiddyApp.haptic('tick'); render(); },
    shift: (d) => { if (mode === 'month') shiftMonth(d); else shiftYear(d); },
    inspect: inspectDate,
    openDay: openDayInApp,
    toggleRest: toggleInspectedRestDay,
    freezeDay: freezeInspectedDay,
    onKey: handleKeyDown
  };
})();
