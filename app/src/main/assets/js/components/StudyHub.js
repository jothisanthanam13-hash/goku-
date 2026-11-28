/**
 * StudyHub Component (First-Class Core Pillar)
 * - Subject-wise configuration (custom subjects, minimalist accent tags, daily/weekly hour targets)
 * - Distraction-free Focus Timer: Stopwatch, Pomodoro (25/5 & 50/10), Flowtime (earned break)
 * - 1-Click Fullscreen "Focus Mode" hiding all navigation while timer runs
 * - Visual Daily Study Timeline (exact time blocks studied across the day)
 * - Syllabus Tracker (Not Started, Learning, Revised, Mastered) + Automatic SRS (+1d, +3d, +7d, +21d)
 * - "Due for Revision Today" actionable SRS Queue
 */
window.StudyHub = (function () {
  const ACCENT_PALETTE = [
    { name: 'Cobalt', hex: '#3B82F6' },
    { name: 'Violet', hex: '#8B5CF6' },
    { name: 'Emerald', hex: '#10B981' },
    { name: 'Amber', hex: '#F59E0B' },
    { name: 'Rose', hex: '#EC4899' },
    { name: 'Teal', hex: '#14B8A6' },
    { name: 'Crimson', hex: '#EF4444' }
  ];

  const STATUS_META = {
    not_started: { label: 'Not Started', short: 'New', cls: 'bg-white text-[#666666] border-[#E5E5E5]' },
    learning: { label: 'Learning', short: 'Learning', cls: 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40' },
    revised: { label: 'Revised', short: 'Revised', cls: 'bg-[#3B82F6]/15 text-[#3B82F6] border-[#3B82F6]/40' },
    mastered: { label: 'Mastered', short: 'Mastered', cls: 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/40' }
  };

  let selectedSubjectId = null;
  let timerMode = 'pomodoro'; // 'stopwatch' | 'pomodoro' | 'flowtime'
  let pomoPreset = '25_5'; // '25_5' | '50_10'
  let pomoPhase = 'work'; // 'work' | 'break'
  let flowPhase = 'work'; // 'work' | 'break'

  let running = false;
  let elapsedSec = 0; // For stopwatch & flowtime work
  let remainingSec = 25 * 60; // For pomodoro & flowtime break
  let sessionStartTs = null;
  let tickTimer = null;
  let focusModeOpen = false;
  let showAddSubjectForm = false;
  let newSubjectColor = '#3B82F6';

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function getActiveSubject(st) {
    const subjects = (st && st.subjects) || [];
    if (!subjects.length) return null;
    const found = subjects.find((s) => s.id === selectedSubjectId);
    if (found) return found;
    selectedSubjectId = subjects[0].id;
    return subjects[0];
  }

  function fmtHHMMSS(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function getDisplaySeconds() {
    if (timerMode === 'stopwatch') return elapsedSec;
    if (timerMode === 'flowtime') return flowPhase === 'work' ? elapsedSec : remainingSec;
    return remainingSec;
  }

  function getProgressPct() {
    if (timerMode === 'pomodoro') {
      const workSec = pomoPreset === '50_10' ? 50 * 60 : 25 * 60;
      const breakSec = pomoPreset === '50_10' ? 10 * 60 : 5 * 60;
      const total = pomoPhase === 'work' ? workSec : breakSec;
      return Math.min(100, Math.max(0, Math.round(((total - remainingSec) / total) * 100)));
    }
    if (timerMode === 'flowtime' && flowPhase === 'break') {
      const earned = Math.max(60, Math.round(elapsedSec * 0.2));
      return Math.min(100, Math.max(0, Math.round(((earned - remainingSec) / earned) * 100)));
    }
    // Gentle 60-minute cycle visual for count-up timers
    return Math.min(100, Math.round(((elapsedSec % 3600) / 3600) * 100));
  }

  function playSoftChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.55);
    } catch (_) {}
  }

  function updateClockDom() {
    const digits = fmtHHMMSS(getDisplaySeconds());
    const pct = getProgressPct();

    const mainEl = document.getElementById('study-timer-digits');
    if (mainEl) mainEl.textContent = digits;

    const mainBar = document.getElementById('study-timer-bar');
    if (mainBar) mainBar.style.width = `${pct}%`;

    const earnedEl = document.getElementById('study-flow-earned');
    if (earnedEl && timerMode === 'flowtime' && flowPhase === 'work') {
      const earnedMin = Math.max(1, Math.round((elapsedSec * 0.2) / 60));
      earnedEl.textContent = `Earned break: ${earnedMin} min`;
    }

    const fsEl = document.getElementById('focus-mode-digits');
    if (fsEl) fsEl.textContent = digits;

    const fsBar = document.getElementById('focus-mode-bar');
    if (fsBar) fsBar.style.width = `${pct}%`;
  }

  function setTimerMode(mode) {
    clearInterval(tickTimer);
    running = false;
    timerMode = mode;
    elapsedSec = 0;
    pomoPhase = 'work';
    flowPhase = 'work';
    sessionStartTs = null;
    remainingSec = pomoPreset === '50_10' ? 50 * 60 : 25 * 60;
    window.FiddyApp.haptic('tick');
    render();
    if (focusModeOpen) renderFocusOverlay();
  }

  function setPomoPreset(preset) {
    clearInterval(tickTimer);
    running = false;
    pomoPreset = preset;
    pomoPhase = 'work';
    sessionStartTs = null;
    remainingSec = preset === '50_10' ? 50 * 60 : 25 * 60;
    window.FiddyApp.haptic('tick');
    render();
    if (focusModeOpen) renderFocusOverlay();
  }

  function toggleTimer() {
    if (running) {
      running = false;
      clearInterval(tickTimer);
      window.FiddyApp.haptic('tap');
    } else {
      if (!sessionStartTs) sessionStartTs = new Date();
      running = true;
      window.FiddyApp.haptic('confirm');
      tickTimer = setInterval(() => {
        if (timerMode === 'stopwatch') {
          elapsedSec++;
          updateClockDom();
        } else if (timerMode === 'flowtime') {
          if (flowPhase === 'work') {
            elapsedSec++;
            updateClockDom();
          } else {
            remainingSec--;
            if (remainingSec <= 0) {
              clearInterval(tickTimer);
              running = false;
              flowPhase = 'work';
              elapsedSec = 0;
              sessionStartTs = null;
              playSoftChime();
              window.FiddyApp.haptic('heavy');
              window.FiddyApp.toast('Flowtime break finished — ready for next focus block!');
              render();
              if (focusModeOpen) renderFocusOverlay();
            } else {
              updateClockDom();
            }
          }
        } else {
          // Pomodoro
          remainingSec--;
          if (remainingSec <= 0) {
            playSoftChime();
            window.FiddyApp.haptic('heavy');
            if (pomoPhase === 'work') {
              const workMin = pomoPreset === '50_10' ? 50 : 25;
              commitTimerSession(workMin, `Pomodoro (${pomoPreset.replace('_', '/')})`);
              pomoPhase = 'break';
              remainingSec = (pomoPreset === '50_10' ? 10 : 5) * 60;
              sessionStartTs = null;
              window.FiddyApp.toast(`Pomodoro complete! Take a ${pomoPreset === '50_10' ? 10 : 5}m break.`);
            } else {
              clearInterval(tickTimer);
              running = false;
              pomoPhase = 'work';
              remainingSec = (pomoPreset === '50_10' ? 50 : 25) * 60;
              window.FiddyApp.toast('Break complete! Ready for next Pomodoro.');
            }
            render();
            if (focusModeOpen) renderFocusOverlay();
          } else {
            updateClockDom();
          }
        }
      }, 1000);
    }
    render();
    if (focusModeOpen) renderFocusOverlay();
  }

  function resetTimer() {
    clearInterval(tickTimer);
    running = false;
    elapsedSec = 0;
    pomoPhase = 'work';
    flowPhase = 'work';
    sessionStartTs = null;
    remainingSec = pomoPreset === '50_10' ? 50 * 60 : 25 * 60;
    window.FiddyApp.haptic('tick');
    render();
    if (focusModeOpen) renderFocusOverlay();
  }

  function takeFlowtimeBreak() {
    if (timerMode !== 'flowtime' || flowPhase !== 'work' || elapsedSec < 60) {
      window.FiddyApp.toast('Focus at least 1 minute before taking an earned break');
      return;
    }
    const mins = Math.max(1, Math.round(elapsedSec / 60));
    commitTimerSession(mins, 'Flowtime');
    const earnedBreakSec = Math.max(60, Math.round(elapsedSec * 0.2));
    flowPhase = 'break';
    remainingSec = earnedBreakSec;
    sessionStartTs = null;
    window.FiddyApp.haptic('confirm');
    window.FiddyApp.toast(`Logged ${mins}m Flowtime · Earned ${Math.round(earnedBreakSec / 60)}m break`);
    render();
    if (focusModeOpen) renderFocusOverlay();
  }

  function commitTimerSession(explicitMins, modeLabel) {
    const st = window.FiddyStore.getState();
    const subj = getActiveSubject(st);
    const endDate = new Date();
    let mins = explicitMins;
    if (!mins) {
      if (timerMode === 'pomodoro') {
        const workSec = pomoPreset === '50_10' ? 50 * 60 : 25 * 60;
        const spent = Math.max(60, workSec - remainingSec);
        mins = Math.max(1, Math.round(spent / 60));
      } else {
        mins = Math.max(1, Math.round(elapsedSec / 60));
      }
    }
    const startDate = sessionStartTs || new Date(endDate.getTime() - mins * 60000);
    const startTime = window.FiddyStore.formatTimeHHMM(startDate);
    const endTime = window.FiddyStore.formatTimeHHMM(endDate);

    window.FiddyStore.addStudyBlock({
      subjectId: subj ? subj.id : null,
      subject: subj ? subj.name : 'Deep Work',
      color: subj ? subj.color : '#10B981',
      durationMin: mins,
      startTime,
      endTime,
      mode: timerMode,
      notes: modeLabel || `${timerMode.charAt(0).toUpperCase() + timerMode.slice(1)} focus session`
    });
  }

  function finishAndLogTimer() {
    const workSec = pomoPreset === '50_10' ? 50 * 60 : 25 * 60;
    const spentSec = timerMode === 'pomodoro' ? (workSec - remainingSec) : elapsedSec;
    if (spentSec < 30) {
      window.FiddyApp.toast('Run the timer for at least 30 seconds to log a session');
      return;
    }
    const mins = Math.max(1, Math.round(spentSec / 60));
    const st = window.FiddyStore.getState();
    const subj = getActiveSubject(st);
    commitTimerSession(mins);
    resetTimer();
    if (focusModeOpen) closeFocusMode();
    window.FiddyApp.haptic('confirm');
    window.FiddyApp.toast(`Logged ${mins}m · ${subj ? subj.name : 'Study'}`, { undoable: true });
  }

  // ==================== 1-CLICK FULLSCREEN FOCUS MODE ====================
  function openFocusMode() {
    focusModeOpen = true;
    const overlay = document.getElementById('focus-mode-overlay');
    if (overlay) {
      overlay.classList.remove('hidden');
      overlay.classList.add('flex');
    }
    renderFocusOverlay();
    window.FiddyApp.haptic('confirm');
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch (_) {}
  }

  function closeFocusMode() {
    focusModeOpen = false;
    const overlay = document.getElementById('focus-mode-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
      overlay.classList.remove('flex');
    }
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (_) {}
    render();
  }

  function renderFocusOverlay() {
    const host = document.getElementById('focus-mode-content');
    if (!host) return;
    const st = window.FiddyStore.getState();
    const subj = getActiveSubject(st);
    const digits = fmtHHMMSS(getDisplaySeconds());
    const pct = getProgressPct();
    const phaseLabel = timerMode === 'pomodoro'
      ? (pomoPhase === 'work' ? `POMODORO FOCUS (${pomoPreset.replace('_', '/')})` : 'RECOVERY BREAK')
      : timerMode === 'flowtime'
        ? (flowPhase === 'work' ? 'FLOWTIME DEEP FOCUS' : 'EARNED FLOWTIME BREAK')
        : 'STOPWATCH DEEP FOCUS';

    host.innerHTML = `
      <div class="w-full max-w-xl mx-auto text-center space-y-8 px-6">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2 px-3 py-1 rounded-full bg-[#F9F9F8] border border-[#E5E5E5]">
            <span class="w-2.5 h-2.5 rounded-full" style="background-color:${subj ? subj.color : '#10B981'};"></span>
            <span class="text-xs font-semibold text-[#111111]">${escapeHtml(subj ? subj.name : 'Deep Work')}</span>
          </div>
          <button type="button" onclick="StudyHub.closeFocusMode()"
            class="px-3 py-1.5 rounded-lg bg-[#F9F9F8] border border-[#E5E5E5] hover:border-[#111111] text-xs font-medium text-[#111111] flex items-center gap-1.5 transition">
            <i data-lucide="minimize-2" class="w-3.5 h-3.5"></i>
            <span>Exit Focus</span>
          </button>
        </div>

        <div class="space-y-3 py-6">
          <div class="text-[11px] font-mono uppercase tracking-[0.22em] text-[#666666]">${phaseLabel}</div>
          <div id="focus-mode-digits" class="font-mono tabular-nums text-6xl sm:text-8xl font-bold tracking-tight text-[#111111]">${digits}</div>
          <div class="max-w-md mx-auto h-1.5 rounded-full bg-[#ECECEB] overflow-hidden mt-4">
            <div id="focus-mode-bar" class="h-full rounded-full transition-all duration-300" style="width:${pct}%; background-color:${subj ? subj.color : '#10B981'};"></div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-3">
          <button type="button" onclick="StudyHub.toggleTimer()"
            class="px-8 py-3 bg-[#111111] hover:bg-[#333333] text-white text-sm font-medium rounded-xl transition">
            ${running ? 'Pause' : 'Start Focus'}
          </button>
          ${timerMode === 'flowtime' && flowPhase === 'work' && elapsedSec >= 60 ? `
            <button type="button" onclick="StudyHub.takeFlowBreak()"
              class="px-5 py-3 bg-[#10B981] text-white text-sm font-medium rounded-xl transition">
              Take Earned Break
            </button>
          ` : ''}
          <button type="button" onclick="StudyHub.finishTimer()"
            class="px-5 py-3 bg-[#F9F9F8] border border-[#E5E5E5] hover:border-[#111111] text-[#111111] text-sm font-medium rounded-xl transition">
            Finish & Log
          </button>
          <button type="button" onclick="StudyHub.resetTimer()"
            class="px-4 py-3 text-[#666666] hover:text-[#111111] text-sm font-medium transition">
            Reset
          </button>
        </div>

        <p class="text-[11px] font-mono text-[#666666]">Zero distractions · Press Esc anytime to return</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
  }

  // ==================== SUBJECT & SYLLABUS HANDLERS ====================
  function submitNewSubject(e) {
    e.preventDefault();
    const name = document.getElementById('new-subj-name').value.trim();
    const daily = Number(document.getElementById('new-subj-daily').value) || 1;
    const weekly = Number(document.getElementById('new-subj-weekly').value) || 5;
    if (!name) return;
    const created = window.FiddyStore.addSubject({
      name,
      color: newSubjectColor,
      dailyTargetHours: daily,
      weeklyTargetHours: weekly
    });
    if (created) {
      selectedSubjectId = created.id;
      showAddSubjectForm = false;
      window.FiddyApp.haptic('confirm');
      window.FiddyApp.toast(`Added subject: ${created.name}`, { undoable: true });
    }
  }

  function deleteActiveSubject(subjectId) {
    const st = window.FiddyStore.getState();
    if (st.subjects.length <= 1) {
      window.FiddyApp.toast('Keep at least one active subject');
      return;
    }
    if (!confirm('Delete this subject and its syllabus checklist? Logged study history remains intact.')) return;
    window.FiddyStore.deleteSubject(subjectId);
    selectedSubjectId = null;
    window.FiddyApp.haptic('tap');
    window.FiddyApp.toast('Subject removed', { undoable: true });
  }

  function submitNewChapter(e) {
    e.preventDefault();
    const inp = document.getElementById('new-chapter-title');
    const title = inp ? inp.value.trim() : '';
    const st = window.FiddyStore.getState();
    const subj = getActiveSubject(st);
    if (!title || !subj) return;
    window.FiddyStore.addChapter(subj.id, title);
    if (inp) inp.value = '';
    window.FiddyApp.haptic('tap');
  }

  function setChapterState(subjectId, chapterId, status) {
    const ch = window.FiddyStore.setChapterStatus(subjectId, chapterId, status);
    window.FiddyApp.haptic(status === 'mastered' || status === 'revised' ? 'confirm' : 'tick');
    if (ch && status === 'revised' && ch.nextRevisionDate) {
      window.FiddyApp.toast(`SRS scheduled: next revision on ${ch.nextRevisionDate} (+1d)`, { undoable: true });
    }
  }

  function completeSrs(subjectId, chapterId) {
    const res = window.FiddyStore.completeSrsRevision(subjectId, chapterId);
    if (!res) return;
    window.FiddyApp.haptic('confirm');
    if (res.promotedToMastered) {
      window.FiddyApp.toast(`Mastered "${res.chapter.title}"! Full SRS cycle complete.`, { undoable: true });
    } else {
      window.FiddyApp.toast(`Revised! Next review in +${res.nextInterval}d (${res.chapter.nextRevisionDate})`, { undoable: true });
    }
  }

  function submitManualBlock(e) {
    e.preventDefault();
    const st = window.FiddyStore.getState();
    const subj = getActiveSubject(st);
    const dur = Number(document.getElementById('manual-study-min').value) || 45;
    const startVal = document.getElementById('manual-study-start').value;
    const notes = document.getElementById('manual-study-notes').value.trim();

    let startTime = startVal;
    let endTime = '';
    if (startTime && /^\d{2}:\d{2}$/.test(startTime)) {
      const [hh, mm] = startTime.split(':').map(Number);
      const totalEnd = Math.min(23 * 60 + 59, hh * 60 + mm + dur);
      endTime = `${String(Math.floor(totalEnd / 60)).padStart(2, '0')}:${String(totalEnd % 60).padStart(2, '0')}`;
    }

    window.FiddyStore.addStudyBlock({
      subjectId: subj ? subj.id : null,
      subject: subj ? subj.name : 'Deep Work',
      color: subj ? subj.color : '#10B981',
      durationMin: dur,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      mode: 'manual',
      notes
    });
    e.target.reset();
    window.FiddyApp.haptic('confirm');
    window.FiddyApp.toast(`Logged ${dur}m ${subj ? subj.name : 'Study'}`, { undoable: true });
  }

  // ==================== VISUAL DAILY STUDY TIMELINE HELPER ====================
  function renderTimelineHtml(blocks, st) {
    const toMin = (hhmm) => {
      if (!hhmm || !hhmm.includes(':')) return 9 * 60;
      const [h, m] = hhmm.split(':').map(Number);
      return (h * 60) + m;
    };

    const sorted = [...(blocks || [])].sort((a, b) => toMin(a.startTime) - toMin(b.startTime));

    // Visual 05:00 to 24:00 (1140 min window) proportional timeline strip
    const winStart = 5 * 60;
    const winSpan = 19 * 60;
    const segmentsHtml = sorted.map((b) => {
      const startM = Math.max(winStart, toMin(b.startTime));
      const endM = Math.min(24 * 60, Math.max(startM + 10, toMin(b.endTime || b.startTime) || (startM + b.durationMin)));
      const leftPct = Math.max(0, Math.min(98, ((startM - winStart) / winSpan) * 100));
      const widthPct = Math.max(2.2, Math.min(100 - leftPct, ((endM - startM) / winSpan) * 100));
      return `
        <div title="${escapeHtml(b.subject)} · ${b.startTime}–${b.endTime} (${b.durationMin}m)"
          class="absolute top-1.5 bottom-1.5 rounded-md opacity-95 hover:opacity-100 transition cursor-default"
          style="left:${leftPct.toFixed(2)}%; width:${widthPct.toFixed(2)}%; background-color:${b.color || '#10B981'};"></div>
      `;
    }).join('');

    const hourTicks = [6, 9, 12, 15, 18, 21, 24].map((h) => {
      const pos = ((h * 60 - winStart) / winSpan) * 100;
      return `<span class="absolute -translate-x-1/2 text-[9px] font-mono text-[#666666]" style="left:${pos.toFixed(1)}%">${String(h === 24 ? 0 : h).padStart(2, '0')}:00</span>`;
    }).join('');

    return `
      <div class="space-y-3">
        <!-- Proportional Horizontal Day Timeline -->
        <div class="space-y-1.5">
          <div class="relative h-9 w-full rounded-lg bg-white border border-[#E5E5E5] overflow-hidden">
            ${sorted.length ? segmentsHtml : `<div class="absolute inset-0 flex items-center justify-center text-[11px] text-[#666666]">Timeline lights up as you log study blocks</div>`}
          </div>
          <div class="relative h-3.5 w-full">${hourTicks}</div>
        </div>

        <!-- Chronological Time Blocks -->
        ${sorted.length === 0
          ? ''
          : `<div class="divide-y divide-[#E5E5E5] border-t border-[#E5E5E5]">
              ${sorted.map((b) => `
                <div class="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="font-mono tabular-nums text-[11px] text-[#666666] shrink-0">${b.startTime || '—'} – ${b.endTime || '—'}</span>
                    <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${b.color || '#10B981'};"></span>
                    <div class="min-w-0">
                      <div class="font-medium text-[#111111] truncate">${escapeHtml(b.subject)}</div>
                      ${b.notes ? `<div class="text-[10px] text-[#666666] truncate">${escapeHtml(b.notes)}</div>` : ''}
                    </div>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="font-mono tabular-nums font-semibold text-[#111111]">${b.durationMin}m</span>
                    <button type="button" onclick="FiddyStore.deleteStudyBlock('${b.id}')" class="p-1 text-[#666666] hover:text-[#EF4444]">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>`
        }
      </div>
    `;
  }

  // ==================== REUSABLE SRS DUE QUEUE HTML ====================
  function renderDueSrsCardHtml(dueList, compact) {
    if (!dueList || dueList.length === 0) {
      if (compact) return '';
      return `
        <div class="editorial-card p-5 space-y-2">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <i data-lucide="repeat" class="w-4 h-4 text-[#10B981]"></i>
              <h3 class="text-xs font-semibold text-[#111111]">Due for Revision Today (SRS)</h3>
            </div>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-[#10B981]/15 text-[#10B981]">All caught up</span>
          </div>
          <p class="text-xs text-[#666666]">Mark any syllabus topic as <span class="font-medium text-[#111111]">Revised</span> below to automatically schedule +1d, +3d, +7d, and +21d spaced repetition reviews.</p>
        </div>
      `;
    }

    return `
      <div class="editorial-card p-4 sm:p-5 space-y-3">
        <div class="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
          <div class="flex items-center gap-2">
            <i data-lucide="repeat" class="w-4 h-4 text-[#F59E0B]"></i>
            <h3 class="text-xs font-semibold text-[#111111]">Due for Revision Today (SRS)</h3>
          </div>
          <span class="font-mono tabular-nums text-[11px] font-semibold px-2 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B]">${dueList.length} due</span>
        </div>
        <div class="space-y-2">
          ${dueList.map((item) => `
            <div class="p-2.5 bg-white border border-[#E5E5E5] rounded-lg flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${item.subjectColor};"></span>
                  <span class="text-xs font-medium text-[#111111] truncate">${escapeHtml(item.title)}</span>
                </div>
                <div class="text-[10px] font-mono tabular-nums text-[#666666] mt-0.5">
                  ${escapeHtml(item.subjectName)} · Stage +${item.currentInterval}d${item.daysOverdue > 0 ? ` · <span class="text-[#EF4444]">${item.daysOverdue}d overdue</span>` : ' · Due today'}
                </div>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" onclick="StudyHub.completeSrs('${item.subjectId}', '${item.chapterId}')"
                  class="px-2.5 py-1.5 bg-[#111111] hover:bg-[#333333] text-white text-[11px] font-medium rounded-md transition">
                  ${item.nextInterval ? `Revised (+${item.nextInterval}d)` : 'Finish → Master'}
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // ==================== MAIN RENDER ====================
  function render() {
    const host = document.getElementById('view-study');
    if (!host) return;
    const st = window.FiddyStore.getState();
    const log = window.FiddyStore.ensureDayLog(st.selectedDate);
    const sum = window.FiddyMath.computeDaySummary(log, st.targets, st.profile);
    const activeSubj = getActiveSubject(st);
    const dueList = window.FiddyStore.getDueRevisions(window.FiddyStore.todayStr());
    const weeklyBySubj = window.FiddyMath.computeSubjectHours(st, 7);

    const activeWeeklyObj = weeklyBySubj.find((w) => activeSubj && w.name === activeSubj.name);
    const activeWeeklyH = activeWeeklyObj ? activeWeeklyObj.hours : 0;
    const comp = window.FiddyMath.computeSubjectCompletion(activeSubj);
    const digits = fmtHHMMSS(getDisplaySeconds());
    const pct = getProgressPct();

    const todayStudyH = (sum.studyMin / 60).toFixed(1);
    const targetStudyH = st.targets.studyHours || 3;

    host.innerHTML = `
      <div class="space-y-6">
        <!-- Header -->
        <div class="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5E5E5] pb-3">
          <div>
            <h2 class="text-lg font-semibold tracking-tight text-[#111111]">Study & Spaced Repetition</h2>
            <p class="text-xs text-[#666666]">Subject focus timer, distraction-free mode, daily study timeline, and automatic SRS queue.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2 font-mono tabular-nums text-xs">
            <span class="px-2.5 py-1 rounded-md bg-[#F9F9F8] border border-[#E5E5E5] text-[#111111]">
              Today <strong class="${sum.studyMin >= targetStudyH * 60 ? 'text-[#10B981]' : ''}">${todayStudyH}h</strong> / ${targetStudyH}h
            </span>
            <button type="button" onclick="StudyHub.toggleAddSubject()"
              class="px-3 py-1.5 bg-[#111111] hover:bg-[#333333] text-white text-xs font-sans font-medium rounded-lg flex items-center gap-1.5 transition">
              <i data-lucide="plus" class="w-3.5 h-3.5"></i>
              <span>Subject</span>
            </button>
          </div>
        </div>

        <!-- Inline New Subject Creator -->
        ${showAddSubjectForm ? `
          <form onsubmit="StudyHub.submitNewSubject(event)" class="editorial-card p-4 space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-semibold text-[#111111]">Add Custom Subject</h3>
              <button type="button" onclick="StudyHub.toggleAddSubject()" class="text-xs text-[#666666] hover:text-[#111111]">Cancel</button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div class="sm:col-span-5">
                <label class="text-[11px] text-[#666666] block mb-1">Subject Name</label>
                <input type="text" id="new-subj-name" required placeholder="e.g., Organic Chemistry, DSA, History"
                  class="w-full px-3 py-2 text-xs bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none" />
              </div>
              <div class="sm:col-span-2">
                <label class="text-[11px] text-[#666666] block mb-1">Daily (h)</label>
                <input type="number" id="new-subj-daily" step="0.25" min="0.25" max="12" value="1"
                  class="w-full px-2.5 py-2 text-xs font-mono bg-white border border-[#E5E5E5] rounded-lg outline-none" />
              </div>
              <div class="sm:col-span-2">
                <label class="text-[11px] text-[#666666] block mb-1">Weekly (h)</label>
                <input type="number" id="new-subj-weekly" step="0.5" min="1" max="70" value="6"
                  class="w-full px-2.5 py-2 text-xs font-mono bg-white border border-[#E5E5E5] rounded-lg outline-none" />
              </div>
              <div class="sm:col-span-3">
                <button type="submit" class="w-full py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">Create Subject</button>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-[11px] text-[#666666]">Accent Tag:</span>
              ${ACCENT_PALETTE.map((c) => `
                <button type="button" onclick="StudyHub.setNewColor('${c.hex}')" title="${c.name}"
                  class="w-5 h-5 rounded-full border-2 transition ${newSubjectColor === c.hex ? 'border-[#111111] scale-110' : 'border-transparent'}"
                  style="background-color:${c.hex};"></button>
              `).join('')}
            </div>
          </form>
        ` : ''}

        <!-- Subject Selector Pill Bar -->
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          ${st.subjects.map((s) => {
            const active = activeSubj && s.id === activeSubj.id;
            const sComp = window.FiddyMath.computeSubjectCompletion(s);
            return `
              <button type="button" onclick="StudyHub.selectSubject('${s.id}')"
                class="shrink-0 px-3 py-2 rounded-xl border text-left transition flex items-center gap-2 ${
                  active ? 'bg-[#111111] text-white border-[#111111]' : 'bg-[#F9F9F8] text-[#111111] border-[#E5E5E5] hover:border-[#111111]'
                }">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color:${s.color};"></span>
                <div>
                  <div class="text-xs font-medium leading-tight">${escapeHtml(s.name)}</div>
                  <div class="text-[10px] font-mono tabular-nums ${active ? 'text-white/70' : 'text-[#666666]'}">${s.dailyTargetHours}h/d · ${sComp.pct}% syllabus</div>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Due for Revision Today (Automatic SRS Queue) -->
        ${renderDueSrsCardHtml(dueList, false)}

        <!-- Main Split Workspace: Left = Focus Timer & Timeline | Right = Syllabus & Mastery -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <!-- LEFT: Distraction-Free Focus Timer + Daily Visual Timeline -->
          <div class="lg:col-span-6 space-y-5">
            <!-- Focus Timer Card -->
            <div class="editorial-card p-5 space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] pb-3">
                <div class="flex items-center gap-2">
                  <span class="w-2.5 h-2.5 rounded-full" style="background-color:${activeSubj ? activeSubj.color : '#10B981'};"></span>
                  <h3 class="text-xs font-semibold text-[#111111]">Focus Timer · ${escapeHtml(activeSubj ? activeSubj.name : 'Study')}</h3>
                </div>
                <div class="flex items-center gap-1.5">
                  <div class="flex bg-white border border-[#E5E5E5] rounded-lg p-0.5 text-[11px]">
                    ${[
                      { id: 'pomodoro', label: 'Pomodoro' },
                      { id: 'stopwatch', label: 'Stopwatch' },
                      { id: 'flowtime', label: 'Flowtime' }
                    ].map((m) => `
                      <button type="button" onclick="StudyHub.setMode('${m.id}')"
                        class="px-2 py-1 rounded font-medium transition ${timerMode === m.id ? 'bg-[#111111] text-white' : 'text-[#666666]'}">${m.label}</button>
                    `).join('')}
                  </div>
                  <button type="button" onclick="StudyHub.openFocusMode()" title="Fullscreen Focus Mode"
                    class="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E5E5] hover:border-[#111111] text-[11px] font-medium text-[#111111] flex items-center gap-1 transition">
                    <i data-lucide="maximize-2" class="w-3.5 h-3.5"></i>
                    <span class="hidden sm:inline">Focus Mode</span>
                  </button>
                </div>
              </div>

              <!-- Timer Digits Display -->
              <div class="py-6 px-4 bg-white border border-[#E5E5E5] rounded-xl text-center space-y-2.5">
                <div class="text-[10px] font-mono uppercase tracking-[0.18em] text-[#666666]">
                  ${timerMode === 'pomodoro'
                    ? (pomoPhase === 'work' ? `POMODORO WORK (${pomoPreset.replace('_', '/')})` : 'POMODORO BREAK')
                    : timerMode === 'flowtime'
                      ? (flowPhase === 'work' ? 'FLOWTIME WORK · FREEFORM' : 'EARNED BREAK')
                      : 'STOPWATCH · CONTINUOUS'}
                </div>
                <div id="study-timer-digits" class="font-mono tabular-nums text-5xl font-semibold tracking-tight text-[#111111]">${digits}</div>
                <div class="max-w-xs mx-auto h-1.5 rounded-full bg-[#ECECEB] overflow-hidden">
                  <div id="study-timer-bar" class="h-full rounded-full transition-all duration-300" style="width:${pct}%; background-color:${activeSubj ? activeSubj.color : '#10B981'};"></div>
                </div>
                ${timerMode === 'flowtime' && flowPhase === 'work'
                  ? `<div id="study-flow-earned" class="text-[11px] font-mono text-[#10B981]">Earned break: ${Math.max(1, Math.round((elapsedSec * 0.2) / 60))} min (20% rule)</div>`
                  : ''}
              </div>

              ${timerMode === 'pomodoro' ? `
                <div class="flex items-center justify-center gap-2 text-xs">
                  <button type="button" onclick="StudyHub.setPomoPreset('25_5')"
                    class="px-3 py-1 rounded-lg border font-mono text-[11px] transition ${pomoPreset === '25_5' ? 'bg-[#111111] text-white border-[#111111]' : 'bg-white text-[#666666] border-[#E5E5E5]'}">25 / 5 Classic</button>
                  <button type="button" onclick="StudyHub.setPomoPreset('50_10')"
                    class="px-3 py-1 rounded-lg border font-mono text-[11px] transition ${pomoPreset === '50_10' ? 'bg-[#111111] text-white border-[#111111]' : 'bg-white text-[#666666] border-[#E5E5E5]'}">50 / 10 Deep Block</button>
                </div>
              ` : ''}

              <!-- Controls -->
              <div class="flex flex-wrap items-center justify-center gap-2">
                <button type="button" onclick="StudyHub.toggleTimer()"
                  class="px-6 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
                  ${running ? 'Pause' : 'Start Focus'}
                </button>
                ${timerMode === 'flowtime' && flowPhase === 'work' && elapsedSec >= 60 ? `
                  <button type="button" onclick="StudyHub.takeFlowBreak()"
                    class="px-3.5 py-2 bg-[#10B981] text-white text-xs font-medium rounded-lg transition">
                    Take Earned Break
                  </button>
                ` : ''}
                <button type="button" onclick="StudyHub.finishTimer()"
                  class="px-3.5 py-2 bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#111111] text-xs font-medium rounded-lg transition">
                  Finish & Log
                </button>
                <button type="button" onclick="StudyHub.resetTimer()"
                  class="px-3 py-2 text-xs text-[#666666] hover:text-[#111111]">
                  Reset
                </button>
              </div>
            </div>

            <!-- Visual Daily Study Timeline + Quick Manual Block -->
            <div class="editorial-card p-5 space-y-4">
              <div class="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
                <div>
                  <h3 class="text-xs font-semibold text-[#111111]">Daily Study Timeline (${st.selectedDate})</h3>
                  <p class="text-[11px] text-[#666666]">Exact focus blocks plotted across the day (05:00 – 24:00)</p>
                </div>
                <span class="font-mono tabular-nums text-xs font-semibold text-[#111111]">${sum.studyMin}m</span>
              </div>

              ${renderTimelineHtml(log.studyBlocks, st)}

              <form onsubmit="StudyHub.submitManualBlock(event)" class="pt-3 border-t border-[#E5E5E5] grid grid-cols-12 gap-2 items-end">
                <div class="col-span-4 sm:col-span-3">
                  <label class="text-[10px] text-[#666666] block mb-1">Start Time</label>
                  <input type="time" id="manual-study-start"
                    class="w-full px-2 py-1.5 text-xs font-mono bg-white border border-[#E5E5E5] rounded-lg outline-none" />
                </div>
                <div class="col-span-3 sm:col-span-2">
                  <label class="text-[10px] text-[#666666] block mb-1">Min</label>
                  <input type="number" id="manual-study-min" required min="5" max="600" value="45"
                    class="w-full px-2 py-1.5 text-xs font-mono bg-white border border-[#E5E5E5] rounded-lg outline-none" />
                </div>
                <div class="col-span-5 sm:col-span-4">
                  <label class="text-[10px] text-[#666666] block mb-1">Topic Note</label>
                  <input type="text" id="manual-study-notes" placeholder="Chapter / exercises"
                    class="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E5E5E5] rounded-lg outline-none" />
                </div>
                <button type="submit" class="col-span-12 sm:col-span-3 py-1.5 px-3 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
                  + Log Block
                </button>
              </form>
            </div>
          </div>

          <!-- RIGHT: Subject Syllabus Tracker & Automatic Spaced Repetition -->
          <div class="lg:col-span-6 editorial-card p-5 space-y-4">
            ${activeSubj ? `
              <div class="flex items-start justify-between gap-2 border-b border-[#E5E5E5] pb-3">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="w-3 h-3 rounded-full" style="background-color:${activeSubj.color};"></span>
                    <h3 class="text-sm font-semibold text-[#111111]">${escapeHtml(activeSubj.name)} Syllabus</h3>
                  </div>
                  <p class="text-[11px] font-mono tabular-nums text-[#666666] mt-0.5">
                    7D Logged: ${activeWeeklyH}h / ${activeSubj.weeklyTargetHours}h target · ${comp.mastered} mastered, ${comp.revised} revised
                  </p>
                </div>
                ${st.subjects.length > 1 ? `
                  <button type="button" onclick="StudyHub.deleteSubject('${activeSubj.id}')" title="Delete Subject"
                    class="p-1.5 text-[#666666] hover:text-[#EF4444]">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                ` : ''}
              </div>

              <!-- Completion Progress Bar -->
              <div class="space-y-1.5">
                <div class="flex items-center justify-between text-xs">
                  <span class="text-[#666666]">Syllabus Mastery Progress</span>
                  <span class="font-mono tabular-nums font-semibold text-[#111111]">${comp.pct}% (${comp.total} topic${comp.total === 1 ? '' : 's'})</span>
                </div>
                <div class="h-2 w-full rounded-full bg-[#ECECEB] overflow-hidden">
                  <div class="h-full rounded-full transition-all duration-300" style="width:${comp.pct}%; background-color:${activeSubj.color};"></div>
                </div>
              </div>

              <!-- Quick Add Chapter / Topic -->
              <form onsubmit="StudyHub.submitNewChapter(event)" class="flex items-center gap-2">
                <input type="text" id="new-chapter-title" required placeholder="Add chapter or topic (e.g., Eigenvalues, Electromagnetism)..."
                  class="flex-1 px-3 py-2 text-xs bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none" />
                <button type="submit" class="px-3.5 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition shrink-0">
                  + Add Topic
                </button>
              </form>

              <!-- Chapters List -->
              ${activeSubj.chapters.length === 0
                ? `<div class="py-8 text-center space-y-1.5">
                    <p class="text-xs text-[#666666]">No chapters added to ${escapeHtml(activeSubj.name)} yet.</p>
                    <p class="text-[11px] text-[#666666]">Add topics above and mark them <span class="font-medium text-[#111111]">Revised</span> to activate automatic +1d, +3d, +7d, +21d Spaced Repetition.</p>
                  </div>`
                : `<div class="space-y-2">
                    ${activeSubj.chapters.map((ch) => {
                      const stMeta = STATUS_META[ch.status] || STATUS_META.not_started;
                      const nextRevNote = ch.status === 'revised' && ch.nextRevisionDate
                        ? `Next SRS: ${ch.nextRevisionDate} (+${window.FiddyStore.SRS_INTERVALS[Math.min(3, ch.srsStage || 0)]}d)`
                        : ch.status === 'mastered'
                          ? 'Mastered ✓'
                          : 'Tap Revised to start SRS';
                      return `
                        <div class="p-3 bg-white border border-[#E5E5E5] rounded-xl space-y-2">
                          <div class="flex items-start justify-between gap-2">
                            <div class="min-w-0">
                              <div class="text-xs font-medium text-[#111111]">${escapeHtml(ch.title)}</div>
                              <div class="text-[10px] font-mono tabular-nums text-[#666666] mt-0.5">${nextRevNote}</div>
                            </div>
                            <button type="button" onclick="FiddyStore.deleteChapter('${activeSubj.id}', '${ch.id}')" class="p-1 text-[#666666] hover:text-[#EF4444] shrink-0">
                              <i data-lucide="x" class="w-3.5 h-3.5"></i>
                            </button>
                          </div>
                          <div class="grid grid-cols-4 gap-1">
                            ${['not_started', 'learning', 'revised', 'mastered'].map((stKey) => {
                              const activeSt = ch.status === stKey;
                              const meta = STATUS_META[stKey];
                              return `
                                <button type="button" onclick="StudyHub.setChapterState('${activeSubj.id}', '${ch.id}', '${stKey}')"
                                  class="py-1 px-1 text-[10px] font-medium rounded-md border transition text-center ${
                                    activeSt ? 'bg-[#111111] text-white border-[#111111]' : 'bg-[#F9F9F8] text-[#666666] border-[#E5E5E5] hover:border-[#111111]'
                                  }">
                                  ${meta.short}
                                </button>
                              `;
                            }).join('')}
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>`
              }
            ` : ''}
          </div>
        </div>
      </div>
    `;

    if (window.lucide) window.lucide.createIcons();
  }

  return {
    render,
    renderDueSrsCardHtml,
    selectSubject: (id) => { selectedSubjectId = id; window.FiddyApp.haptic('tick'); render(); },
    toggleAddSubject: () => { showAddSubjectForm = !showAddSubjectForm; window.FiddyApp.haptic('tick'); render(); },
    setNewColor: (hex) => { newSubjectColor = hex; render(); },
    submitNewSubject,
    deleteSubject: deleteActiveSubject,
    submitNewChapter,
    setChapterState,
    completeSrs,
    submitManualBlock,
    setMode: setTimerMode,
    setPomoPreset,
    toggleTimer,
    resetTimer,
    takeFlowBreak: takeFlowtimeBreak,
    finishTimer: finishAndLogTimer,
    openFocusMode,
    closeFocusMode,
    isFocusModeOpen: () => focusModeOpen
  };
})();
