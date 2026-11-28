/**
 * AnalyticsDashboard Component
 * - Full-width Yearly/Monthly Consistency Heatmap
 * - Study vs. Fitness Balance Card
 * - 2-Column Chart.js Grid:
 *   1. Hours per Subject (color-coded by subject accent tag)
 *   2. 7D / 30D Calorie Intake vs. TDEE + Active Burn
 *   3. Daily Protein & Macro Distribution Ring
 *   4. Bodyweight Trendline with 7-Day Moving Average Overlay
 *   5. Workout & Deep Work Volume Trends
 * - Sunday Executive Report (1-Page Printable PDF Export with Study vs Fitness Balance & Subject Breakdown)
 */
window.AnalyticsDashboard = (function () {
  let rangeDays = 7; // 7 | 30
  let calChart = null;
  let macroChart = null;
  let weightChart = null;
  let volumeChart = null;
  let subjectChart = null;

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function buildDateWindow(count) {
    const out = [];
    const today = window.FiddyStore.parseDate(window.FiddyStore.todayStr());
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      out.push(d);
    }
    return out;
  }

  function destroyCharts() {
    if (calChart) { calChart.destroy(); calChart = null; }
    if (macroChart) { macroChart.destroy(); macroChart = null; }
    if (weightChart) { weightChart.destroy(); weightChart = null; }
    if (volumeChart) { volumeChart.destroy(); volumeChart = null; }
    if (subjectChart) { subjectChart.destroy(); subjectChart = null; }
  }

  function openExecutiveReport() {
    const modal = document.getElementById('executive-report-modal');
    const body = document.getElementById('executive-report-body');
    if (!modal || !body) return;

    const st = window.FiddyStore.getState();
    const rep = window.FiddyMath.computeWeeklyReport(st);
    const streakMeta = window.FiddyStore.getStreakMeta();
    const bal = rep.studyFitnessBalance;

    body.innerHTML = `
      <div id="printable-executive-sheet" class="space-y-4 text-[#111111]">
        <div class="flex items-start justify-between border-b border-[#E5E5E5] pb-3">
          <div>
            <div class="text-[10px] font-mono uppercase tracking-[0.2em] text-[#10B981]">FIDDY · SUNDAY EXECUTIVE REPORT</div>
            <h3 class="text-lg font-bold tracking-tight mt-0.5">Weekly Performance & Study Review</h3>
            <p class="text-[11px] font-mono text-[#666666]">${rep.startDate} → ${rep.endDate} · ${window.FiddyMath.GOAL_CONFIGS[st.profile.goal]?.label || 'Performance'}</p>
          </div>
          <div class="text-right font-mono tabular-nums">
            <div class="text-xs font-semibold">${streakMeta.currentStreak}d Streak</div>
            <div class="text-[10px] text-[#666666]">Avg Adherence ${rep.avgAdherence}%</div>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono tabular-nums">
          <div class="p-3 bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg">
            <span class="text-[10px] text-[#666666] block font-sans">Study Hours (7D)</span>
            <strong class="text-lg">${rep.deepWorkHours}h</strong>
            <span class="text-[10px] text-[#3B82F6] block">${bal.studyPct}% of goal</span>
          </div>
          <div class="p-3 bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg">
            <span class="text-[10px] text-[#666666] block font-sans">Total Workout</span>
            <strong class="text-lg">${rep.totalWorkoutMin}m</strong>
            <span class="text-[10px] text-[#10B981] block">+${rep.totalActiveBurn} kcal (${bal.fitnessPct}%)</span>
          </div>
          <div class="p-3 bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg">
            <span class="text-[10px] text-[#666666] block font-sans">Avg Daily Protein</span>
            <strong class="text-lg">${rep.avgProtein}g</strong>
            <span class="text-[10px] text-[#666666] block">Target ${st.targets.protein_g}g</span>
          </div>
          <div class="p-3 bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg">
            <span class="text-[10px] text-[#666666] block font-sans">Study vs. Fitness</span>
            <strong class="text-sm leading-tight block mt-1">${escapeHtml(bal.label)}</strong>
            <span class="text-[10px] text-[#666666] block">Balance ${bal.balanceScore}%</span>
          </div>
        </div>

        <!-- Hours per Subject Breakdown (7D) -->
        <div class="p-3 bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg space-y-2">
          <div class="flex items-center justify-between text-[11px]">
            <span class="font-semibold text-[#111111]">Hours per Subject (Last 7 Days)</span>
            <span class="font-mono text-[#666666]">Calorie Adherence: ${rep.calAdherencePct}% (${rep.avgCalories} kcal/d)</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums text-[11px]">
            ${rep.subjectBreakdown.slice(0, 4).map((s) => `
              <div class="px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded flex items-center justify-between gap-1.5">
                <span class="font-sans truncate text-[#111111] flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full shrink-0" style="background-color:${s.color};"></span>
                  <span class="truncate">${escapeHtml(s.name)}</span>
                </span>
                <strong class="shrink-0">${s.hours}h</strong>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="border border-[#E5E5E5] rounded-lg overflow-hidden">
          <table class="w-full text-left border-collapse text-[11px] font-mono tabular-nums">
            <thead>
              <tr class="bg-[#F9F9F8] border-b border-[#E5E5E5] text-[#666666]">
                <th class="py-2 px-3 font-medium">Day</th>
                <th class="py-2 px-2 font-medium">Study</th>
                <th class="py-2 px-2 font-medium">Workout</th>
                <th class="py-2 px-2 font-medium">Calories</th>
                <th class="py-2 px-2 font-medium">Protein</th>
                <th class="py-2 px-3 font-medium text-right">Score</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#E5E5E5]">
              ${rep.rows.map((r) => `
                <tr>
                  <td class="py-1.5 px-3 font-sans font-medium">${r.label}${r.sum.isRestDay ? ' (Rest)' : ''}</td>
                  <td class="py-1.5 px-2">${(r.sum.studyMin / 60).toFixed(1)}h</td>
                  <td class="py-1.5 px-2">${r.sum.workoutMin}m</td>
                  <td class="py-1.5 px-2">${r.sum.caloriesIn}</td>
                  <td class="py-1.5 px-2">${r.sum.proteinIn}g</td>
                  <td class="py-1.5 px-3 text-right font-semibold ${r.sum.adherenceScore >= 80 ? 'text-[#10B981]' : ''}">${r.sum.adherenceScore}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="flex flex-wrap items-center justify-between text-[11px] text-[#666666] pt-1 font-mono">
          <span>Weight Delta (7D): ${rep.weightDelta !== null ? (rep.weightDelta > 0 ? `+${rep.weightDelta}` : rep.weightDelta) + ' kg' : 'Insufficient logs'} · Water ${rep.avgWaterL}L/d · Rest Days: ${rep.restDays}</span>
          <span>100% Local On-Device Report</span>
        </div>
      </div>
    `;

    modal.classList.add('open');
    window.FiddyApp.haptic('tap');
  }

  function closeExecutiveReport() {
    const modal = document.getElementById('executive-report-modal');
    if (modal) modal.classList.remove('open');
  }

  function printExecutivePdf() {
    window.FiddyApp.haptic('confirm');
    const title = `FIDDY_Sunday_Report_${window.FiddyStore.todayStr()}`;
    if (window.Android && typeof window.Android.printReport === 'function') {
      window.Android.printReport(title);
      return;
    }
    window.print();
  }

  function render() {
    const host = document.getElementById('view-analytics');
    if (!host) return;
    const st = window.FiddyStore.getState();
    const todayLog = window.FiddyStore.ensureDayLog(st.selectedDate);
    const todaySum = window.FiddyMath.computeDaySummary(todayLog, st.targets, st.profile);
    const balance = window.FiddyMath.computeStudyFitnessBalance(st, rangeDays);
    const subjHours = window.FiddyMath.computeSubjectHours(st, rangeDays);
    const totalSubjH = Math.round(subjHours.reduce((s, x) => s + x.hours, 0) * 10) / 10;

    host.innerHTML = `
      <div class="space-y-6">
        <div class="flex flex-wrap items-end justify-between gap-3 border-b border-[#E5E5E5] pb-3">
          <div>
            <h2 class="text-lg font-semibold tracking-tight text-[#111111]">Performance & Study Analytics</h2>
            <p class="text-xs text-[#666666]">Consistency heatmap, hours per subject, Study vs. Fitness balance, and executive PDF reviews.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="AnalyticsDashboard.openReport()"
              class="px-3 py-1.5 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg flex items-center gap-1.5 transition">
              <i data-lucide="file-text" class="w-3.5 h-3.5"></i>
              <span>Sunday Executive Report</span>
            </button>
            <div class="flex bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg p-0.5 text-xs">
              <button type="button" onclick="AnalyticsDashboard.setRange(7)"
                class="px-3 py-1 rounded-md font-medium font-mono tabular-nums ${rangeDays === 7 ? 'bg-[#111111] text-white' : 'text-[#666666]'}">7D</button>
              <button type="button" onclick="AnalyticsDashboard.setRange(30)"
                class="px-3 py-1 rounded-md font-medium font-mono tabular-nums ${rangeDays === 30 ? 'bg-[#111111] text-white' : 'text-[#666666]'}">30D</button>
            </div>
          </div>
        </div>

        <!-- Full-Width Consistency Heatmap -->
        <div id="consistency-heatmap-host"></div>

        <!-- Study vs. Fitness Balance Executive Card -->
        <div class="editorial-card p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-[10px] font-mono uppercase tracking-[0.16em] text-[#10B981]">DUAL-TRACK TELEMETRY (${rangeDays}D)</span>
              <h3 class="text-sm font-semibold text-[#111111]">Study vs. Fitness Balance</h3>
            </div>
            <div class="flex items-center gap-2 font-mono tabular-nums text-xs">
              <span class="px-2.5 py-1 rounded-md bg-white border border-[#E5E5E5] text-[#111111] font-semibold">${escapeHtml(balance.label)}</span>
              <span class="px-2.5 py-1 rounded-md bg-[#111111] text-white font-semibold">Index ${balance.balanceScore}%</span>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-medium text-[#111111]">Study Goal Attainment</span>
                <span class="font-mono tabular-nums text-[#3B82F6] font-semibold">${balance.totalStudyHours}h (${balance.studyPct}%)</span>
              </div>
              <div class="h-2 w-full rounded-full bg-[#ECECEB] overflow-hidden">
                <div class="h-full rounded-full bg-[#3B82F6] transition-all duration-300" style="width:${balance.studyPct}%"></div>
              </div>
            </div>
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-medium text-[#111111]">Fitness Goal Attainment</span>
                <span class="font-mono tabular-nums text-[#10B981] font-semibold">${balance.totalWorkoutMin}m (${balance.fitnessPct}%)</span>
              </div>
              <div class="h-2 w-full rounded-full bg-[#ECECEB] overflow-hidden">
                <div class="h-full rounded-full bg-[#10B981] transition-all duration-300" style="width:${balance.fitnessPct}%"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 2-Column Chart.js Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <!-- Chart 0: Hours per Subject -->
          <div class="editorial-card p-5 space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-xs font-semibold text-[#111111]">Hours per Subject (${rangeDays}D)</h3>
                <p class="text-[11px] text-[#666666]">Focused study hours grouped by subject tag</p>
              </div>
              <span class="font-mono tabular-nums text-[11px] font-semibold text-[#111111]">${totalSubjH}h total</span>
            </div>
            <div class="relative h-60 w-full">
              <canvas id="chart-subject-hours"></canvas>
            </div>
          </div>

          <!-- Chart 1: Workout & Deep Work Volume Trends -->
          <div class="editorial-card p-5 space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-xs font-semibold text-[#111111]">Study vs. Workout Daily Volume (${rangeDays}D)</h3>
                <p class="text-[11px] text-[#666666]">Focused study minutes vs. active training minutes</p>
              </div>
              <span class="font-mono tabular-nums text-[11px] text-[#666666]">Min / day</span>
            </div>
            <div class="relative h-60 w-full">
              <canvas id="chart-volume-dual"></canvas>
            </div>
          </div>

          <!-- Chart 2: Calorie Intake vs TDEE Burn -->
          <div class="editorial-card p-5 space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-xs font-semibold text-[#111111]">Calorie Intake vs. TDEE + Active Burn</h3>
                <p class="text-[11px] text-[#666666]">Last ${rangeDays} days · Baseline ${st.targets.tdee} kcal + workouts</p>
              </div>
              <span class="font-mono tabular-nums text-[11px] text-[#666666]">Goal ${st.targets.calories}</span>
            </div>
            <div class="relative h-60 w-full">
              <canvas id="chart-cal-vs-burn"></canvas>
            </div>
          </div>

          <!-- Chart 3: Bodyweight Trendline + 7-Day Moving Average -->
          <div class="editorial-card p-5 space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-xs font-semibold text-[#111111]">Bodyweight & 7-Day Moving Average (${rangeDays}D)</h3>
                <p class="text-[11px] text-[#666666]">Smooths daily water/sodium weight fluctuations</p>
              </div>
              <span class="font-mono tabular-nums text-[11px] text-[#666666]">Goal ${st.profile.targetWeightKg} kg</span>
            </div>
            <div class="relative h-60 w-full">
              <canvas id="chart-weight-ma"></canvas>
            </div>
          </div>

          <!-- Chart 4: Daily Protein & Macro Distribution -->
          <div class="lg:col-span-2 editorial-card p-5 space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-xs font-semibold text-[#111111]">Macro Split (${st.selectedDate})</h3>
                <p class="text-[11px] text-[#666666]">Protein, carbohydrates, and fats distribution</p>
              </div>
              <span class="font-mono tabular-nums text-[11px] text-[#666666]">${todaySum.caloriesIn} kcal</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div class="sm:col-span-5 relative h-44 w-full flex items-center justify-center">
                <canvas id="chart-macro-ring"></canvas>
              </div>
              <div class="sm:col-span-7 grid grid-cols-3 gap-2 text-center font-mono tabular-nums text-xs">
                <div class="p-3 bg-white border border-[#E5E5E5] rounded-lg"><span class="text-[#10B981] font-semibold block">Protein</span><strong class="text-base">${todaySum.proteinIn}g</strong></div>
                <div class="p-3 bg-white border border-[#E5E5E5] rounded-lg"><span class="text-[#111111] font-semibold block">Carbs</span><strong class="text-base">${todaySum.carbsIn}g</strong></div>
                <div class="p-3 bg-white border border-[#E5E5E5] rounded-lg"><span class="text-[#F59E0B] font-semibold block">Fats</span><strong class="text-base">${todaySum.fatIn}g</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    window.ConsistencyHeatmap.render();
    drawCharts(st, todaySum, subjHours);
    if (window.lucide) window.lucide.createIcons();
  }

  function drawCharts(st, todaySum, subjHours) {
    if (typeof Chart === 'undefined') return;
    destroyCharts();

    const days = buildDateWindow(rangeDays);
    const labels = days.map((d) =>
      rangeDays === 7
        ? d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
        : `${d.getMonth() + 1}/${d.getDate()}`
    );

    const intakeArr = [];
    const totalBurnArr = [];
    const workoutMinArr = [];
    const studyMinArr = [];
    const weightArr = [];

    days.forEach((d) => {
      const key = window.FiddyStore.formatDate(d);
      const sum = window.FiddyMath.computeDaySummary(st.dailyLogs[key], st.targets, st.profile);
      intakeArr.push(sum.caloriesIn);
      totalBurnArr.push((st.targets.tdee || 2200) + sum.activeBurn);
      workoutMinArr.push(sum.workoutMin);
      studyMinArr.push(sum.studyMin);
      weightArr.push(sum.bodyweightKg !== null ? sum.bodyweightKg : null);
    });

    const weightMA7 = window.FiddyMath.computeMovingAverage(weightArr, 7);

    const isDark = document.documentElement.classList.contains('dark');
    const inkPrimary = isDark ? '#F5F5F5' : '#111111';
    const inkMuted = isDark ? '#999999' : '#666666';
    const gridColor = isDark ? '#222222' : '#EFEFED';
    const emptyBar = isDark ? '#222222' : '#E5E5E5';
    const cardBg = isDark ? '#0A0A0A' : '#F9F9F8';
    const monoTick = { family: 'JetBrains Mono, monospace', size: 10 };

    // 0. Hours per Subject Chart
    const subjCtx = document.getElementById('chart-subject-hours');
    if (subjCtx) {
      subjectChart = new Chart(subjCtx, {
        type: 'bar',
        data: {
          labels: subjHours.map((s) => s.name),
          datasets: [{
            label: 'Hours Studied',
            data: subjHours.map((s) => s.hours),
            backgroundColor: subjHours.map((s) => s.color || '#3B82F6'),
            borderRadius: 5,
            maxBarThickness: 28
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: { beginAtZero: true, grid: { color: gridColor }, ticks: { font: monoTick, color: inkMuted } },
            y: { grid: { display: false }, ticks: { font: { family: 'Inter, sans-serif', size: 11 }, color: inkPrimary } }
          },
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (ctx) => ` ${ctx.raw} hrs` } }
          }
        }
      });
    }

    // 1. Calorie Intake vs Total Burn
    const calCtx = document.getElementById('chart-cal-vs-burn');
    if (calCtx) {
      calChart = new Chart(calCtx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              type: 'bar',
              label: 'Calories Ingested',
              data: intakeArr,
              backgroundColor: intakeArr.map((v) =>
                v === 0 ? emptyBar : v > st.targets.calories * 1.08 ? '#EF4444' : inkPrimary
              ),
              borderRadius: 4,
              maxBarThickness: 26
            },
            {
              type: 'line',
              label: 'Total Burn (TDEE + Active)',
              data: totalBurnArr,
              borderColor: '#10B981',
              borderWidth: 2,
              borderDash: [4, 4],
              pointRadius: rangeDays === 7 ? 3 : 0,
              pointBackgroundColor: '#10B981',
              tension: 0.25,
              fill: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, grid: { color: gridColor }, ticks: { font: monoTick, color: inkMuted } },
            x: { grid: { display: false }, ticks: { font: monoTick, color: inkMuted, maxTicksLimit: 10 } }
          },
          plugins: {
            legend: { position: 'top', labels: { color: inkMuted, boxWidth: 8, usePointStyle: true, font: { family: 'Inter, sans-serif', size: 11 } } }
          }
        }
      });
    }

    // 2. Macro Distribution Ring
    const macroCtx = document.getElementById('chart-macro-ring');
    if (macroCtx) {
      const hasMacros = (todaySum.proteinIn + todaySum.carbsIn + todaySum.fatIn) > 0;
      macroChart = new Chart(macroCtx, {
        type: 'doughnut',
        data: {
          labels: ['Protein (g)', 'Carbs (g)', 'Fats (g)'],
          datasets: [{
            data: hasMacros ? [todaySum.proteinIn, todaySum.carbsIn, todaySum.fatIn] : [1],
            backgroundColor: hasMacros ? ['#10B981', inkPrimary, '#F59E0B'] : [emptyBar],
            borderWidth: 2,
            borderColor: cardBg
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '72%',
          plugins: {
            legend: { display: false },
            tooltip: {
              enabled: hasMacros,
              callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.raw}g` }
            }
          }
        }
      });
    }

    // 3. Bodyweight + 7-Day Moving Average
    const wtCtx = document.getElementById('chart-weight-ma');
    if (wtCtx) {
      weightChart = new Chart(wtCtx, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Daily Weight (kg)',
              data: weightArr,
              borderColor: inkMuted,
              backgroundColor: inkMuted,
              borderWidth: 1.5,
              pointRadius: 3.5,
              spanGaps: true,
              tension: 0.2
            },
            {
              label: '7-Day Moving Avg',
              data: weightMA7,
              borderColor: '#10B981',
              backgroundColor: '#10B981',
              borderWidth: 2.5,
              pointRadius: 0,
              spanGaps: true,
              tension: 0.35
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { grid: { color: gridColor }, ticks: { font: monoTick, color: inkMuted } },
            x: { grid: { display: false }, ticks: { font: monoTick, color: inkMuted, maxTicksLimit: 10 } }
          },
          plugins: {
            legend: { position: 'top', labels: { color: inkMuted, boxWidth: 8, usePointStyle: true, font: { family: 'Inter, sans-serif', size: 11 } } }
          }
        }
      });
    }

    // 4. Workout & Study Volume Trends
    const volCtx = document.getElementById('chart-volume-dual');
    if (volCtx) {
      volumeChart = new Chart(volCtx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Study (min)',
              data: studyMinArr,
              backgroundColor: '#3B82F6',
              borderRadius: 4,
              maxBarThickness: 20
            },
            {
              label: 'Workout (min)',
              data: workoutMinArr,
              backgroundColor: '#10B981',
              borderRadius: 4,
              maxBarThickness: 20
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, grid: { color: gridColor }, ticks: { font: monoTick, color: inkMuted } },
            x: { grid: { display: false }, ticks: { font: monoTick, color: inkMuted, maxTicksLimit: 10 } }
          },
          plugins: {
            legend: { position: 'top', labels: { color: inkMuted, boxWidth: 8, usePointStyle: true, font: { family: 'Inter, sans-serif', size: 11 } } }
          }
        }
      });
    }
  }

  return {
    render,
    setRange: (days) => { rangeDays = days; window.FiddyApp.haptic('tick'); render(); },
    openReport: openExecutiveReport,
    closeReport: closeExecutiveReport,
    printPdf: printExecutivePdf
  };
})();
