/**
 * StreakWidget Component (Duolingo-Style Dynamic Streak Widget — In-App + Desktop)
 * - Expressive animated flame states: Ignited (Today Secured), At Risk (Live Midnight Countdown),
 *   Frozen/Shielded (Freeze Tokens), and Milestone badges.
 * - 7-Day Mon–Sun visual flame strip.
 * - Compact Desktop Sidebar Widget + 1-Tap Detachable Desktop Mini-Widget
 *   (Document Picture-in-Picture API on supported browsers, with floating corner HUD fallback).
 */
window.StreakWidget = (function () {
  let countdownInterval = null;
  let hudVisible = false;
  let pipWindowRef = null;

  function getTimeUntilMidnight() {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const diffSec = Math.max(0, Math.floor((midnight - now) / 1000));
    const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
    const s = String(diffSec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  function flameSvg(state, size) {
    const px = size || 30;
    if (state === 'frozen') {
      return `
        <svg width="${px}" height="${px}" viewBox="0 0 32 32" fill="none" aria-label="Frozen streak shield">
          <circle cx="16" cy="16" r="14" fill="rgba(56, 189, 248, 0.14)" stroke="#38BDF8" stroke-width="1.5"/>
          <path d="M16 7V25M7 16H25M10 10L22 22M22 10L10 22" stroke="#38BDF8" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;
    }
    const outerColor = state === 'ignited' ? '#10B981' : state === 'at_risk' ? '#F59E0B' : '#999999';
    const innerColor = state === 'ignited' ? '#6EE7B7' : state === 'at_risk' ? '#FDE68A' : '#D4D4D4';
    const pulseClass = state === 'at_risk' ? 'animate-pulse' : '';
    return `
      <svg width="${px}" height="${px}" viewBox="0 0 32 32" fill="none" class="${pulseClass}" aria-label="Streak flame">
        <path d="M16.4 3.5C16.4 3.5 24 9.5 24 17.2C24 22.4 20.5 26.5 16 26.5C11.5 26.5 8 22.4 8 17.2C8 13.7 9.9 10.6 11.7 8.8C11.5 11.4 13.1 12.8 13.1 12.8C12.7 9.3 14.7 5.7 16.4 3.5Z" fill="${outerColor}"/>
        <path d="M16 14.2C16 14.2 19.6 17.1 19.6 20.3C19.6 22.6 18 24.3 16 24.3C14 24.3 12.4 22.6 12.4 20.3C12.4 18.2 14.3 15.8 16 14.2Z" fill="${innerColor}"/>
      </svg>
    `;
  }

  function getMilestoneBadge(days) {
    if (days >= 100) return '100D LEGEND';
    if (days >= 50) return '50D ELITE';
    if (days >= 30) return '30D LOCKED';
    if (days >= 14) return '14D SHIELD';
    if (days >= 7) return '7D STREAK';
    if (days >= 3) return '3D SPARK';
    return null;
  }

  function renderMainCardHtml() {
    const meta = window.FiddyStore.getStreakMeta();
    const strip = window.FiddyStore.getWeeklyStreakStrip();
    const visualState = meta.todayFrozen ? 'frozen' : meta.todaySecured ? 'ignited' : 'at_risk';
    const milestone = getMilestoneBadge(meta.currentStreak);
    const countdown = getTimeUntilMidnight();

    const statusLine = visualState === 'frozen'
      ? 'Today protected with a Streak Freeze Token'
      : visualState === 'ignited'
        ? 'Today secured ✓ — flame stays alive'
        : `At risk · <span class="streak-midnight-cd font-mono tabular-nums font-semibold text-[#F59E0B]">${countdown}</span> left today`;

    const stripHtml = strip.map((d) => {
      let circleCls = 'bg-[#ECECEB] text-[#666666] border-transparent';
      let symbol = '';
      if (d.status === 'secured') {
        circleCls = 'bg-[#10B981] text-white border-[#10B981]';
        symbol = '✓';
      } else if (d.status === 'frozen') {
        circleCls = 'bg-[#38BDF8]/20 text-[#38BDF8] border-[#38BDF8]';
        symbol = '❄';
      } else if (d.status === 'at_risk') {
        circleCls = 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B] border-dashed';
        symbol = '!';
      } else if (d.status === 'missed') {
        circleCls = 'bg-white text-[#666666] border-[#E5E5E5]';
        symbol = '·';
      }

      return `
        <div class="flex flex-col items-center gap-1">
          <span class="text-[9px] font-mono ${d.isToday ? 'font-bold text-[#111111]' : 'text-[#666666]'}">${d.letter}</span>
          <span class="w-6 h-6 rounded-full border text-[10px] font-mono font-bold flex items-center justify-center ${circleCls}">
            ${symbol}
          </span>
        </div>
      `;
    }).join('');

    return `
      <div class="editorial-card p-4 space-y-3 h-full flex flex-col justify-between">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-xl bg-white border border-[#E5E5E5] flex items-center justify-center shrink-0">
              ${flameSvg(visualState, 28)}
            </div>
            <div>
              <div class="flex items-center gap-2">
                <span class="font-mono tabular-nums text-xl font-bold text-[#111111]">${meta.currentStreak} Day Streak</span>
                ${milestone ? `<span class="text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#10B981]/15 text-[#10B981]">${milestone}</span>` : ''}
              </div>
              <div class="text-[11px] text-[#666666] mt-0.5">${statusLine}</div>
            </div>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <button type="button" onclick="StreakWidget.togglePopout()" title="Detach Mini Streak Widget"
              class="p-1.5 rounded-lg bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#666666] hover:text-[#111111] transition">
              <i data-lucide="picture-in-picture-2" class="w-3.5 h-3.5"></i>
            </button>
            <button type="button" onclick="FiddyApp.openSettings()" title="Smart Streak Reminders"
              class="p-1.5 rounded-lg bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#666666] hover:text-[#111111] transition">
              <i data-lucide="bell" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>

        <!-- 7-Day Duolingo-Style Flame Strip -->
        <div class="flex items-center justify-between gap-1 pt-1">
          ${stripHtml}
        </div>

        <!-- Footer: Freeze Tokens + Quick Rescue CTA when At Risk -->
        <div class="flex items-center justify-between gap-2 pt-2 border-t border-[#E5E5E5] text-[11px]">
          <div class="flex items-center gap-2 font-mono tabular-nums text-[#666666]">
            <span class="text-[#111111] font-medium">❄ ${meta.availableTokens} Freeze${meta.availableTokens === 1 ? '' : 's'}</span>
            <span>·</span>
            <span>Best ${meta.bestStreak}d</span>
          </div>
          ${visualState === 'at_risk'
            ? `<button type="button" onclick="CommandPalette.open()"
                class="px-2.5 py-1 bg-[#111111] hover:bg-[#333333] text-white text-[11px] font-medium rounded-md transition">
                Extend Now →
              </button>`
            : `<span class="text-[10px] font-mono text-[#666666]">+${meta.daysToNextFreeze}d to next ❄</span>`
          }
        </div>
      </div>
    `;
  }

  function renderSidebarMiniWidget() {
    const host = document.getElementById('sidebar-streak-widget');
    if (!host) return;
    const meta = window.FiddyStore.getStreakMeta();
    const visualState = meta.todayFrozen ? 'frozen' : meta.todaySecured ? 'ignited' : 'at_risk';
    const countdown = getTimeUntilMidnight();

    host.innerHTML = `
      <div class="hidden lg:block p-2.5 rounded-xl bg-[#F9F9F8] border border-[#E5E5E5] space-y-2">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            ${flameSvg(visualState, 20)}
            <div>
              <div class="font-mono tabular-nums text-xs font-bold text-[#111111] leading-tight">${meta.currentStreak}d Streak</div>
              <div class="text-[10px] ${visualState === 'at_risk' ? 'text-[#F59E0B] font-mono' : 'text-[#10B981]'} leading-tight">
                ${visualState === 'at_risk' ? `<span class="streak-midnight-cd">${countdown}</span> left` : (visualState === 'frozen' ? 'Frozen ❄' : 'Secured ✓')}
              </div>
            </div>
          </div>
          <button type="button" onclick="StreakWidget.togglePopout()" title="Pop-out Desktop Mini-Widget"
            class="p-1 rounded-md bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#666666] hover:text-[#111111] transition">
            <i data-lucide="picture-in-picture-2" class="w-3 h-3"></i>
          </button>
        </div>
      </div>
    `;
  }

  function renderFloatingHud() {
    const hud = document.getElementById('floating-streak-hud');
    if (!hud) return;
    if (!hudVisible) {
      hud.classList.add('hidden');
      return;
    }
    const meta = window.FiddyStore.getStreakMeta();
    const visualState = meta.todayFrozen ? 'frozen' : meta.todaySecured ? 'ignited' : 'at_risk';
    const countdown = getTimeUntilMidnight();

    hud.classList.remove('hidden');
    hud.innerHTML = `
      <div class="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#FFFFFF] border border-[#111111] shadow-sm">
        ${flameSvg(visualState, 22)}
        <div class="leading-tight">
          <div class="font-mono tabular-nums text-xs font-bold text-[#111111]">${meta.currentStreak}d Streak</div>
          <div class="text-[10px] font-mono ${visualState === 'at_risk' ? 'text-[#F59E0B]' : 'text-[#10B981]'}">
            ${visualState === 'at_risk' ? `<span class="streak-midnight-cd">${countdown}</span> left` : 'Secured ✓'}
          </div>
        </div>
        ${visualState === 'at_risk' ? `
          <button type="button" onclick="CommandPalette.open()" class="px-2 py-1 rounded bg-[#111111] text-white text-[10px] font-medium">Log</button>
        ` : ''}
        <button type="button" onclick="StreakWidget.closeHud()" class="p-0.5 text-[#666666] hover:text-[#111111]" title="Close Mini-Widget">
          <i data-lucide="x" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
  }

  async function togglePopout() {
    window.FiddyApp.haptic('tap');

    // 1. Desktop Document Picture-in-Picture API (true always-on-top mini-window!)
    if ('documentPictureInPicture' in window) {
      try {
        if (pipWindowRef && !pipWindowRef.closed) {
          pipWindowRef.close();
          pipWindowRef = null;
          return;
        }
        const pipWin = await window.documentPictureInPicture.requestWindow({ width: 280, height: 150 });
        pipWindowRef = pipWin;
        const isDark = document.documentElement.classList.contains('dark');
        const meta = window.FiddyStore.getStreakMeta();
        const visualState = meta.todayFrozen ? 'frozen' : meta.todaySecured ? 'ignited' : 'at_risk';

        pipWin.document.body.style.margin = '0';
        pipWin.document.body.style.padding = '14px';
        pipWin.document.body.style.fontFamily = 'Inter, system-ui, sans-serif';
        pipWin.document.body.style.background = isDark ? '#000000' : '#FFFFFF';
        pipWin.document.body.style.color = isDark ? '#F5F5F5' : '#111111';
        pipWin.document.body.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;border:1px solid ${isDark ? '#222' : '#E5E5E5'};border-radius:12px;padding:12px;background:${isDark ? '#0A0A0A' : '#F9F9F8'};">
            <div style="display:flex;align-items:center;gap:10px;">
              ${flameSvg(visualState, 30)}
              <div>
                <div style="font-size:18px;font-weight:700;font-family:monospace;">${meta.currentStreak}d Streak</div>
                <div id="pip-cd" style="font-size:11px;color:${visualState === 'at_risk' ? '#F59E0B' : '#10B981'};font-family:monospace;">
                  ${visualState === 'at_risk' ? getTimeUntilMidnight() + ' left today' : 'Today secured ✓'}
                </div>
              </div>
            </div>
            <div style="font-size:11px;font-family:monospace;color:#888;">❄ ${meta.availableTokens}</div>
          </div>
        `;
        const pipTick = pipWin.setInterval(() => {
          const cdEl = pipWin.document.getElementById('pip-cd');
          if (cdEl && visualState === 'at_risk') {
            cdEl.textContent = getTimeUntilMidnight() + ' left today';
          }
        }, 1000);
        pipWin.addEventListener('pagehide', () => {
          clearInterval(pipTick);
          pipWindowRef = null;
        });
        window.FiddyApp.toast('Desktop Streak Widget popped out');
        return;
      } catch (_) {
        // Fall through to in-app pinned mini HUD
      }
    }

    // 2. Universal fallback: Pinned Floating Corner Mini-Widget HUD
    hudVisible = !hudVisible;
    renderFloatingHud();
    window.FiddyApp.toast(hudVisible ? 'Pinned Floating Streak Mini-Widget' : 'Streak Mini-Widget hidden');
  }

  function closeHud() {
    hudVisible = false;
    renderFloatingHud();
  }

  function startCountdownClock() {
    if (countdownInterval) return;
    countdownInterval = setInterval(() => {
      const cd = getTimeUntilMidnight();
      document.querySelectorAll('.streak-midnight-cd').forEach((el) => {
        el.textContent = cd;
      });
    }, 1000);
  }

  function refresh() {
    renderSidebarMiniWidget();
    if (hudVisible) renderFloatingHud();
    startCountdownClock();
  }

  return {
    renderMainCardHtml,
    refresh,
    togglePopout,
    closeHud
  };
})();
