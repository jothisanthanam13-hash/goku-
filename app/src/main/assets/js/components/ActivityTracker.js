/**
 * ActivityTracker Component
 * - Live Precision Stopwatch (with laps) & HIIT Interval Timer that logs directly to daily feed
 * - Multi-Domain Workout Logger (Running distance/pace, Skipping reps, Bodyweight Strength, Badminton/Sports)
 * - Deep Work / Study Block Logger & Pomodoro Focus Timer
 * - Daily Bodyweight Logger
 */
window.ActivityTracker = (function () {
  let timerMode = 'stopwatch'; // 'stopwatch' | 'hiit' | 'pomodoro'
  let activeDomain = 'Running';

  // Stopwatch state
  let swRunning = false;
  let swElapsedMs = 0;
  let swStartTs = 0;
  let swInterval = null;
  let swLaps = [];

  // HIIT state
  let hiitRunning = false;
  let hiitPhase = 'work';
  let hiitWorkSec = 40;
  let hiitRestSec = 20;
  let hiitRounds = 6;
  let hiitCurrentRound = 1;
  let hiitRemaining = 40;
  let hiitTotalElapsedSec = 0;
  let hiitInterval = null;

  // Pomodoro state
  let pomoRunning = false;
  let pomoWorkMin = 25;
  let pomoRemainingSec = 25 * 60;
  let pomoSubject = 'Deep Work';
  let pomoInterval = null;

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function fmtMs(ms) {
    const totalSec = Math.floor(ms / 1000);
    const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    const cs = String(Math.floor((ms % 1000) / 10)).padStart(2, '0');
    return `${m}:${s}.${cs}`;
  }

  function fmtSec(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function updateClockDom() {
    const swEl = document.getElementById('live-sw-digits');
    if (swEl) swEl.textContent = fmtMs(swRunning ? swElapsedMs + (Date.now() - swStartTs) : swElapsedMs);

    const hiitEl = document.getElementById('live-hiit-digits');
    if (hiitEl) hiitEl.textContent = fmtSec(hiitRemaining);

    const pomoEl = document.getElementById('live-pomo-digits');
    if (pomoEl) pomoEl.textContent = fmtSec(pomoRemainingSec);
  }

  // Stopwatch controls
  function toggleStopwatch() {
    if (swRunning) {
      swElapsedMs += Date.now() - swStartTs;
      swRunning = false;
      clearInterval(swInterval);
    } else {
      swStartTs = Date.now();
      swRunning = true;
      swInterval = setInterval(updateClockDom, 50);
    }
    window.FiddyApp.haptic('tap');
    render();
  }

  function lapStopwatch() {
    if (!swRunning && swElapsedMs === 0) return;
    const current = swRunning ? swElapsedMs + (Date.now() - swStartTs) : swElapsedMs;
    swLaps.unshift({ idx: swLaps.length + 1, split: fmtMs(current) });
    window.FiddyApp.haptic('tick');
    render();
  }

  function resetStopwatch() {
    clearInterval(swInterval);
    swRunning = false;
    swElapsedMs = 0;
    swLaps = [];
    window.FiddyApp.haptic('tick');
    render();
  }

  function saveStopwatchSession() {
    const totalMs = swRunning ? swElapsedMs + (Date.now() - swStartTs) : swElapsedMs;
    const mins = Math.max(1, Math.round(totalMs / 60000));
    const typeSel = document.getElementById('live-timer-activity-type');
    const type = typeSel ? typeSel.value : 'Running';
    window.FiddyStore.addWorkout({
      type,
      durationMin: mins,
      intensity: 'High',
      notes: swLaps.length ? `Timed session (${swLaps.length} laps, ${fmtMs(totalMs)})` : `Live stopwatch (${fmtMs(totalMs)})`
    });
    resetStopwatch();
    window.FiddyApp.haptic('confirm');
    window.FiddyApp.toast(`Logged ${mins}m ${type} & raised hydration target`, { undoable: true });
  }

  // HIIT controls
  function toggleHiit() {
    if (hiitRunning) {
      hiitRunning = false;
      clearInterval(hiitInterval);
    } else {
      const wIn = document.getElementById('hiit-in-work');
      const rIn = document.getElementById('hiit-in-rest');
      const cIn = document.getElementById('hiit-in-rounds');
      if (hiitTotalElapsedSec === 0) {
        hiitWorkSec = Math.max(5, Number(wIn ? wIn.value : 40) || 40);
        hiitRestSec = Math.max(5, Number(rIn ? rIn.value : 20) || 20);
        hiitRounds = Math.max(1, Number(cIn ? cIn.value : 6) || 6);
        hiitRemaining = hiitWorkSec;
        hiitCurrentRound = 1;
        hiitPhase = 'work';
      }
      hiitRunning = true;
      hiitInterval = setInterval(() => {
        hiitRemaining--;
        hiitTotalElapsedSec++;
        if (hiitRemaining <= 0) {
          window.FiddyApp.haptic(30);
          if (hiitPhase === 'work') {
            if (hiitCurrentRound >= hiitRounds) {
              finishHiit();
              return;
            }
            hiitPhase = 'rest';
            hiitRemaining = hiitRestSec;
          } else {
            hiitCurrentRound++;
            hiitPhase = 'work';
            hiitRemaining = hiitWorkSec;
          }
          render();
        } else {
          updateClockDom();
        }
      }, 1000);
    }
    render();
  }

  function finishHiit() {
    clearInterval(hiitInterval);
    hiitRunning = false;
    const mins = Math.max(1, Math.round(hiitTotalElapsedSec / 60));
    window.FiddyStore.addWorkout({
      type: 'HIIT / Intervals',
      durationMin: mins,
      intensity: 'High',
      notes: `${hiitRounds} rounds (${hiitWorkSec}s work / ${hiitRestSec}s rest)`
    });
    hiitTotalElapsedSec = 0;
    hiitCurrentRound = 1;
    hiitPhase = 'work';
    hiitRemaining = hiitWorkSec;
    window.FiddyApp.toast(`HIIT Complete! Logged ${mins} min`);
    render();
  }

  function resetHiit() {
    clearInterval(hiitInterval);
    hiitRunning = false;
    hiitTotalElapsedSec = 0;
    hiitCurrentRound = 1;
    hiitPhase = 'work';
    hiitRemaining = hiitWorkSec;
    render();
  }

  // Pomodoro controls
  function setPomoPreset(mins) {
    clearInterval(pomoInterval);
    pomoRunning = false;
    pomoWorkMin = mins;
    pomoRemainingSec = mins * 60;
    render();
  }

  function togglePomo() {
    const subjEl = document.getElementById('pomo-subject-in');
    if (subjEl && subjEl.value.trim()) pomoSubject = subjEl.value.trim();

    if (pomoRunning) {
      pomoRunning = false;
      clearInterval(pomoInterval);
    } else {
      pomoRunning = true;
      pomoInterval = setInterval(() => {
        pomoRemainingSec--;
        if (pomoRemainingSec <= 0) {
          clearInterval(pomoInterval);
          pomoRunning = false;
          window.FiddyStore.addStudyBlock({
            subject: pomoSubject,
            durationMin: pomoWorkMin,
            notes: `Completed ${pomoWorkMin}m Pomodoro block`
          });
          pomoRemainingSec = pomoWorkMin * 60;
          window.FiddyApp.haptic(40);
          window.FiddyApp.toast(`Focus block logged (${pomoWorkMin}m ${pomoSubject})`);
          render();
        } else {
          updateClockDom();
        }
      }, 1000);
    }
    render();
  }

  function resetPomo() {
    clearInterval(pomoInterval);
    pomoRunning = false;
    pomoRemainingSec = pomoWorkMin * 60;
    render();
  }

  function submitWorkout(e) {
    e.preventDefault();
    const durationMin = Number(document.getElementById('wk-dur').value) || 30;
    const intensity = document.getElementById('wk-int').value || 'Medium';
    const distanceKm = document.getElementById('wk-dist') ? Number(document.getElementById('wk-dist').value) || 0 : 0;
    const reps = document.getElementById('wk-reps') ? Number(document.getElementById('wk-reps').value) || 0 : 0;
    const caloriesBurned = document.getElementById('wk-cals').value;
    const notes = document.getElementById('wk-notes').value.trim();

    window.FiddyStore.addWorkout({
      type: activeDomain,
      durationMin,
      intensity,
      distanceKm,
      reps,
      caloriesBurned,
      notes
    });
    e.target.reset();
    window.FiddyApp.haptic('confirm');
    window.FiddyApp.toast(`Logged ${activeDomain} (${durationMin}m)`, { undoable: true });
  }

  function submitStudy(e) {
    e.preventDefault();
    const subject = document.getElementById('st-subj').value.trim() || 'Deep Work';
    const durationMin = Number(document.getElementById('st-dur').value) || 45;
    const notes = document.getElementById('st-notes').value.trim();
    window.FiddyStore.addStudyBlock({ subject, durationMin, notes });
    e.target.reset();
    window.FiddyApp.haptic('confirm');
    window.FiddyApp.toast(`Logged ${durationMin}m study block`, { undoable: true });
  }

  function submitWeight(e) {
    e.preventDefault();
    const val = Number(document.getElementById('bw-input').value);
    if (!val) return;
    window.FiddyStore.setBodyweight(val);
    window.FiddyApp.haptic('confirm');
    window.FiddyApp.toast(`Bodyweight recorded: ${val} kg`, { undoable: true });
  }

  function toggleRestDay() {
    const isNowRest = window.FiddyStore.toggleRestDay();
    window.FiddyApp.haptic('tap');
    window.FiddyApp.toast(isNowRest ? 'Marked as Active Recovery / Rest Day' : 'Rest Day cleared');
  }

  function render() {
    const host = document.getElementById('view-activity');
    if (!host) return;
    const st = window.FiddyStore.getState();
    const log = window.FiddyStore.ensureDayLog(st.selectedDate);
    const summary = window.FiddyMath.computeDaySummary(log, st.targets, st.profile);

    const domains = ['Running', 'Skipping', 'Bodyweight Strength', 'Badminton / Sports'];
    const currentSwText = fmtMs(swRunning ? swElapsedMs + (Date.now() - swStartTs) : swElapsedMs);

    let timerBodyHtml = '';
    if (timerMode === 'stopwatch') {
      timerBodyHtml = `
        <div class="space-y-4">
          <div class="py-6 bg-white border border-[#E5E5E5] rounded-xl text-center">
            <div id="live-sw-digits" class="font-mono tabular-nums text-4xl sm:text-5xl font-semibold tracking-tight text-[#111111]">${currentSwText}</div>
            <div class="text-[11px] text-[#666666] font-mono mt-1">MM : SS . MS</div>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-2">
            <select id="live-timer-activity-type" class="px-2.5 py-2 text-xs bg-white border border-[#E5E5E5] rounded-lg outline-none">
              ${domains.map((d) => `<option value="${d}">${d}</option>`).join('')}
            </select>
            <button type="button" onclick="ActivityTracker.toggleSw()"
              class="px-5 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
              ${swRunning ? 'Pause' : (swElapsedMs > 0 ? 'Resume' : 'Start')}
            </button>
            <button type="button" onclick="ActivityTracker.lapSw()"
              class="px-3.5 py-2 bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#111111] text-xs font-medium rounded-lg transition">
              Lap
            </button>
            <button type="button" onclick="ActivityTracker.resetSw()"
              class="px-3.5 py-2 bg-white border border-[#E5E5E5] text-[#666666] hover:text-[#111111] text-xs font-medium rounded-lg transition">
              Reset
            </button>
          </div>
          ${(swElapsedMs > 0 || swRunning) ? `
            <button type="button" onclick="ActivityTracker.saveSw()"
              class="w-full py-2 bg-[#10B981] hover:opacity-90 text-white text-xs font-medium rounded-lg transition">
              Save Elapsed Time to Today's Activity Feed
            </button>
          ` : ''}
          ${swLaps.length > 0 ? `
            <div class="max-h-28 overflow-y-auto divide-y divide-[#E5E5E5] border border-[#E5E5E5] rounded-lg bg-white px-3">
              ${swLaps.map((l) => `
                <div class="py-1.5 flex items-center justify-between text-xs font-mono tabular-nums">
                  <span class="text-[#666666]">Lap ${l.idx}</span>
                  <span class="text-[#111111] font-medium">${l.split}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;
    } else if (timerMode === 'hiit') {
      const phaseColor = hiitPhase === 'work' ? 'text-[#10B981]' : 'text-[#F59E0B]';
      timerBodyHtml = `
        <div class="space-y-4">
          <div class="py-6 bg-white border border-[#E5E5E5] rounded-xl text-center">
            <span class="text-[11px] font-mono uppercase tracking-wider font-semibold ${phaseColor}">
              ${hiitRunning ? (hiitPhase === 'work' ? 'Work Interval' : 'Recovery Rest') : 'HIIT Ready'} · Round ${hiitCurrentRound}/${hiitRounds}
            </span>
            <div id="live-hiit-digits" class="font-mono tabular-nums text-4xl sm:text-5xl font-semibold tracking-tight text-[#111111] mt-1">${fmtSec(hiitRemaining)}</div>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <div class="p-2 bg-white border border-[#E5E5E5] rounded-lg">
              <label class="text-[10px] text-[#666666] block">Work (s)</label>
              <input type="number" id="hiit-in-work" value="${hiitWorkSec}" min="5" max="300" class="w-full text-xs font-mono tabular-nums font-semibold outline-none">
            </div>
            <div class="p-2 bg-white border border-[#E5E5E5] rounded-lg">
              <label class="text-[10px] text-[#666666] block">Rest (s)</label>
              <input type="number" id="hiit-in-rest" value="${hiitRestSec}" min="5" max="180" class="w-full text-xs font-mono tabular-nums font-semibold outline-none">
            </div>
            <div class="p-2 bg-white border border-[#E5E5E5] rounded-lg">
              <label class="text-[10px] text-[#666666] block">Rounds</label>
              <input type="number" id="hiit-in-rounds" value="${hiitRounds}" min="1" max="30" class="w-full text-xs font-mono tabular-nums font-semibold outline-none">
            </div>
          </div>
          <div class="flex items-center justify-center gap-2">
            <button type="button" onclick="ActivityTracker.toggleHiit()"
              class="px-5 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
              ${hiitRunning ? 'Pause HIIT' : 'Start Intervals'}
            </button>
            <button type="button" onclick="ActivityTracker.resetHiit()"
              class="px-3.5 py-2 bg-white border border-[#E5E5E5] text-[#666666] text-xs font-medium rounded-lg transition">
              Reset
            </button>
          </div>
        </div>
      `;
    } else {
      timerBodyHtml = `
        <div class="space-y-4">
          <div class="py-6 bg-white border border-[#E5E5E5] rounded-xl text-center">
            <span class="text-[11px] font-mono uppercase tracking-wider text-[#666666]">Deep Work Focus</span>
            <div id="live-pomo-digits" class="font-mono tabular-nums text-4xl sm:text-5xl font-semibold tracking-tight text-[#111111] mt-1">${fmtSec(pomoRemainingSec)}</div>
          </div>
          <div class="flex items-center gap-2">
            <input type="text" id="pomo-subject-in" value="${escapeHtml(pomoSubject)}" placeholder="Subject / Focus topic"
              class="flex-1 px-3 py-2 text-xs bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            <div class="flex bg-white border border-[#E5E5E5] rounded-lg p-0.5 text-[11px] font-mono">
              ${[25, 50, 90].map((m) => `
                <button type="button" onclick="ActivityTracker.setPomo(${m})"
                  class="px-2 py-1 rounded ${pomoWorkMin === m ? 'bg-[#111111] text-white' : 'text-[#666666]'}">${m}m</button>
              `).join('')}
            </div>
          </div>
          <div class="flex items-center justify-center gap-2">
            <button type="button" onclick="ActivityTracker.togglePomo()"
              class="px-5 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
              ${pomoRunning ? 'Pause Focus' : 'Start Focus'}
            </button>
            <button type="button" onclick="ActivityTracker.resetPomo()"
              class="px-3.5 py-2 bg-white border border-[#E5E5E5] text-[#666666] text-xs font-medium rounded-lg transition">
              Reset
            </button>
          </div>
        </div>
      `;
    }

    host.innerHTML = `
      <div class="space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-2 border-b border-[#E5E5E5] pb-3">
          <div>
            <h2 class="text-lg font-semibold tracking-tight text-[#111111]">Activity, Timers & PR Vault</h2>
            <p class="text-xs text-[#666666]">Strava-grade workout telemetry, live timers, deep work, and automatic personal records.</p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="ActivityTracker.toggleRest()"
              class="px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition flex items-center gap-1.5 ${
                summary.isRestDay ? 'bg-[#10B981] text-white border-[#10B981]' : 'bg-white text-[#666666] border-[#E5E5E5] hover:border-[#111111] hover:text-[#111111]'
              }">
              <i data-lucide="heart-pulse" class="w-3.5 h-3.5"></i>
              <span>${summary.isRestDay ? 'Rest Day Active' : 'Planned Rest Day'}</span>
            </button>
            <span class="text-[11px] font-mono tabular-nums text-[#666666]">${st.selectedDate}</span>
          </div>
        </div>

        <!-- Top Telemetry Strip -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="editorial-card p-4">
            <span class="text-[11px] text-[#666666] block">Active Time</span>
            <span class="font-mono tabular-nums text-2xl font-semibold text-[#111111] mt-1 block">${summary.workoutMin} <span class="text-xs font-normal text-[#666666]">min</span></span>
          </div>
          <div class="editorial-card p-4">
            <span class="text-[11px] text-[#666666] block">Active Burn</span>
            <span class="font-mono tabular-nums text-2xl font-semibold text-[#10B981] mt-1 block">+${summary.activeBurn} <span class="text-xs font-normal text-[#666666]">kcal</span></span>
          </div>
          <div class="editorial-card p-4">
            <span class="text-[11px] text-[#666666] block">Distance / Reps</span>
            <span class="font-mono tabular-nums text-2xl font-semibold text-[#111111] mt-1 block">${summary.runKm > 0 ? summary.runKm + ' km' : (summary.skippingReps > 0 ? summary.skippingReps + ' reps' : '0')}</span>
          </div>
          <div class="editorial-card p-4">
            <span class="text-[11px] text-[#666666] block">Deep Work</span>
            <span class="font-mono tabular-nums text-2xl font-semibold text-[#111111] mt-1 block">${(summary.studyMin / 60).toFixed(1)} <span class="text-xs font-normal text-[#666666]">hrs</span></span>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <!-- Live Session Timer -->
          <div class="lg:col-span-5 editorial-card p-5 space-y-4">
            <div class="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
              <h3 class="text-xs font-semibold text-[#111111]">Live Session Timer</h3>
              <div class="flex bg-white border border-[#E5E5E5] rounded-lg p-0.5 text-[11px]">
                ${[
                  { id: 'stopwatch', label: 'Stopwatch' },
                  { id: 'hiit', label: 'HIIT' },
                  { id: 'pomodoro', label: 'Pomodoro' }
                ].map((m) => `
                  <button type="button" onclick="ActivityTracker.setMode('${m.id}')"
                    class="px-2 py-1 rounded font-medium transition ${timerMode === m.id ? 'bg-[#111111] text-white' : 'text-[#666666]'}">${m.label}</button>
                `).join('')}
              </div>
            </div>
            ${timerBodyHtml}
          </div>

          <!-- Multi-Domain Workout Logger -->
          <div class="lg:col-span-7 editorial-card p-5 space-y-4">
            <div class="border-b border-[#E5E5E5] pb-2.5 flex items-center justify-between">
              <h3 class="text-xs font-semibold text-[#111111]">Log Workout Session</h3>
              <span class="text-[11px] text-[#666666]">Auto MET calorie burn</span>
            </div>

            <div class="flex flex-wrap gap-1.5">
              ${domains.map((d) => `
                <button type="button" onclick="ActivityTracker.setDomain('${d}')"
                  class="px-3 py-1.5 text-xs font-medium rounded-lg border transition ${activeDomain === d ? 'bg-[#111111] text-white border-[#111111]' : 'bg-white text-[#666666] border-[#E5E5E5] hover:text-[#111111]'}">
                  ${d}
                </button>
              `).join('')}
            </div>

            <form onsubmit="ActivityTracker.submitWorkout(event)" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label class="text-[11px] text-[#666666] block mb-1">Duration (min)</label>
                <input type="number" id="wk-dur" required min="1" max="600" value="40"
                  class="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
              </div>
              <div>
                <label class="text-[11px] text-[#666666] block mb-1">Intensity</label>
                <select id="wk-int" class="w-full px-2.5 py-2 text-xs bg-white border border-[#E5E5E5] rounded-lg outline-none">
                  <option value="Medium">Medium</option>
                  <option value="High" selected>High</option>
                  <option value="Low">Recovery</option>
                </select>
              </div>
              ${activeDomain === 'Running' ? `
                <div>
                  <label class="text-[11px] text-[#666666] block mb-1">Distance (km)</label>
                  <input type="number" id="wk-dist" step="0.1" min="0" placeholder="5.0"
                    class="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] rounded-lg outline-none">
                </div>
              ` : activeDomain === 'Skipping' ? `
                <div>
                  <label class="text-[11px] text-[#666666] block mb-1">Skipping Reps</label>
                  <input type="number" id="wk-reps" min="0" placeholder="1000"
                    class="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] rounded-lg outline-none">
                </div>
              ` : `
                <div>
                  <label class="text-[11px] text-[#666666] block mb-1">Sets / Reps</label>
                  <input type="number" id="wk-reps" min="0" placeholder="60"
                    class="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] rounded-lg outline-none">
                </div>
              `}
              <div>
                <label class="text-[11px] text-[#666666] block mb-1">Burn kcal (auto)</label>
                <input type="number" id="wk-cals" min="0" placeholder="Auto MET"
                  class="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] rounded-lg outline-none">
              </div>
              <div class="col-span-2 sm:col-span-3">
                <input type="text" id="wk-notes" placeholder="Notes: splits, badminton score, pull-ups/push-ups breakdown..."
                  class="w-full px-3 py-2 text-xs bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
              </div>
              <button type="submit" class="px-4 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
                Log Activity
              </button>
            </form>

            <!-- Study Block & Bodyweight Quick Row -->
            <div class="pt-4 mt-2 border-t border-[#E5E5E5] grid grid-cols-1 sm:grid-cols-12 gap-3">
              <form onsubmit="ActivityTracker.submitStudy(event)" class="sm:col-span-8 flex flex-wrap gap-2 items-end">
                <div class="flex-1 min-w-[130px]">
                  <label class="text-[11px] text-[#666666] block mb-1">Deep Work / Study Subject</label>
                  <input type="text" id="st-subj" required placeholder="Algorithms, Reading, System Design"
                    class="w-full px-3 py-2 text-xs bg-white border border-[#E5E5E5] rounded-lg outline-none">
                </div>
                <div class="w-20">
                  <label class="text-[11px] text-[#666666] block mb-1">Min</label>
                  <input type="number" id="st-dur" required value="50" min="5" max="600"
                    class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] rounded-lg outline-none">
                </div>
                <input type="hidden" id="st-notes" value="">
                <button type="submit" class="px-3.5 py-2 bg-white border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white text-xs font-medium rounded-lg transition">
                  + Study
                </button>
              </form>
              <form onsubmit="ActivityTracker.submitWeight(event)" class="sm:col-span-4 flex gap-2 items-end">
                <div class="flex-1">
                  <label class="text-[11px] text-[#666666] block mb-1">Bodyweight (kg)</label>
                  <input type="number" id="bw-input" step="0.1" min="25" max="250"
                    value="${log.bodyweightKg || st.profile.weightKg || ''}"
                    class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-[#E5E5E5] rounded-lg outline-none">
                </div>
                <button type="submit" class="px-3 py-2 bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#111111] text-xs font-medium rounded-lg transition">
                  Save
                </button>
              </form>
            </div>
          </div>
        </div>

        <!-- Daily Activity & Deep Work Feed -->
        <div class="editorial-card p-5 space-y-3">
          <div class="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
            <h3 class="text-xs font-semibold text-[#111111]">Session Feed (${log.workouts.length + log.studyBlocks.length})</h3>
            <span class="text-xs font-mono tabular-nums text-[#666666]">+${summary.activeBurn} kcal burned</span>
          </div>
          ${(log.workouts.length === 0 && log.studyBlocks.length === 0)
            ? `<p class="text-xs text-[#666666] py-6 text-center">No sessions logged for ${st.selectedDate}. Start the live timer or log a session above.</p>`
            : `<div class="divide-y divide-[#E5E5E5]">
                ${log.workouts.map((w) => {
                  const pace = w.distanceKm > 0 ? window.FiddyMath.formatPace(w.durationMin, w.distanceKm) : '';
                  const meta = [
                    `${w.durationMin} min`,
                    w.distanceKm > 0 ? `${w.distanceKm} km (${pace})` : '',
                    w.reps > 0 ? `${w.reps} reps` : '',
                    `${w.intensity} effort`
                  ].filter(Boolean).join(' · ');
                  return `
                    <div class="py-3 flex items-center justify-between gap-3">
                      <div class="min-w-0">
                        <div class="flex items-center gap-2">
                          <span class="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>
                          <span class="text-xs font-medium text-[#111111]">${escapeHtml(w.type)}</span>
                        </div>
                        <div class="text-[11px] text-[#666666] font-mono tabular-nums mt-0.5">${meta}</div>
                        ${w.notes ? `<div class="text-[11px] text-[#666666] mt-0.5">${escapeHtml(w.notes)}</div>` : ''}
                      </div>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <span class="font-mono tabular-nums text-xs font-semibold text-[#10B981]">+${w.caloriesBurned} kcal</span>
                        <button type="button" onclick="ShareCardModal.openWorkout('${w.id}')" title="Share Workout PNG Card"
                          class="px-2 py-1 text-[10px] font-medium bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#111111] rounded-md transition flex items-center gap-1">
                          <i data-lucide="share-2" class="w-3 h-3"></i>
                          <span class="hidden sm:inline">Share Card</span>
                        </button>
                        <button type="button" onclick="FiddyStore.deleteWorkout('${w.id}')" class="p-1 text-[#666666] hover:text-[#EF4444]">
                          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                      </div>
                    </div>
                  `;
                }).join('')}
                ${log.studyBlocks.map((b) => `
                  <div class="py-3 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <span class="w-1.5 h-1.5 rounded-full bg-[#111111]"></span>
                        <span class="text-xs font-medium text-[#111111]">${escapeHtml(b.subject)}</span>
                        <span class="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E5E5E5] text-[#666666]">Deep Work</span>
                      </div>
                      ${b.notes ? `<div class="text-[11px] text-[#666666] mt-0.5">${escapeHtml(b.notes)}</div>` : ''}
                    </div>
                    <div class="flex items-center gap-2.5 shrink-0">
                      <span class="font-mono tabular-nums text-xs font-semibold text-[#111111]">${b.durationMin} min</span>
                      <button type="button" onclick="FiddyStore.deleteStudyBlock('${b.id}')" class="p-1 text-[#666666] hover:text-[#EF4444]">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                  </div>
                `).join('')}
              </div>`
          }
        </div>

        <!-- Personal Records (PR) Vault -->
        ${window.PRVault.renderHtml(st)}
      </div>
    `;

    if (window.lucide) window.lucide.createIcons();
  }

  return {
    render,
    setMode: (m) => { timerMode = m; window.FiddyApp.haptic('tick'); render(); },
    setDomain: (d) => { activeDomain = d; window.FiddyApp.haptic('tick'); render(); },
    toggleSw: toggleStopwatch,
    lapSw: lapStopwatch,
    resetSw: resetStopwatch,
    saveSw: saveStopwatchSession,
    toggleHiit,
    resetHiit,
    setPomo: setPomoPreset,
    togglePomo,
    resetPomo,
    submitWorkout,
    submitStudy,
    submitWeight,
    toggleRest: toggleRestDay
  };
})();
