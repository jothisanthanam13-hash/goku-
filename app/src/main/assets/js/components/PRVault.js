/**
 * PRVault Component
 * Minimalist Personal Records (PR) milestone timeline automatically computed from local logs:
 * Fastest 5K, Longest Run, Highest Single-Session Skipping Reps, Longest Study Block,
 * Longest Protein Streak, and Peak Active Burn.
 */
window.PRVault = (function () {
  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderHtml(state) {
    const prs = window.FiddyMath.computePersonalRecords(state);

    const milestones = [
      {
        icon: 'timer',
        title: 'Fastest 5K Time',
        value: prs.fastest5k ? prs.fastest5k.formatted : '—',
        meta: prs.fastest5k ? `${prs.fastest5k.pace} · ${prs.fastest5k.date}` : 'Log a >= 5km run to unlock',
        achieved: Boolean(prs.fastest5k)
      },
      {
        icon: 'zap',
        title: 'Peak Skipping Session',
        value: prs.bestSkipping ? `${prs.bestSkipping.reps} reps` : '—',
        meta: prs.bestSkipping ? `${prs.bestSkipping.durationMin}m · ${prs.bestSkipping.date}` : 'Log skipping reps to unlock',
        achieved: Boolean(prs.bestSkipping)
      },
      {
        icon: 'book-open',
        title: 'Longest Unbroken Study Block',
        value: prs.longestStudy ? `${prs.longestStudy.durationMin} min` : '—',
        meta: prs.longestStudy ? `${escapeHtml(prs.longestStudy.subject)} · ${prs.longestStudy.date}` : 'Log a deep-work session',
        achieved: Boolean(prs.longestStudy)
      },
      {
        icon: 'flame',
        title: 'Longest Protein Streak',
        value: prs.bestProStreak ? `${prs.bestProStreak.days}d` : '—',
        meta: prs.bestProStreak ? `>=90% protein target · ${prs.bestProStreak.endDate}` : 'Hit 90%+ protein target daily',
        achieved: Boolean(prs.bestProStreak)
      },
      {
        icon: 'route',
        title: 'Longest Run Distance',
        value: prs.longestRun ? `${prs.longestRun.distanceKm} km` : '—',
        meta: prs.longestRun ? `${prs.longestRun.pace} · ${prs.longestRun.date}` : 'Log a run with distance',
        achieved: Boolean(prs.longestRun)
      },
      {
        icon: 'award',
        title: 'Peak Daily Active Burn',
        value: prs.peakActiveBurn ? `+${prs.peakActiveBurn.value} kcal` : '—',
        meta: prs.peakActiveBurn ? `Recorded on ${prs.peakActiveBurn.date}` : 'Log any training session',
        achieved: Boolean(prs.peakActiveBurn)
      }
    ];

    const unlockedCount = milestones.filter((m) => m.achieved).length;

    return `
      <div class="editorial-card p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
          <div class="flex items-center gap-2">
            <i data-lucide="trophy" class="w-4 h-4 text-[#111111]"></i>
            <div>
              <h3 class="text-xs font-semibold text-[#111111]">Personal Records (PR) Vault</h3>
              <p class="text-[11px] text-[#666666]">Auto-detected all-time milestones across your local training & nutrition logs.</p>
            </div>
          </div>
          <span class="font-mono tabular-nums text-[11px] px-2 py-0.5 rounded bg-white border border-[#E5E5E5] text-[#111111]">
            ${unlockedCount}/${milestones.length}
          </span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          ${milestones.map((m) => `
            <div class="p-3 bg-white border border-[#E5E5E5] rounded-xl flex items-start gap-3">
              <div class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                m.achieved ? 'bg-[#10B981]/10 border-[#10B981]/40 text-[#10B981]' : 'bg-[#F9F9F8] border-[#E5E5E5] text-[#666666]'
              }">
                <i data-lucide="${m.icon}" class="w-3.5 h-3.5"></i>
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-[11px] text-[#666666]">${m.title}</div>
                <div class="font-mono tabular-nums text-base font-semibold text-[#111111] mt-0.5">${m.value}</div>
                <div class="text-[10px] font-mono text-[#666666] truncate mt-0.5">${m.meta}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  return { renderHtml };
})();
