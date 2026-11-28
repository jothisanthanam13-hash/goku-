/**
 * ReminderEngine Component
 * 100% Local & Offline Smart Reminder System:
 * - Periodic on-device scheduler checking Study, SRS Revision, Hydration, and Streak Rescue times
 * - Streak Rescue triggers ONLY if today's streak is still unsecured
 * - SRS Revision triggers ONLY when spaced repetition topics are due
 * - Delivers via Android native local NotificationManager, Web Notifications API, and In-App Smart Banner
 */
window.ReminderEngine = (function () {
  let checkTimer = null;
  let activeBanner = null;
  let snoozedUntil = {};

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function currentHHMM() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  function buildSmartMessage(item, st) {
    const today = window.FiddyStore.todayStr();
    const log = window.FiddyStore.ensureDayLog(today);
    const sum = window.FiddyMath.computeDaySummary(log, st.targets, st.profile);
    const meta = window.FiddyStore.getStreakMeta();
    const dueSrs = window.FiddyStore.getDueRevisions(today);

    if (item.type === 'streak') {
      if (meta.todaySecured) return null; // Smart skip: streak already safe!
      return {
        title: `Protect your ${meta.currentStreak}-day FIDDY streak!`,
        body: 'Log 1 meal, a quick workout, or a 15m study block before midnight to keep your flame alive.',
        actionLabel: 'Quick Log',
        actionType: 'quick_log'
      };
    }

    if (item.type === 'srs') {
      if (dueSrs.length === 0) return null; // Smart skip: nothing due!
      return {
        title: `${dueSrs.length} Topic${dueSrs.length === 1 ? '' : 's'} Due for Revision Today`,
        body: `Top priority: ${dueSrs[0].title} (${dueSrs[0].subjectName}). Complete your SRS check-in now.`,
        actionLabel: 'Open Study',
        actionType: 'open_study'
      };
    }

    if (item.type === 'hydration') {
      const remWaterL = Math.max(0, Math.round((sum.waterTargetMl - sum.waterMl) / 100) / 10);
      const remPro = Math.max(0, Math.round(st.targets.protein_g - sum.proteinIn));
      if (remWaterL <= 0.2 && remPro <= 10) return null;
      return {
        title: 'Hydration & Protein Check-In',
        body: `${remWaterL}L water and ${remPro}g protein remaining toward today's precision targets.`,
        actionLabel: '+500ml Water',
        actionType: 'add_water'
      };
    }

    // Default: study nudge
    const remStudyMin = Math.max(0, Math.round((st.targets.studyHours || 3) * 60) - sum.studyMin);
    if (remStudyMin <= 0) return null;
    return {
      title: item.label || 'Focus Session Time',
      body: `${(remStudyMin / 60).toFixed(1)}h study remaining today. Launch Focus Mode for a distraction-free block.`,
      actionLabel: 'Start Focus',
      actionType: 'open_study'
    };
  }

  function deliverNotification(title, body, tag) {
    // 1. Native Android NotificationChannel
    if (window.Android && typeof window.Android.sendLocalNotification === 'function') {
      try {
        window.Android.sendLocalNotification(title, body, tag || 'fiddy_smart');
      } catch (_) {}
      return;
    }

    // 2. Browser Web Notifications API
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body, tag: tag || 'fiddy_smart' });
      } catch (_) {}
    }
  }

  function showInAppBanner(itemId, msg) {
    activeBanner = { itemId, ...msg };
    renderBanner();
    window.FiddyApp.haptic('confirm');
  }

  function renderBanner() {
    const host = document.getElementById('smart-reminder-banner');
    if (!host) return;
    if (!activeBanner) {
      host.classList.add('hidden');
      host.innerHTML = '';
      return;
    }

    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-3">
        <div class="p-3 rounded-xl bg-[#F9F9F8] border border-[#111111] flex flex-wrap items-center justify-between gap-2.5">
          <div class="flex items-start gap-2.5 min-w-0">
            <i data-lucide="bell-ring" class="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5"></i>
            <div class="min-w-0">
              <div class="text-xs font-semibold text-[#111111]">${escapeHtml(activeBanner.title)}</div>
              <div class="text-[11px] text-[#666666]">${escapeHtml(activeBanner.body)}</div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="ReminderEngine.runBannerAction()"
              class="px-3 py-1.5 bg-[#111111] hover:bg-[#333333] text-white text-[11px] font-medium rounded-lg transition">
              ${escapeHtml(activeBanner.actionLabel || 'Open')}
            </button>
            <button type="button" onclick="ReminderEngine.snoozeBanner()"
              class="px-2.5 py-1.5 bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#666666] text-[11px] font-medium rounded-lg transition">
              Snooze 15m
            </button>
            <button type="button" onclick="ReminderEngine.dismissBanner()" class="p-1 text-[#666666] hover:text-[#111111]">
              <i data-lucide="x" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
  }

  function runBannerAction() {
    if (!activeBanner) return;
    const type = activeBanner.actionType;
    activeBanner = null;
    renderBanner();

    if (type === 'quick_log') window.CommandPalette.open();
    else if (type === 'open_study') window.FiddyApp.navigate('study');
    else if (type === 'add_water') window.FiddyApp.addHydration(500);
  }

  function snoozeBanner() {
    if (!activeBanner) return;
    snoozedUntil[activeBanner.itemId] = Date.now() + 15 * 60 * 1000;
    activeBanner = null;
    renderBanner();
    window.FiddyApp.haptic('tick');
    window.FiddyApp.toast('Reminder snoozed for 15 minutes');
  }

  function dismissBanner() {
    activeBanner = null;
    renderBanner();
  }

  function evaluateReminders() {
    const st = window.FiddyStore.getState();
    const cfg = st.reminders;
    if (!cfg || !cfg.enabled) return;

    const nowTime = currentHHMM();
    const today = window.FiddyStore.todayStr();
    const nowMs = Date.now();

    (cfg.items || []).forEach((item) => {
      if (!item.enabled) return;
      if (item.lastFiredDate === today) return;
      if (snoozedUntil[item.id] && nowMs < snoozedUntil[item.id]) return;

      // Fire when current HH:MM >= scheduled HH:MM (within the same day)
      if (nowTime >= item.time) {
        const msg = buildSmartMessage(item, st);
        window.FiddyStore.markReminderFired(item.id, today);
        if (!msg) return;
        showInAppBanner(item.id, msg);
        if (cfg.osNotifications) {
          deliverNotification(msg.title, msg.body, item.id);
        }
      }
    });
  }

  function requestOsPermission(enabled) {
    window.FiddyApp.haptic('tap');
    if (!enabled) {
      window.FiddyStore.updateReminderSettings({ osNotifications: false });
      renderSettingsSection();
      return;
    }

    if (window.Android && typeof window.Android.requestNotificationPermission === 'function') {
      window._fiddyNotifPermCb = function (granted) {
        window.FiddyStore.updateReminderSettings({ osNotifications: Boolean(granted) });
        renderSettingsSection();
        window.FiddyApp.toast(granted ? 'Android local notifications enabled' : 'Notification permission denied — in-app banners remain active');
      };
      window.Android.requestNotificationPermission('window._fiddyNotifPermCb');
      return;
    }

    if ('Notification' in window) {
      Notification.requestPermission().then((perm) => {
        const ok = perm === 'granted';
        window.FiddyStore.updateReminderSettings({ osNotifications: ok });
        renderSettingsSection();
        window.FiddyApp.toast(ok ? 'Desktop notifications enabled' : 'In-app smart banners will be used');
      }).catch(() => {
        window.FiddyStore.updateReminderSettings({ osNotifications: false });
        renderSettingsSection();
      });
      return;
    }

    window.FiddyApp.toast('Using in-app smart reminder banners');
  }

  function testPing() {
    const st = window.FiddyStore.getState();
    const meta = window.FiddyStore.getStreakMeta();
    const msg = {
      title: `FIDDY Smart Nudge · ${meta.currentStreak}d Streak`,
      body: meta.todaySecured
        ? 'Today is secured! Keep building study and nutrition momentum.'
        : 'Log a study block, meal, or workout before midnight to protect your streak.',
      actionLabel: 'Open Study',
      actionType: 'open_study'
    };
    showInAppBanner('test_ping', msg);
    if (st.reminders && st.reminders.osNotifications) {
      deliverNotification(msg.title, msg.body, 'fiddy_test');
    }
    window.FiddyApp.toast('Smart reminder test delivered');
  }

  function renderSettingsSection() {
    const host = document.getElementById('settings-reminders-host');
    if (!host) return;
    const st = window.FiddyStore.getState();
    const cfg = st.reminders || { enabled: true, osNotifications: false, items: [] };

    host.innerHTML = `
      <div class="pt-3 border-t border-[#E5E5E5] space-y-3">
        <div class="flex items-center justify-between">
          <div>
            <span class="text-xs font-semibold text-[#111111] block">Smart Reminder System</span>
            <span class="text-[11px] text-[#666666]">100% local alerts for Study, SRS, Hydration & Streak Rescue</span>
          </div>
          <button type="button" onclick="ReminderEngine.testPing()"
            class="px-2.5 py-1 bg-[#F9F9F8] border border-[#E5E5E5] hover:border-[#111111] text-[11px] font-medium text-[#111111] rounded-md transition">
            Test Ping
          </button>
        </div>

        <div class="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F9F9F8] border border-[#E5E5E5]">
          <span class="text-xs text-[#111111]">Device / System Notifications</span>
          <label class="relative inline-flex items-center cursor-pointer shrink-0">
            <input type="checkbox" ${cfg.osNotifications ? 'checked' : ''} class="sr-only peer"
              onchange="ReminderEngine.requestOsPermission(this.checked)" />
            <div class="w-9 h-5 bg-[#E5E5E5] rounded-full peer peer-checked:bg-[#10B981] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4"></div>
          </label>
        </div>

        <div class="space-y-1.5">
          ${(cfg.items || []).map((item) => `
            <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-[#E5E5E5]">
              <label class="flex items-center gap-2 min-w-0 cursor-pointer">
                <input type="checkbox" ${item.enabled ? 'checked' : ''} class="accent-[#111111]"
                  onchange="FiddyStore.toggleReminderItem('${item.id}', this.checked)" />
                <span class="text-[11px] text-[#111111] truncate">${escapeHtml(item.label)}</span>
              </label>
              <input type="time" value="${item.time}"
                onchange="FiddyStore.updateReminderTime('${item.id}', this.value)"
                class="px-1.5 py-0.5 text-[11px] font-mono bg-[#F9F9F8] border border-[#E5E5E5] rounded outline-none shrink-0" />
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function start() {
    if (checkTimer) return;
    setTimeout(evaluateReminders, 3500);
    checkTimer = setInterval(evaluateReminders, 30000);
  }

  return {
    start,
    renderSettingsSection,
    requestOsPermission,
    testPing,
    runBannerAction,
    snoozeBanner,
    dismissBanner
  };
})();
