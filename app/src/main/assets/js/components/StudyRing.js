/**
 * StudyRing Component
 * Clipped-safe editorial SVG Daily Study Hours Ring designed as a first-class twin
 * next to MacroRing on the Dual-Priority Today Dashboard.
 */
window.StudyRingComponent = (function () {
  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function getRingColor(ratio) {
    if (ratio >= 0.95) return '#10B981';
    if (ratio >= 0.5) return '#F59E0B';
    return 'var(--ink-primary)';
  }

  function render(containerId, log, summary, targets, subjects) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const targetHours = Math.max(0.5, Number(targets.studyHours) || 3);
    const studiedHours = Math.round((summary.studyMin / 60) * 10) / 10;
    const ratio = summary.studyMin / (targetHours * 60);
    const clampedPct = Math.min(1, ratio);

    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - clampedPct);
    const ringColor = getRingColor(ratio);

    const remMin = Math.max(0, Math.round(targetHours * 60) - summary.studyMin);
    const remLabel = remMin === 0 ? 'Goal hit ✓' : `${(remMin / 60).toFixed(1)}h left`;
    const remColorClass = remMin === 0 ? 'text-[#10B981]' : 'text-[#666666]';

    // Aggregate today's study minutes per subject
    const bySubj = {};
    (subjects || []).forEach((s) => {
      bySubj[s.name] = { name: s.name, color: s.color || '#10B981', min: 0, targetMin: Math.round((s.dailyTargetHours || 1) * 60) };
    });
    ((log && log.studyBlocks) || []).forEach((b) => {
      const name = b.subject || 'Deep Work';
      if (!bySubj[name]) {
        bySubj[name] = { name, color: b.color || '#10B981', min: 0, targetMin: 60 };
      }
      bySubj[name].min += Number(b.durationMin) || 0;
    });

    const subjRows = Object.values(bySubj)
      .sort((a, b) => b.min - a.min)
      .slice(0, 4);

    const subjBarsHtml = subjRows.map((s) => {
      const pct = Math.min(100, Math.round((s.min / Math.max(15, s.targetMin)) * 100));
      const hStr = s.min >= 60 ? `${(s.min / 60).toFixed(1)}h` : `${s.min}m`;
      const tStr = `${(s.targetMin / 60).toFixed(1)}h`;
      return `
        <div class="space-y-1.5">
          <div class="flex items-baseline justify-between text-xs">
            <span class="font-medium text-[#111111] flex items-center gap-1.5 truncate">
              <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${s.color};"></span>
              <span class="truncate">${escapeHtml(s.name)}</span>
            </span>
            <span class="font-mono tabular-nums text-[12px] shrink-0">
              <span class="font-semibold text-[#111111]">${hStr}</span>
              <span class="text-[#666666]">/ ${tStr}</span>
            </span>
          </div>
          <div class="h-1.5 w-full bg-[#ECECEB] rounded-full overflow-hidden">
            <div class="h-full rounded-full transition-all duration-300" style="width:${pct}%; background-color:${s.color};"></div>
          </div>
        </div>
      `;
    }).join('');

    const blockCount = ((log && log.studyBlocks) || []).length;

    el.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center pt-2">
        <div class="sm:col-span-5 flex flex-col items-center justify-center pt-3 pb-1 px-2">
          <div class="relative w-40 h-40 flex items-center justify-center overflow-visible">
            <svg class="w-40 h-40 -rotate-90 overflow-visible" viewBox="0 0 156 156" style="overflow: visible;">
              <circle cx="78" cy="78" r="${radius}" style="stroke: var(--ring-track);" stroke-width="7.5" fill="none" />
              <circle cx="78" cy="78" r="${radius}" style="stroke: ${ringColor}; transition: stroke-dashoffset 320ms cubic-bezier(0.22, 1, 0.36, 1), stroke 200ms ease;"
                stroke-width="7.5" fill="none"
                stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}"
                stroke-dashoffset="${dashOffset.toFixed(2)}" />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span class="font-mono tabular-nums text-2xl font-semibold tracking-tight text-[#111111]">${studiedHours.toFixed(1)}h</span>
              <span class="text-[11px] text-[#666666] font-mono tabular-nums">/ ${targetHours}h goal</span>
              <span class="text-[10px] font-medium mt-0.5 ${remColorClass} font-mono tabular-nums">${remLabel}</span>
            </div>
          </div>
          <div class="mt-2.5 flex items-center gap-3 text-[11px] text-[#666666] font-mono tabular-nums">
            <span>${summary.studyMin} min</span>
            <span class="opacity-40">·</span>
            <span>${blockCount} block${blockCount === 1 ? '' : 's'}</span>
          </div>
        </div>
        <div class="sm:col-span-7 space-y-3">
          ${subjBarsHtml}
        </div>
      </div>
    `;
  }

  return { render };
})();
