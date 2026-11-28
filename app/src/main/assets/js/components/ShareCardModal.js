/**
 * ShareCardModal Component
 * Renders a crisp editorial black-on-white FIDDY summary card via HTML5 Canvas
 * for completed workouts or daily summaries, and exports/downloads as high-DPI PNG.
 */
window.ShareCardModal = (function () {
  let currentFilename = 'fiddy-summary.png';

  function drawEditorialCard(payload) {
    const canvas = document.getElementById('share-card-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = 800;
    const H = 960;
    canvas.width = W;
    canvas.height = H;

    // Pure white editorial surface
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Outer hairline frame
    ctx.strokeStyle = '#E5E5E5';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Top Header: Monogram + FIDDY wordmark + Date
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.roundRect(72, 76, 44, 44, 10);
    ctx.fill();

    // Stylized F inside badge
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(85, 87, 18, 5);
    ctx.fillRect(85, 87, 5, 22);
    ctx.fillRect(85, 96, 14, 5);
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(105, 108, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#111111';
    ctx.font = '700 24px Inter, -apple-system, sans-serif';
    ctx.fillText('FIDDY', 132, 106);

    ctx.fillStyle = '#666666';
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(payload.dateLabel || '', W - 72, 104);
    ctx.textAlign = 'left';

    // Hairline divider
    ctx.strokeStyle = '#E5E5E5';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(72, 146);
    ctx.lineTo(W - 72, 146);
    ctx.stroke();

    // Eyebrow & Hero Title
    ctx.fillStyle = '#10B981';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText((payload.eyebrow || 'DAILY PERFORMANCE LOG').toUpperCase(), 72, 198);

    ctx.fillStyle = '#111111';
    ctx.font = '700 44px Inter, -apple-system, sans-serif';
    ctx.fillText(payload.title || 'Today Summary', 72, 254);

    ctx.fillStyle = '#666666';
    ctx.font = '400 20px Inter, -apple-system, sans-serif';
    ctx.fillText(payload.subtitle || '', 72, 292);

    // Hero KPI Box
    ctx.fillStyle = '#F9F9F8';
    ctx.strokeStyle = '#E5E5E5';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(72, 330, W - 144, 172, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#666666';
    ctx.font = '500 16px "JetBrains Mono", monospace';
    ctx.fillText((payload.heroLabel || 'PRIMARY METRIC').toUpperCase(), 104, 376);

    ctx.fillStyle = '#111111';
    ctx.font = '700 68px "JetBrains Mono", monospace';
    ctx.fillText(payload.heroValue || '0', 104, 456);

    if (payload.heroBadge) {
      ctx.fillStyle = '#10B981';
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(payload.heroBadge, W - 104, 452);
      ctx.textAlign = 'left';
    }

    // 4-Stat Precision Grid
    const stats = payload.stats || [];
    const boxW = (W - 144 - 24) / 2;
    const boxH = 136;
    stats.slice(0, 4).forEach((s, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 72 + col * (boxW + 24);
      const y = 532 + row * (boxH + 20);

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E5E5E5';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, boxW, boxH, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#666666';
      ctx.font = '500 15px Inter, sans-serif';
      ctx.fillText(s.label, x + 24, y + 40);

      ctx.fillStyle = s.accent || '#111111';
      ctx.font = '700 34px "JetBrains Mono", monospace';
      ctx.fillText(s.value, x + 24, y + 88);

      if (s.sub) {
        ctx.fillStyle = '#666666';
        ctx.font = '400 14px "JetBrains Mono", monospace';
        ctx.fillText(s.sub, x + 24, y + 116);
      }
    });

    // Footer Signature
    ctx.strokeStyle = '#E5E5E5';
    ctx.beginPath();
    ctx.moveTo(72, H - 102);
    ctx.lineTo(W - 72, H - 102);
    ctx.stroke();

    ctx.fillStyle = '#666666';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText('100% LOCAL · ZERO NOISE · PRECISION PERFORMANCE', 72, H - 64);

    ctx.fillStyle = '#111111';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(payload.footerRight || 'FIDDY', W - 72, H - 64);
    ctx.textAlign = 'left';
  }

  function openDaily() {
    const st = window.FiddyStore.getState();
    const log = window.FiddyStore.ensureDayLog(st.selectedDate);
    const sum = window.FiddyMath.computeDaySummary(log, st.targets, st.profile);
    const streak = window.FiddyStore.calculateStreak();

    currentFilename = `fiddy-daily-${st.selectedDate}.png`;
    openModal({
      dateLabel: st.selectedDate,
      eyebrow: sum.isRestDay ? 'ACTIVE RECOVERY SUMMARY' : 'DAILY PERFORMANCE SUMMARY',
      title: `${sum.adherenceScore}% Adherence`,
      subtitle: `${window.FiddyMath.GOAL_CONFIGS[st.profile.goal]?.label || 'Performance'} · ${streak}-day consistency streak`,
      heroLabel: 'Energy & Protein',
      heroValue: `${sum.caloriesIn} kcal`,
      heroBadge: `${sum.proteinIn}g / ${st.targets.protein_g}g P`,
      stats: [
        { label: 'Active Training', value: `${sum.workoutMin}m`, sub: `+${sum.activeBurn} kcal burn`, accent: '#10B981' },
        { label: 'Hydration', value: `${(sum.waterMl / 1000).toFixed(2)}L`, sub: `Target ${(sum.waterTargetMl / 1000).toFixed(2)}L`, accent: '#111111' },
        { label: 'Deep Work', value: `${(sum.studyMin / 60).toFixed(1)}h`, sub: `${log.studyBlocks.length} focus blocks`, accent: '#111111' },
        { label: 'Macronutrients', value: `C${Math.round(sum.carbsIn)} F${Math.round(sum.fatIn)}`, sub: `Fiber ${sum.fiberIn}g`, accent: '#F59E0B' }
      ],
      footerRight: `${streak}D STREAK`
    });
  }

  function openWorkout(workoutId) {
    const st = window.FiddyStore.getState();
    const log = window.FiddyStore.ensureDayLog(st.selectedDate);
    const w = log.workouts.find((x) => x.id === workoutId);
    if (!w) return;

    currentFilename = `fiddy-${w.type.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${st.selectedDate}.png`;
    const pace = w.distanceKm > 0 ? window.FiddyMath.formatPace(w.durationMin, w.distanceKm) : '—';
    const heroValue = w.distanceKm > 0
      ? `${w.distanceKm} km`
      : (w.reps > 0 ? `${w.reps} reps` : `${w.durationMin} min`);
    const heroBadge = w.distanceKm > 0 ? pace : `+${w.caloriesBurned} kcal`;

    openModal({
      dateLabel: st.selectedDate,
      eyebrow: 'WORKOUT SESSION CARD',
      title: w.type,
      subtitle: w.notes || `${w.intensity} intensity training block logged in FIDDY`,
      heroLabel: w.distanceKm > 0 ? 'Distance & Pace' : (w.reps > 0 ? 'Session Volume' : 'Duration'),
      heroValue,
      heroBadge,
      stats: [
        { label: 'Duration', value: `${w.durationMin}m`, sub: `${w.intensity} effort`, accent: '#111111' },
        { label: 'Active Burn', value: `+${w.caloriesBurned}`, sub: 'kcal estimated (MET)', accent: '#10B981' },
        { label: w.distanceKm > 0 ? 'Avg Pace' : 'Bodyweight', value: w.distanceKm > 0 ? pace : `${st.profile.weightKg}kg`, sub: 'Telemetry', accent: '#111111' },
        { label: 'Streak', value: `${window.FiddyStore.calculateStreak()}d`, sub: 'Unbroken days', accent: '#10B981' }
      ],
      footerRight: 'WORKOUT LOG'
    });
  }

  function openModal(payload) {
    const modal = document.getElementById('share-card-modal');
    if (!modal) return;
    modal.classList.add('open');
    window.FiddyApp.haptic('tap');
    drawEditorialCard(payload);
  }

  function close() {
    const modal = document.getElementById('share-card-modal');
    if (modal) modal.classList.remove('open');
  }

  function downloadPng() {
    const canvas = document.getElementById('share-card-canvas');
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    window.FiddyApp.haptic('confirm');

    if (window.Android && typeof window.Android.savePngCard === 'function') {
      window._fiddyPngSaveCb = function (ok) {
        window.FiddyApp.toast(ok ? 'Saved PNG card to Pictures/FIDDY' : 'Could not save PNG card');
      };
      window.Android.savePngCard(dataUrl, currentFilename, 'window._fiddyPngSaveCb');
      return;
    }

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = currentFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.FiddyApp.toast(`Downloaded ${currentFilename}`);
  }

  return {
    openDaily,
    openWorkout,
    close,
    downloadPng
  };
})();
