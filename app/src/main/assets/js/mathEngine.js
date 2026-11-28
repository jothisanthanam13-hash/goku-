/**
 * FIDDY Precision Local Math, Study Analytics, Hydration, PR Vault & Briefing Engine
 * 100% deterministic, zero-latency on-device calculations.
 */
window.FiddyMath = (function () {
  const ACTIVITY_MULTIPLIERS = {
    sedentary: { value: 1.2, label: 'Sedentary', desc: 'Desk work, minimal structured exercise' },
    light: { value: 1.375, label: 'Lightly Active', desc: '1–3 light workouts / walks per week' },
    moderate: { value: 1.55, label: 'Moderately Active', desc: '3–5 training or sports days per week' },
    very: { value: 1.725, label: 'Very Active', desc: '6–7 intense workouts or sports per week' },
    athlete: { value: 1.9, label: 'Athlete', desc: 'Twice-daily training or endurance blocks' }
  };

  const GOAL_CONFIGS = {
    fat_loss: {
      id: 'fat_loss',
      label: 'Fat Loss',
      desc: 'Controlled -400 kcal deficit with high protein retention',
      kcalDelta: -400,
      proteinPerKg: 2.0,
      fatRatio: 0.25
    },
    maintenance: {
      id: 'maintenance',
      label: 'Maintenance',
      desc: 'Energy balance for body recomposition & steady output',
      kcalDelta: 0,
      proteinPerKg: 1.8,
      fatRatio: 0.27
    },
    muscle_gain: {
      id: 'muscle_gain',
      label: 'Muscle Gain',
      desc: 'Clean +300 kcal lean surplus to fuel hypertrophy',
      kcalDelta: 300,
      proteinPerKg: 2.1,
      fatRatio: 0.24
    },
    athletic: {
      id: 'athletic',
      label: 'Athletic Performance',
      desc: '+150 kcal carb-forward fuel for badminton, running & endurance',
      kcalDelta: 150,
      proteinPerKg: 1.9,
      fatRatio: 0.22
    }
  };

  const ACTIVITY_MET = {
    'Running': 9.8,
    'Skipping': 11.0,
    'Bodyweight Strength': 6.0,
    'Badminton / Sports': 7.5,
    'HIIT / Intervals': 9.5,
    'Mobility / Walk': 3.5
  };

  const HIGH_SWEAT_ACTIVITIES = new Set([
    'Running',
    'Skipping',
    'Badminton / Sports',
    'HIIT / Intervals'
  ]);

  function calculateMetabolics(profile) {
    const age = Math.max(12, Math.min(100, Number(profile.age) || 25));
    const sex = profile.sex === 'female' ? 'female' : 'male';
    const heightCm = Math.max(100, Math.min(250, Number(profile.heightCm) || 175));
    const weightKg = Math.max(30, Math.min(250, Number(profile.weightKg) || 70));
    const activityKey = ACTIVITY_MULTIPLIERS[profile.activityKey] ? profile.activityKey : 'moderate';
    const goalKey = GOAL_CONFIGS[profile.goal] ? profile.goal : 'fat_loss';

    const mult = ACTIVITY_MULTIPLIERS[activityKey].value;
    const goalCfg = GOAL_CONFIGS[goalKey];

    const bmrRaw = (10 * weightKg) + (6.25 * heightCm) - (5 * age) + (sex === 'male' ? 5 : -161);
    const bmr = Math.round(bmrRaw);
    const tdee = Math.round(bmr * mult);

    const minFloor = sex === 'male' ? 1400 : 1200;
    const targetCalories = Math.max(minFloor, Math.round(tdee + goalCfg.kcalDelta));

    const protein_g = Math.round(weightKg * goalCfg.proteinPerKg);
    const fat_g = Math.round((targetCalories * goalCfg.fatRatio) / 9);
    const remainingKcal = Math.max(0, targetCalories - (protein_g * 4) - (fat_g * 9));
    const carbs_g = Math.round(remainingKcal / 4);
    const fiber_g = Math.max(24, Math.round((targetCalories / 1000) * 14));

    return { bmr, tdee, calories: targetCalories, protein_g, carbs_g, fat_g, fiber_g };
  }

  function estimateBurnCalories(activityType, durationMin, weightKg, intensity) {
    const baseMet = ACTIVITY_MET[activityType] || 6.5;
    const intensityMult = intensity === 'High' ? 1.15 : intensity === 'Low' ? 0.8 : 1.0;
    const w = Math.max(35, Number(weightKg) || 70);
    const hours = Math.max(0, Number(durationMin) || 0) / 60;
    return Math.round(baseMet * intensityMult * w * hours);
  }

  function formatPace(durationMin, distanceKm) {
    if (!distanceKm || distanceKm <= 0 || !durationMin || durationMin <= 0) return '—';
    const paceMinPerKm = durationMin / distanceKm;
    const mins = Math.floor(paceMinPerKm);
    const secs = Math.round((paceMinPerKm - mins) * 60);
    if (secs === 60) return `${mins + 1}:00 /km`;
    return `${mins}:${String(secs).padStart(2, '0')} /km`;
  }

  function formatDurationMMSS(totalMinutes) {
    const totalSec = Math.max(0, Math.round(totalMinutes * 60));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  function computeHydrationTarget(weightKg, workouts) {
    const w = Math.max(40, Number(weightKg) || 70);
    const baseMl = Math.max(2200, Math.round((w * 35) / 50) * 50);
    let sweatBonus = 0;
    (workouts || []).forEach((wk) => {
      const mins = Number(wk.durationMin) || 0;
      const isHighSweat = HIGH_SWEAT_ACTIVITIES.has(wk.type) || wk.intensity === 'High';
      sweatBonus += mins * (isHighSweat ? 12 : 6);
    });
    sweatBonus = Math.round(sweatBonus / 50) * 50;
    return { baseMl, sweatBonusMl: sweatBonus, totalMl: baseMl + sweatBonus };
  }

  function computeDaySummary(log, targets, profile) {
    const meals = (log && log.meals) || [];
    const workouts = (log && log.workouts) || [];
    const studyBlocks = (log && log.studyBlocks) || [];
    const waterMl = Math.max(0, Number(log && log.waterMl) || 0);
    const isRestDay = Boolean(log && log.isRestDay);
    const isFrozen = Boolean(log && log.isFrozen);

    const caloriesIn = meals.reduce((s, m) => s + (Number(m.calories) || 0), 0);
    const proteinIn = Math.round(meals.reduce((s, m) => s + (Number(m.protein_g) || 0), 0) * 10) / 10;
    const carbsIn = Math.round(meals.reduce((s, m) => s + (Number(m.carbs_g) || 0), 0) * 10) / 10;
    const fatIn = Math.round(meals.reduce((s, m) => s + (Number(m.fat_g) || 0), 0) * 10) / 10;
    const fiberIn = Math.round(meals.reduce((s, m) => s + (Number(m.fiber_g) || 0), 0) * 10) / 10;
    const microsIn = window.sumMicros ? window.sumMicros(meals) : {};

    const workoutMin = workouts.reduce((s, w) => s + (Number(w.durationMin) || 0), 0);
    const activeBurn = workouts.reduce((s, w) => s + (Number(w.caloriesBurned) || 0), 0);
    const runKm = Math.round(workouts.reduce((s, w) => s + (Number(w.distanceKm) || 0), 0) * 100) / 100;
    const skippingReps = workouts.reduce((s, w) => s + (Number(w.reps) || 0), 0);
    const studyMin = studyBlocks.reduce((s, b) => s + (Number(b.durationMin) || 0), 0);

    const hydration = computeHydrationTarget((profile && profile.weightKg) || 70, workouts);

    const hasAnyLog = meals.length > 0 || workouts.length > 0 || studyBlocks.length > 0 || waterMl > 0 || Boolean(log && log.bodyweightKg) || isRestDay || isFrozen;

    let score = 0;
    if (isFrozen) {
      score = 85;
    } else if (hasAnyLog) {
      const calTarget = Math.max(1000, targets.calories || 2100);
      const proTarget = Math.max(40, targets.protein_g || 130);
      const fitTarget = Math.max(15, targets.workoutMin || 45);
      const studyTarget = Math.max(30, (targets.studyHours || 3) * 60);

      let calRatioScore = 0;
      if (caloriesIn > 0) {
        const diffRatio = Math.abs(caloriesIn - calTarget) / calTarget;
        calRatioScore = Math.max(0, 1 - Math.max(0, diffRatio - 0.08) * 1.8);
      }
      const proRatioScore = Math.min(1, proteinIn / proTarget);
      const waterRatioScore = Math.min(1, waterMl / hydration.totalMl);
      const studyRatioScore = Math.min(1, studyMin / studyTarget);

      if (isRestDay) {
        score = Math.round(
          (calRatioScore * 35) +
          (proRatioScore * 25) +
          (studyRatioScore * 25) +
          (waterRatioScore * 15)
        );
      } else {
        const fitRatioScore = Math.min(1, workoutMin / fitTarget);
        score = Math.round(
          (calRatioScore * 30) +
          (proRatioScore * 20) +
          (studyRatioScore * 24) +
          (fitRatioScore * 18) +
          (waterRatioScore * 8)
        );
      }
    }

    return {
      caloriesIn: Math.round(caloriesIn),
      proteinIn,
      carbsIn,
      fatIn,
      fiberIn,
      microsIn,
      workoutMin,
      activeBurn,
      runKm,
      skippingReps,
      studyMin,
      waterMl,
      waterTargetMl: hydration.totalMl,
      waterBaseMl: hydration.baseMl,
      waterSweatBonusMl: hydration.sweatBonusMl,
      isRestDay,
      isFrozen,
      hasAnyLog,
      adherenceScore: score,
      bodyweightKg: log ? log.bodyweightKg : null
    };
  }

  /**
   * Computes Hours per Subject over a rolling window (e.g., 7 or 30 days).
   */
  function computeSubjectHours(state, rangeDays) {
    const days = rangeDays || 7;
    const today = window.FiddyStore.parseDate(window.FiddyStore.todayStr());
    const map = {};

    (state.subjects || []).forEach((s) => {
      map[s.name] = {
        id: s.id,
        name: s.name,
        color: s.color || '#10B981',
        minutes: 0,
        hours: 0,
        weeklyTargetHours: s.weeklyTargetHours || 5
      };
    });

    for (let i = 0; i < days; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = window.FiddyStore.formatDate(d);
      const log = state.dailyLogs[key];
      if (!log || !Array.isArray(log.studyBlocks)) continue;
      log.studyBlocks.forEach((b) => {
        const subj = (state.subjects || []).find((s) => s.id === b.subjectId || s.name.toLowerCase() === (b.subject || '').toLowerCase());
        const name = subj ? subj.name : (b.subject || 'Deep Work');
        if (!map[name]) {
          map[name] = {
            id: b.subjectId || name,
            name,
            color: b.color || '#666666',
            minutes: 0,
            hours: 0,
            weeklyTargetHours: 3
          };
        }
        map[name].minutes += Number(b.durationMin) || 0;
      });
    }

    return Object.values(map)
      .map((item) => ({
        ...item,
        hours: Math.round((item.minutes / 60) * 10) / 10
      }))
      .sort((a, b) => b.minutes - a.minutes);
  }

  /**
   * Computes Study vs. Fitness Balance metric over rolling window.
   */
  function computeStudyFitnessBalance(state, rangeDays) {
    const days = rangeDays || 7;
    const today = window.FiddyStore.parseDate(window.FiddyStore.todayStr());
    let totalStudyMin = 0;
    let totalWorkoutMin = 0;

    for (let i = 0; i < days; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = window.FiddyStore.formatDate(d);
      const log = state.dailyLogs[key];
      if (!log) continue;
      totalStudyMin += (log.studyBlocks || []).reduce((s, b) => s + (Number(b.durationMin) || 0), 0);
      totalWorkoutMin += (log.workouts || []).reduce((s, w) => s + (Number(w.durationMin) || 0), 0);
    }

    const studyTargetTotal = Math.max(60, (state.targets.studyHours || 3) * 60 * days);
    const fitTargetTotal = Math.max(30, (state.targets.workoutMin || 45) * days);

    const studyPct = Math.min(100, Math.round((totalStudyMin / studyTargetTotal) * 100));
    const fitnessPct = Math.min(100, Math.round((totalWorkoutMin / fitTargetTotal) * 100));

    let label = 'Building Momentum';
    let balanceScore = 0;
    if (studyPct > 0 || fitnessPct > 0) {
      const avg = (studyPct + fitnessPct) / 2;
      const diff = Math.abs(studyPct - fitnessPct);
      balanceScore = Math.max(0, Math.round(avg - diff * 0.35));
      if (diff <= 18 && avg >= 50) label = 'Balanced Dual-Track';
      else if (studyPct > fitnessPct + 18) label = 'Study-Heavy';
      else if (fitnessPct > studyPct + 18) label = 'Fitness-Heavy';
      else label = 'In Progress';
    }

    return {
      totalStudyHours: Math.round((totalStudyMin / 60) * 10) / 10,
      totalWorkoutMin,
      studyPct,
      fitnessPct,
      balanceScore,
      label
    };
  }

  /**
   * Computes subject syllabus completion % (Mastered=1.0, Revised=0.75, Learning=0.35, Not Started=0).
   */
  function computeSubjectCompletion(subject) {
    const chapters = (subject && subject.chapters) || [];
    if (!chapters.length) return { pct: 0, mastered: 0, revised: 0, learning: 0, total: 0 };
    let pts = 0;
    let mastered = 0;
    let revised = 0;
    let learning = 0;
    chapters.forEach((c) => {
      if (c.status === 'mastered') { pts += 1; mastered++; }
      else if (c.status === 'revised') { pts += 0.75; revised++; }
      else if (c.status === 'learning') { pts += 0.35; learning++; }
    });
    return {
      pct: Math.round((pts / chapters.length) * 100),
      mastered,
      revised,
      learning,
      total: chapters.length
    };
  }

  function computeMovingAverage(values, windowSize) {
    const win = windowSize || 7;
    return values.map((_, idx) => {
      let sum = 0;
      let count = 0;
      for (let j = Math.max(0, idx - win + 1); j <= idx; j++) {
        if (values[j] !== null && values[j] !== undefined && !isNaN(values[j])) {
          sum += Number(values[j]);
          count++;
        }
      }
      return count > 0 ? Math.round((sum / count) * 10) / 10 : null;
    });
  }

  function computeDailyBriefing(state, todayStr) {
    const todayDate = window.FiddyStore.parseDate(todayStr);
    const yestDate = new Date(todayDate);
    yestDate.setDate(todayDate.getDate() - 1);
    const yestKey = window.FiddyStore.formatDate(yestDate);

    const yestSum = computeDaySummary(state.dailyLogs[yestKey], state.targets, state.profile);
    const todaySum = computeDaySummary(state.dailyLogs[todayStr], state.targets, state.profile);
    const streakMeta = window.FiddyStore.getStreakMeta();
    const dueSrs = window.FiddyStore.getDueRevisions(todayStr);

    let line1 = '';
    if (yestSum.caloriesIn > 0 || yestSum.studyMin > 0) {
      const yestStudyH = (yestSum.studyMin / 60).toFixed(1);
      const yestProGap = Math.round((state.targets.protein_g - yestSum.proteinIn) * 10) / 10;
      if (yestProGap > 10) {
        line1 = `Yesterday: ${yestStudyH}h study, ${yestProGap}g short on protein · ${streakMeta.currentStreak}d active streak.`;
      } else {
        line1 = `Yesterday: ${yestStudyH}h study & ${yestSum.proteinIn}g protein (${yestSum.adherenceScore}% score) · ${streakMeta.currentStreak}d streak.`;
      }
    } else if (streakMeta.currentStreak > 0) {
      line1 = `${streakMeta.currentStreak}-day consistency streak active (${streakMeta.daysToNextFreeze}d to next Freeze Token).`;
    } else {
      line1 = `Dual-track ready: ${state.targets.studyHours}h study goal · ${state.targets.calories} kcal & ${state.targets.protein_g}g protein.`;
    }

    const remStudyMin = Math.max(0, Math.round((state.targets.studyHours || 3) * 60) - todaySum.studyMin);
    const remPro = Math.max(0, Math.round((state.targets.protein_g - todaySum.proteinIn) * 10) / 10);
    let line2 = '';
    if (dueSrs.length > 0) {
      line2 = `${dueSrs.length} SRS topic${dueSrs.length === 1 ? '' : 's'} due for revision today · ${(remStudyMin / 60).toFixed(1)}h study & ${remPro}g protein left.`;
    } else if (remStudyMin > 0) {
      line2 = `Primary focus: ${(remStudyMin / 60).toFixed(1)}h study remaining, ${remPro}g protein left, and ${Math.max(0, state.targets.workoutMin - todaySum.workoutMin)}m training.`;
    } else if (remPro > 0) {
      line2 = `Study target cleared (${(todaySum.studyMin / 60).toFixed(1)}h) — close ${remPro}g protein to lock in a high-score day.`;
    } else {
      line2 = `All core Study, Nutrition, and Fitness targets cleared today — protect sleep & recovery.`;
    }

    return { line1, line2 };
  }

  function computePersonalRecords(state) {
    const keys = Object.keys(state.dailyLogs || {}).sort();
    let fastest5k = null;
    let longestRun = null;
    let bestSkipping = null;
    let longestStudy = null;
    let peakActiveBurn = null;

    let currentProRun = 0;
    let bestProStreak = { days: 0, endDate: null };
    let prevDateObj = null;

    keys.forEach((dateStr) => {
      const log = state.dailyLogs[dateStr];
      if (!log) return;
      const sum = computeDaySummary(log, state.targets, state.profile);

      if (sum.activeBurn > 0 && (!peakActiveBurn || sum.activeBurn > peakActiveBurn.value)) {
        peakActiveBurn = { value: sum.activeBurn, date: dateStr };
      }

      const hitProtein = sum.proteinIn >= (state.targets.protein_g || 100) * 0.9;
      const curDateObj = window.FiddyStore.parseDate(dateStr);
      if (hitProtein) {
        if (prevDateObj) {
          const diffDays = Math.round((curDateObj - prevDateObj) / 86400000);
          currentProRun = diffDays === 1 ? currentProRun + 1 : 1;
        } else {
          currentProRun = 1;
        }
        prevDateObj = curDateObj;
        if (currentProRun >= bestProStreak.days) {
          bestProStreak = { days: currentProRun, endDate: dateStr };
        }
      } else {
        currentProRun = 0;
        prevDateObj = null;
      }

      (log.workouts || []).forEach((w) => {
        if (w.type === 'Running' && w.distanceKm > 0 && w.durationMin > 0) {
          if (!longestRun || w.distanceKm > longestRun.distanceKm) {
            longestRun = {
              distanceKm: w.distanceKm,
              durationMin: w.durationMin,
              pace: formatPace(w.durationMin, w.distanceKm),
              date: dateStr
            };
          }
          if (w.distanceKm >= 4.8) {
            const est5kMin = (w.durationMin / w.distanceKm) * 5;
            if (!fastest5k || est5kMin < fastest5k.timeMin) {
              fastest5k = {
                timeMin: est5kMin,
                formatted: formatDurationMMSS(est5kMin),
                pace: formatPace(w.durationMin, w.distanceKm),
                distanceKm: w.distanceKm,
                date: dateStr
              };
            }
          }
        }
        if (w.type === 'Skipping' && w.reps > 0) {
          if (!bestSkipping || w.reps > bestSkipping.reps) {
            bestSkipping = { reps: w.reps, durationMin: w.durationMin, date: dateStr };
          }
        }
      });

      (log.studyBlocks || []).forEach((b) => {
        if (b.durationMin > 0 && (!longestStudy || b.durationMin > longestStudy.durationMin)) {
          longestStudy = {
            durationMin: b.durationMin,
            subject: b.subject || 'Deep Work',
            date: dateStr
          };
        }
      });
    });

    return {
      fastest5k,
      longestRun,
      bestSkipping,
      longestStudy,
      bestProStreak: bestProStreak.days > 0 ? bestProStreak : null,
      peakActiveBurn
    };
  }

  function computeWeeklyReport(state) {
    const today = window.FiddyStore.parseDate(window.FiddyStore.todayStr());
    const rows = [];
    let totalWorkoutMin = 0;
    let totalActiveBurn = 0;
    let totalStudyMin = 0;
    let totalProtein = 0;
    let totalCalories = 0;
    let totalWaterMl = 0;
    let loggedCalDays = 0;
    let calHitDays = 0;
    let adherenceSum = 0;
    let loggedDays = 0;
    let restDays = 0;
    const weights = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = window.FiddyStore.formatDate(d);
      const sum = computeDaySummary(state.dailyLogs[key], state.targets, state.profile);
      rows.push({
        date: key,
        label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        sum
      });

      totalWorkoutMin += sum.workoutMin;
      totalActiveBurn += sum.activeBurn;
      totalStudyMin += sum.studyMin;
      totalWaterMl += sum.waterMl;
      if (sum.isRestDay) restDays++;
      if (sum.bodyweightKg) weights.push(sum.bodyweightKg);

      if (sum.caloriesIn > 0) {
        totalCalories += sum.caloriesIn;
        totalProtein += sum.proteinIn;
        loggedCalDays++;
        const diff = Math.abs(sum.caloriesIn - state.targets.calories) / Math.max(1000, state.targets.calories);
        if (diff <= 0.12) calHitDays++;
      }
      if (sum.hasAnyLog) {
        adherenceSum += sum.adherenceScore;
        loggedDays++;
      }
    }

    const avgProtein = loggedCalDays > 0 ? Math.round((totalProtein / loggedCalDays) * 10) / 10 : 0;
    const avgCalories = loggedCalDays > 0 ? Math.round(totalCalories / loggedCalDays) : 0;
    const calAdherencePct = loggedCalDays > 0 ? Math.round((calHitDays / loggedCalDays) * 100) : 0;
    const avgAdherence = loggedDays > 0 ? Math.round(adherenceSum / loggedDays) : 0;
    const avgWaterL = Math.round((totalWaterMl / 7) / 100) / 10;
    const weightDelta = weights.length >= 2
      ? Math.round((weights[weights.length - 1] - weights[0]) * 10) / 10
      : null;

    const subjectBreakdown = computeSubjectHours(state, 7);
    const studyFitnessBalance = computeStudyFitnessBalance(state, 7);

    return {
      startDate: rows[0].date,
      endDate: rows[rows.length - 1].date,
      rows,
      totalWorkoutMin,
      totalActiveBurn,
      deepWorkHours: Math.round((totalStudyMin / 60) * 10) / 10,
      avgProtein,
      avgCalories,
      calAdherencePct,
      avgAdherence,
      avgWaterL,
      restDays,
      loggedDays,
      weightDelta,
      subjectBreakdown,
      studyFitnessBalance
    };
  }

  return {
    ACTIVITY_MULTIPLIERS,
    GOAL_CONFIGS,
    ACTIVITY_MET,
    calculateMetabolics,
    estimateBurnCalories,
    formatPace,
    formatDurationMMSS,
    computeHydrationTarget,
    computeDaySummary,
    computeSubjectHours,
    computeStudyFitnessBalance,
    computeSubjectCompletion,
    computeMovingAverage,
    computeDailyBriefing,
    computePersonalRecords,
    computeWeeklyReport
  };
})();
