/**
 * MacroRing Component
 * High-contrast editorial SVG Calorie Ring + Macro Target Breakdown.
 * Uses generous SVG viewBox & top padding so the top arc is never clipped,
 * and CSS variables for crisp Light & Dark Mode rendering.
 */
window.MacroRingComponent = (function () {
  function getSemanticColor(ratio, isCalorie) {
    if (isCalorie) {
      if (ratio > 1.08) return '#EF4444'; // Over limit
      if (ratio >= 0.88) return '#10B981'; // Optimal hit zone
      if (ratio >= 0.7) return '#F59E0B'; // Approaching target
      return 'var(--ink-primary)'; // In progress
    }
    if (ratio >= 0.95) return '#10B981';
    if (ratio >= 0.65) return '#F59E0B';
    return 'var(--ink-primary)';
  }

  function render(containerId, summary, targets) {
    const el = document.getElementById(containerId);
    if (!el) return;

    const effectiveGoal = Math.max(1000, (targets.calories || 2000));
    const netAdjustedBudget = effectiveGoal + (summary.activeBurn || 0);
    const calRatio = summary.caloriesIn / effectiveGoal;
    const clampedPct = Math.min(1, calRatio);
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - clampedPct);
    const ringColor = getSemanticColor(calRatio, true);

    const remaining = effectiveGoal - summary.caloriesIn;
    const remLabel = remaining >= 0 ? `${remaining} left` : `${Math.abs(remaining)} over`;
    const remColorClass = remaining < -150 ? 'text-[#EF4444]' : remaining <= 180 ? 'text-[#10B981]' : 'text-[#666666]';

    const macros = [
      { label: 'Protein', val: summary.proteinIn, target: targets.protein_g || 130, unit: 'g' },
      { label: 'Carbs', val: summary.carbsIn, target: targets.carbs_g || 220, unit: 'g' },
      { label: 'Fats', val: summary.fatIn, target: targets.fat_g || 60, unit: 'g' },
      { label: 'Fiber', val: summary.fiberIn, target: targets.fiber_g || 30, unit: 'g' }
    ];

    const macroRowsHtml = macros.map((m) => {
      const ratio = m.target > 0 ? m.val / m.target : 0;
      const pct = Math.min(100, Math.round(ratio * 100));
      const barColor = getSemanticColor(ratio, false);
      return `
        <div class="space-y-1.5">
          <div class="flex items-baseline justify-between text-xs">
            <span class="font-medium text-[#111111]">${m.label}</span>
            <span class="font-mono tabular-nums text-[12px]">
              <span class="font-semibold text-[#111111]">${m.val}</span>
              <span class="text-[#666666]">/ ${m.target}${m.unit}</span>
            </span>
          </div>
          <div class="h-1.5 w-full bg-[#ECECEB] rounded-full overflow-hidden">
            <div class="h-full rounded-full transition-all duration-300" style="width:${pct}%; background-color:${barColor};"></div>
          </div>
        </div>
      `;
    }).join('');

    el.innerHTML = `
      <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-1">
          <div class="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#666666]">
            <span>TDEE <strong class="text-[#111111]">${targets.tdee}</strong></span>
            ${targets.manualOverride ? `<span class="px-1.5 py-0.5 text-[9px] uppercase tracking-wider rounded bg-white border border-[#10B981]/50 text-[#10B981]">Manual</span>` : ''}
          </div>
          <button type="button" onclick="FiddyApp.openTargetModal()"
            class="px-2.5 py-1 text-[11px] font-medium bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#111111] rounded-md inline-flex items-center gap-1 transition">
            <i data-lucide="sliders-horizontal" class="w-3 h-3"></i>
            <span>Edit Targets</span>
          </button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
          <div class="sm:col-span-5 flex flex-col items-center justify-center pt-2 pb-1 px-2">
            <div class="relative w-40 h-40 flex items-center justify-center overflow-visible">
              <svg class="w-40 h-40 -rotate-90 overflow-visible" viewBox="0 0 156 156" style="overflow: visible;">
                <circle cx="78" cy="78" r="${radius}" style="stroke: var(--ring-track);" stroke-width="7.5" fill="none" />
                <circle cx="78" cy="78" r="${radius}" style="stroke: ${ringColor}; transition: stroke-dashoffset 320ms cubic-bezier(0.22, 1, 0.36, 1), stroke 200ms ease;"
                  stroke-width="7.5" fill="none"
                  stroke-linecap="round" stroke-dasharray="${circumference.toFixed(2)}"
                  stroke-dashoffset="${dashOffset.toFixed(2)}" />
              </svg>
              <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span class="font-mono tabular-nums text-2xl font-semibold tracking-tight text-[#111111]">${summary.caloriesIn}</span>
                <span class="text-[11px] text-[#666666] font-mono tabular-nums">/ ${effectiveGoal} kcal</span>
                <span class="text-[10px] font-medium mt-0.5 ${remColorClass} font-mono tabular-nums">${remLabel}</span>
              </div>
            </div>
            <div class="mt-2.5 flex items-center gap-3 text-[11px] text-[#666666] font-mono tabular-nums">
              <span>Burn +${summary.activeBurn}</span>
              <span class="opacity-40">·</span>
              <span>Cap ${netAdjustedBudget}</span>
            </div>
          </div>
          <div class="sm:col-span-7 space-y-3">
            ${macroRowsHtml}
          </div>
        </div>
      </div>
    `;
  }

  return { render };
})();
