/**
 * FIDDY 100% Local Offline-First State Manager
 * - Zero-latency localStorage persistence + Undo stack
 * - Subjects, Syllabus Chapters, Automatic Spaced Repetition (+1d, +3d, +7d, +21d), Exam D-Day Countdowns
 * - Duolingo-style Streak Meta, Weekly Flame Strip, Streak Freeze Tokens, Smart Reminders
 * - Dynamic Hydration, Planned Rest Days, Bulk Recipe Lab, Favorites, OLED Theme, JSON Backup
 */
window.FiddyStore = (function () {
  const STORAGE_KEY = 'fiddy_v6_local_state';
  const LEGACY_KEYS = ['fiddy_v5_local_state', 'fiddy_v4_state'];
  const THEME_KEY = 'fiddy_theme';
  const SRS_INTERVALS = [1, 3, 7, 21];

  function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseDate(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(dateStr, days) {
    const d = parseDate(dateStr);
    d.setDate(d.getDate() + Number(days || 0));
    return formatDate(d);
  }

  function todayStr() {
    return formatDate(new Date());
  }

  function formatTimeHHMM(date) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }

  function computeDefaultTimeWindow(durationMin) {
    const end = new Date();
    const dur = Math.max(1, Number(durationMin) || 30);
    const start = new Date(end.getTime() - dur * 60000);
    if (start.getDate() !== end.getDate()) {
      start.setFullYear(end.getFullYear(), end.getMonth(), end.getDate());
      start.setHours(0, 0, 0, 0);
    }
    return {
      startTime: formatTimeHHMM(start),
      endTime: formatTimeHHMM(end)
    };
  }

  function createDefaultSubjects() {
    return [
      { id: 'subj_maths', name: 'Maths', color: '#3B82F6', dailyTargetHours: 1.0, weeklyTargetHours: 6, chapters: [] },
      { id: 'subj_physics', name: 'Physics', color: '#8B5CF6', dailyTargetHours: 1.0, weeklyTargetHours: 5, chapters: [] },
      { id: 'subj_cs', name: 'Computer Science', color: '#10B981', dailyTargetHours: 1.5, weeklyTargetHours: 8, chapters: [] },
      { id: 'subj_exam', name: 'Exam Prep', color: '#F59E0B', dailyTargetHours: 0.5, weeklyTargetHours: 4, chapters: [] }
    ];
  }

  function createDefaultReminders() {
    return {
      enabled: true,
      osNotifications: false,
      items: [
        { id: 'rem_morning_study', type: 'study', label: 'Morning Deep Work Block', time: '09:00', enabled: true, lastFiredDate: null },
        { id: 'rem_srs_rev', type: 'srs', label: 'Spaced Repetition Revision Queue', time: '17:30', enabled: true, lastFiredDate: null },
        { id: 'rem_hydration', type: 'hydration', label: 'Afternoon Hydration & Protein Check', time: '14:30', enabled: true, lastFiredDate: null },
        { id: 'rem_streak_rescue', type: 'streak', label: 'Streak Rescue Alert (if unsecured)', time: '21:00', enabled: true, lastFiredDate: null }
      ]
    };
  }

  function createDefaultState() {
    const today = todayStr();
    const defaultProfile = {
      age: 24,
      sex: 'male',
      heightCm: 175,
      weightKg: 72,
      targetWeightKg: 68,
      activityKey: 'moderate',
      goal: 'fat_loss',
      calibrated: false
    };
    const calc = window.FiddyMath.calculateMetabolics(defaultProfile);

    return {
      version: 6,
      startDate: today,
      selectedDate: today,
      profile: defaultProfile,
      targets: {
        bmr: calc.bmr,
        tdee: calc.tdee,
        calories: calc.calories,
        protein_g: calc.protein_g,
        carbs_g: calc.carbs_g,
        fat_g: calc.fat_g,
        fiber_g: calc.fiber_g,
        workoutMin: 45,
        studyHours: 3.0,
        manualOverride: false
      },
      dailyLogs: {},
      subjects: createDefaultSubjects(),
      exams: [
        {
          id: 'exam_default_sem',
          title: 'Semester Exams',
          date: addDays(today, 24),
          createdDate: today,
          pinned: true
        }
      ],
      reminders: createDefaultReminders(),
      favorites: [
        {
          id: 'fav_south_tiffin',
          name: '3 Idlis + Sambar + 2 Boiled Eggs',
          servingLabel: 'Breakfast combo',
          weightGrams: 370,
          calories: 426,
          protein_g: 22.6,
          carbs_g: 52.0,
          fat_g: 13.2,
          fiber_g: 5.7
        },
        {
          id: 'fav_sathu_protein',
          name: 'Sathu Maavu + Roasted Peanuts',
          servingLabel: '1 glass + 30g',
          weightGrams: 280,
          calories: 405,
          protein_g: 18.2,
          carbs_g: 41.1,
          fat_g: 19.5,
          fiber_g: 7.0
        }
      ],
      recipes: [],
      streakFreezesUsed: 0,
      theme: (typeof localStorage !== 'undefined' && localStorage.getItem(THEME_KEY) === 'dark') ? 'dark' : 'light'
    };
  }

  let state = loadState();
  let undoStack = [];
  const listeners = new Set();

  function loadState() {
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (let i = 0; i < LEGACY_KEYS.length; i++) {
          raw = localStorage.getItem(LEGACY_KEYS[i]);
          if (raw) break;
        }
      }
      if (raw) {
        const parsed = JSON.parse(raw);
        const defaults = createDefaultState();
        const merged = { ...defaults, ...parsed, version: 6 };
        if (!merged.selectedDate) merged.selectedDate = todayStr();
        if (!merged.startDate) merged.startDate = todayStr();
        if (!Array.isArray(merged.recipes)) merged.recipes = [];
        if (!Array.isArray(merged.subjects) || merged.subjects.length === 0) {
          merged.subjects = createDefaultSubjects();
        } else {
          merged.subjects = merged.subjects.map((s) => ({
            ...s,
            dailyTargetHours: Number(s.dailyTargetHours) || 1,
            weeklyTargetHours: Number(s.weeklyTargetHours) || 5,
            chapters: Array.isArray(s.chapters) ? s.chapters : []
          }));
        }
        if (!Array.isArray(merged.exams)) merged.exams = defaults.exams;
        if (!merged.reminders || !Array.isArray(merged.reminders.items)) {
          merged.reminders = createDefaultReminders();
        }
        if (typeof merged.streakFreezesUsed !== 'number') merged.streakFreezesUsed = 0;
        return merged;
      }
    } catch (e) {
      console.error('State load error:', e);
    }
    const fresh = createDefaultState();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch (_) {}
    return fresh;
  }

  function pushUndoSnapshot() {
    try {
      undoStack.push(JSON.stringify(state));
      if (undoStack.length > 15) undoStack.shift();
    } catch (_) {}
  }

  function undoLastAction() {
    if (!undoStack.length) return false;
    try {
      const prev = JSON.parse(undoStack.pop());
      state = prev;
      save();
      return true;
    } catch (_) {
      return false;
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('State save error:', e);
    }
    listeners.forEach((fn) => {
      try { fn(state); } catch (err) { console.error(err); }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  function ensureDayLog(dateStr) {
    const key = dateStr || state.selectedDate;
    if (!state.dailyLogs[key]) {
      state.dailyLogs[key] = {
        meals: [],
        workouts: [],
        studyBlocks: [],
        waterMl: 0,
        isRestDay: false,
        isFrozen: false,
        bodyweightKg: null,
        notes: ''
      };
    } else {
      if (typeof state.dailyLogs[key].waterMl !== 'number') state.dailyLogs[key].waterMl = 0;
      if (typeof state.dailyLogs[key].isRestDay !== 'boolean') state.dailyLogs[key].isRestDay = false;
      if (typeof state.dailyLogs[key].isFrozen !== 'boolean') state.dailyLogs[key].isFrozen = false;
    }
    return state.dailyLogs[key];
  }

  function setSelectedDate(dateStr) {
    state.selectedDate = dateStr;
    save();
  }

  function updateProfileAndTargets(profilePatch, targetsPatch) {
    state.profile = { ...state.profile, ...profilePatch, calibrated: true };
    state.targets = { ...state.targets, ...targetsPatch };
    if (profilePatch.weightKg) {
      const log = ensureDayLog(todayStr());
      if (!log.bodyweightKg) {
        log.bodyweightKg = Number(profilePatch.weightKg);
      }
    }
    save();
  }

  function updateManualTargets(targetsPatch) {
    pushUndoSnapshot();
    const calories = Math.max(800, Math.min(8000, Math.round(Number(targetsPatch.calories) || state.targets.calories || 2000)));
    const protein_g = Math.max(0, Math.min(500, Math.round(Number(targetsPatch.protein_g ?? state.targets.protein_g ?? 130))));
    const carbs_g = Math.max(0, Math.min(900, Math.round(Number(targetsPatch.carbs_g ?? state.targets.carbs_g ?? 220))));
    const fat_g = Math.max(0, Math.min(300, Math.round(Number(targetsPatch.fat_g ?? state.targets.fat_g ?? 60))));
    const fiber_g = Math.max(0, Math.min(120, Math.round(Number(targetsPatch.fiber_g ?? state.targets.fiber_g ?? 30))));

    state.targets = {
      ...state.targets,
      calories,
      protein_g,
      carbs_g,
      fat_g,
      fiber_g,
      manualOverride: true
    };
    save();
    return state.targets;
  }

  function resetTargetsToTdee() {
    pushUndoSnapshot();
    const calc = window.FiddyMath.calculateMetabolics(state.profile);
    state.targets = {
      ...state.targets,
      bmr: calc.bmr,
      tdee: calc.tdee,
      calories: calc.calories,
      protein_g: calc.protein_g,
      carbs_g: calc.carbs_g,
      fat_g: calc.fat_g,
      fiber_g: calc.fiber_g,
      manualOverride: false
    };
    save();
    return state.targets;
  }

  // ==================== PERSISTENT CUSTOM FOODS (fiddy_custom_foods) ====================
  function notifySubscribers() {
    listeners.forEach((fn) => {
      try { fn(state); } catch (err) { console.error(err); }
    });
  }

  function getCustomFoods() {
    return window.FiddyCustomFoods ? window.FiddyCustomFoods.getAll() : [];
  }

  function saveCustomFood(entry) {
    if (!window.FiddyCustomFoods) return null;
    const saved = window.FiddyCustomFoods.save(entry);
    notifySubscribers();
    return saved;
  }

  function updateCustomFood(id, entry) {
    if (!window.FiddyCustomFoods) return null;
    const updated = window.FiddyCustomFoods.update(id, entry);
    notifySubscribers();
    return updated;
  }

  function deleteCustomFood(id) {
    if (!window.FiddyCustomFoods) return;
    window.FiddyCustomFoods.remove(id);
    notifySubscribers();
  }

  // ==================== MEALS & HYDRATION ====================
  function addMealItems(items, dateStr) {
    pushUndoSnapshot();
    const log = ensureDayLog(dateStr);
    const now = new Date().toISOString();
    items.forEach((item, idx) => {
      log.meals.push({
        id: 'meal_' + Date.now() + '_' + idx + '_' + Math.floor(Math.random() * 999),
        foodId: item.foodId || null,
        name: item.name || 'Meal',
        servingLabel: item.servingLabel || (item.weightGrams ? `${item.weightGrams}g` : '1 serving'),
        weightGrams: Math.round(Number(item.weightGrams) || 100),
        calories: Math.round(Number(item.calories) || 0),
        protein_g: Math.round((Number(item.protein_g) || 0) * 10) / 10,
        carbs_g: Math.round((Number(item.carbs_g) || 0) * 10) / 10,
        fat_g: Math.round((Number(item.fat_g) || 0) * 10) / 10,
        fiber_g: Math.round((Number(item.fiber_g) || 0) * 10) / 10,
        micros: item.micros || (window.emptyMicros ? window.emptyMicros() : null),
        timestamp: now
      });
    });
    save();
  }

  function deleteMeal(mealId, dateStr) {
    pushUndoSnapshot();
    const log = ensureDayLog(dateStr);
    log.meals = log.meals.filter((m) => m.id !== mealId);
    save();
  }

  function addWater(deltaMl, dateStr) {
    pushUndoSnapshot();
    const log = ensureDayLog(dateStr);
    log.waterMl = Math.max(0, (Number(log.waterMl) || 0) + Number(deltaMl || 0));
    save();
  }

  function toggleRestDay(dateStr) {
    pushUndoSnapshot();
    const log = ensureDayLog(dateStr);
    log.isRestDay = !log.isRestDay;
    save();
    return log.isRestDay;
  }

  function addFavorite(item) {
    const exists = state.favorites.some((f) => f.name.toLowerCase() === item.name.toLowerCase());
    if (!exists) {
      state.favorites.unshift({
        id: 'fav_' + Date.now(),
        name: item.name,
        servingLabel: item.servingLabel || `${item.weightGrams || 100}g`,
        weightGrams: Math.round(Number(item.weightGrams) || 100),
        calories: Math.round(Number(item.calories) || 0),
        protein_g: Math.round((Number(item.protein_g) || 0) * 10) / 10,
        carbs_g: Math.round((Number(item.carbs_g) || 0) * 10) / 10,
        fat_g: Math.round((Number(item.fat_g) || 0) * 10) / 10,
        fiber_g: Math.round((Number(item.fiber_g) || 0) * 10) / 10
      });
      save();
      return true;
    }
    return false;
  }

  function deleteFavorite(favId) {
    state.favorites = state.favorites.filter((f) => f.id !== favId);
    save();
  }

  // ==================== RECIPE LAB ====================
  function addRecipe(recipe) {
    state.recipes.unshift({
      id: 'rec_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      name: recipe.name,
      ingredients: recipe.ingredients || [],
      totalGrams: Math.round(recipe.totalGrams || 100),
      servingGrams: Math.round(recipe.servingGrams || 50),
      servingCount: Math.round((recipe.servingCount || 1) * 10) / 10,
      servingLabel: recipe.servingLabel || `1 scoop (${Math.round(recipe.servingGrams || 50)}g)`,
      perServing: recipe.perServing
    });
    save();
  }

  function deleteRecipe(recipeId) {
    state.recipes = state.recipes.filter((r) => r.id !== recipeId);
    save();
  }

  function logRecipeServing(recipeId, servingsCount, dateStr) {
    const rec = state.recipes.find((r) => r.id === recipeId);
    if (!rec) return null;
    const mult = Math.max(0.25, Number(servingsCount) || 1);
    const item = {
      name: rec.name,
      servingLabel: mult === 1 ? rec.servingLabel : `${mult}× ${rec.servingLabel}`,
      weightGrams: Math.round(rec.servingGrams * mult),
      calories: Math.round(rec.perServing.calories * mult),
      protein_g: Math.round(rec.perServing.protein_g * mult * 10) / 10,
      carbs_g: Math.round(rec.perServing.carbs_g * mult * 10) / 10,
      fat_g: Math.round(rec.perServing.fat_g * mult * 10) / 10,
      fiber_g: Math.round(rec.perServing.fiber_g * mult * 10) / 10
    };
    addMealItems([item], dateStr);
    return item;
  }

  // ==================== WORKOUTS & BODYWEIGHT ====================
  function addWorkout(workout, dateStr) {
    pushUndoSnapshot();
    const log = ensureDayLog(dateStr);
    const weightKg = state.profile.weightKg || 70;
    const durationMin = Math.max(1, Number(workout.durationMin) || 30);
    const caloriesBurned = workout.caloriesBurned !== undefined && workout.caloriesBurned !== '' && Number(workout.caloriesBurned) > 0
      ? Math.round(Number(workout.caloriesBurned))
      : window.FiddyMath.estimateBurnCalories(workout.type, durationMin, weightKg, workout.intensity || 'Medium');

    const entry = {
      id: 'w_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      type: workout.type || 'Running',
      durationMin,
      intensity: workout.intensity || 'Medium',
      distanceKm: workout.distanceKm ? Number(workout.distanceKm) : 0,
      reps: workout.reps ? Number(workout.reps) : 0,
      caloriesBurned,
      notes: (workout.notes || '').trim(),
      timestamp: new Date().toISOString()
    };
    log.workouts.push(entry);
    save();
    return entry;
  }

  function deleteWorkout(workoutId, dateStr) {
    pushUndoSnapshot();
    const log = ensureDayLog(dateStr);
    log.workouts = log.workouts.filter((w) => w.id !== workoutId);
    save();
  }

  function setBodyweight(weightKg, dateStr) {
    const val = Number(weightKg);
    if (!val || val < 25 || val > 250) return;
    pushUndoSnapshot();
    const log = ensureDayLog(dateStr);
    log.bodyweightKg = Math.round(val * 10) / 10;
    if ((dateStr || state.selectedDate) === todayStr()) {
      state.profile.weightKg = log.bodyweightKg;
    }
    save();
  }

  // ==================== SUBJECTS, SYLLABUS, SRS & STUDY BLOCKS ====================
  function findSubjectByIdOrName(subjectId, subjectName) {
    if (subjectId) {
      const byId = state.subjects.find((s) => s.id === subjectId);
      if (byId) return byId;
    }
    if (subjectName) {
      const lower = String(subjectName).trim().toLowerCase();
      const byName = state.subjects.find((s) => s.name.toLowerCase() === lower);
      if (byName) return byName;
    }
    return null;
  }

  function addSubject(cfg) {
    const name = String(cfg.name || '').trim();
    if (!name) return null;
    pushUndoSnapshot();
    const subj = {
      id: 'subj_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      name,
      color: cfg.color || '#10B981',
      dailyTargetHours: Math.max(0.25, Math.min(12, Number(cfg.dailyTargetHours) || 1)),
      weeklyTargetHours: Math.max(1, Math.min(70, Number(cfg.weeklyTargetHours) || 5)),
      chapters: []
    };
    state.subjects.push(subj);
    save();
    return subj;
  }

  function updateSubject(subjectId, patch) {
    const subj = state.subjects.find((s) => s.id === subjectId);
    if (!subj) return;
    pushUndoSnapshot();
    if (patch.name !== undefined && String(patch.name).trim()) subj.name = String(patch.name).trim();
    if (patch.color) subj.color = patch.color;
    if (patch.dailyTargetHours !== undefined) subj.dailyTargetHours = Math.max(0.25, Math.min(12, Number(patch.dailyTargetHours) || 1));
    if (patch.weeklyTargetHours !== undefined) subj.weeklyTargetHours = Math.max(1, Math.min(70, Number(patch.weeklyTargetHours) || 5));
    save();
  }

  function deleteSubject(subjectId) {
    if (state.subjects.length <= 1) return false;
    pushUndoSnapshot();
    state.subjects = state.subjects.filter((s) => s.id !== subjectId);
    save();
    return true;
  }

  function addChapter(subjectId, title) {
    const clean = String(title || '').trim();
    const subj = state.subjects.find((s) => s.id === subjectId);
    if (!subj || !clean) return null;
    pushUndoSnapshot();
    const ch = {
      id: 'ch_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      title: clean,
      status: 'not_started', // 'not_started' | 'learning' | 'revised' | 'mastered'
      srsStage: 0,
      lastRevisedDate: null,
      nextRevisionDate: null
    };
    subj.chapters.push(ch);
    save();
    return ch;
  }

  function setChapterStatus(subjectId, chapterId, status) {
    const subj = state.subjects.find((s) => s.id === subjectId);
    if (!subj) return null;
    const ch = subj.chapters.find((c) => c.id === chapterId);
    if (!ch) return null;
    pushUndoSnapshot();
    const today = todayStr();
    ch.status = status;

    if (status === 'revised') {
      // Automatic SRS: schedule next revision date (+1d, +3d, +7d, +21d)
      const stage = Math.max(0, Math.min(SRS_INTERVALS.length - 1, Number(ch.srsStage) || 0));
      const interval = SRS_INTERVALS[stage];
      ch.srsStage = stage;
      ch.lastRevisedDate = today;
      ch.nextRevisionDate = addDays(today, interval);
    } else if (status === 'mastered') {
      ch.srsStage = SRS_INTERVALS.length;
      ch.lastRevisedDate = today;
      ch.nextRevisionDate = null;
    } else {
      ch.nextRevisionDate = null;
      ch.srsStage = 0;
    }
    save();
    return ch;
  }

  function completeSrsRevision(subjectId, chapterId) {
    const subj = state.subjects.find((s) => s.id === subjectId);
    if (!subj) return null;
    const ch = subj.chapters.find((c) => c.id === chapterId);
    if (!ch) return null;
    pushUndoSnapshot();
    const today = todayStr();
    const nextStage = (Number(ch.srsStage) || 0) + 1;
    ch.lastRevisedDate = today;

    if (nextStage >= SRS_INTERVALS.length) {
      ch.status = 'mastered';
      ch.srsStage = SRS_INTERVALS.length;
      ch.nextRevisionDate = null;
      save();
      return { promotedToMastered: true, chapter: ch, nextInterval: null };
    }

    const nextInterval = SRS_INTERVALS[nextStage];
    ch.status = 'revised';
    ch.srsStage = nextStage;
    ch.nextRevisionDate = addDays(today, nextInterval);
    save();
    return { promotedToMastered: false, chapter: ch, nextInterval };
  }

  function deleteChapter(subjectId, chapterId) {
    const subj = state.subjects.find((s) => s.id === subjectId);
    if (!subj) return;
    pushUndoSnapshot();
    subj.chapters = subj.chapters.filter((c) => c.id !== chapterId);
    save();
  }

  function getDueRevisions(refDateStr) {
    const ref = refDateStr || todayStr();
    const due = [];
    (state.subjects || []).forEach((subj) => {
      (subj.chapters || []).forEach((ch) => {
        if (ch.status !== 'mastered' && ch.nextRevisionDate && ch.nextRevisionDate <= ref) {
          const daysOverdue = Math.max(0, Math.round((parseDate(ref) - parseDate(ch.nextRevisionDate)) / 86400000));
          const stageIdx = Math.min(SRS_INTERVALS.length - 1, Number(ch.srsStage) || 0);
          const nextStageIdx = stageIdx + 1;
          due.push({
            subjectId: subj.id,
            subjectName: subj.name,
            subjectColor: subj.color,
            chapterId: ch.id,
            title: ch.title,
            srsStage: stageIdx,
            currentInterval: SRS_INTERVALS[stageIdx],
            nextInterval: nextStageIdx < SRS_INTERVALS.length ? SRS_INTERVALS[nextStageIdx] : null,
            nextRevisionDate: ch.nextRevisionDate,
            daysOverdue
          });
        }
      });
    });
    due.sort((a, b) => b.daysOverdue - a.daysOverdue || a.nextRevisionDate.localeCompare(b.nextRevisionDate));
    return due;
  }

  function addStudyBlock(block, dateStr) {
    pushUndoSnapshot();
    const log = ensureDayLog(dateStr);
    const durationMin = Math.max(1, Math.round(Number(block.durationMin) || 25));
    const matchedSubj = findSubjectByIdOrName(block.subjectId, block.subject);
    const windowTimes = computeDefaultTimeWindow(durationMin);

    const entry = {
      id: 's_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      subjectId: matchedSubj ? matchedSubj.id : (block.subjectId || null),
      subject: matchedSubj ? matchedSubj.name : ((block.subject || 'Deep Work').trim()),
      color: matchedSubj ? matchedSubj.color : (block.color || '#10B981'),
      durationMin,
      startTime: block.startTime || windowTimes.startTime,
      endTime: block.endTime || windowTimes.endTime,
      mode: block.mode || 'manual',
      notes: (block.notes || '').trim(),
      timestamp: new Date().toISOString()
    };
    log.studyBlocks.push(entry);
    save();
    return entry;
  }

  function deleteStudyBlock(blockId, dateStr) {
    pushUndoSnapshot();
    const log = ensureDayLog(dateStr);
    log.studyBlocks = log.studyBlocks.filter((b) => b.id !== blockId);
    save();
  }

  // ==================== EXAM D-DAY COUNTDOWNS ====================
  function addExam(cfg) {
    const title = String(cfg.title || '').trim();
    if (!title || !cfg.date) return null;
    pushUndoSnapshot();
    const makePinned = cfg.pinned !== false;
    if (makePinned) {
      state.exams.forEach((e) => { e.pinned = false; });
    }
    const exam = {
      id: 'exam_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      title,
      date: cfg.date,
      createdDate: todayStr(),
      pinned: makePinned
    };
    state.exams.unshift(exam);
    save();
    return exam;
  }

  function pinExam(examId) {
    pushUndoSnapshot();
    state.exams.forEach((e) => { e.pinned = (e.id === examId); });
    save();
  }

  function deleteExam(examId) {
    pushUndoSnapshot();
    state.exams = state.exams.filter((e) => e.id !== examId);
    if (state.exams.length > 0 && !state.exams.some((e) => e.pinned)) {
      state.exams[0].pinned = true;
    }
    save();
  }

  function getPinnedExam() {
    if (!Array.isArray(state.exams) || state.exams.length === 0) return null;
    return state.exams.find((e) => e.pinned) || state.exams[0];
  }

  // ==================== SMART REMINDERS ====================
  function updateReminderSettings(patch) {
    state.reminders = { ...state.reminders, ...patch };
    save();
  }

  function toggleReminderItem(itemId, enabled) {
    const item = (state.reminders.items || []).find((r) => r.id === itemId);
    if (!item) return;
    item.enabled = Boolean(enabled);
    save();
  }

  function updateReminderTime(itemId, timeStr) {
    const item = (state.reminders.items || []).find((r) => r.id === itemId);
    if (!item || !/^\d{2}:\d{2}$/.test(timeStr)) return;
    item.time = timeStr;
    item.lastFiredDate = null;
    save();
  }

  function markReminderFired(itemId, dateStr) {
    const item = (state.reminders.items || []).find((r) => r.id === itemId);
    if (!item) return;
    item.lastFiredDate = dateStr || todayStr();
    save();
  }

  // ==================== STREAKS & DUOLINGO-STYLE WEEKLY STRIP ====================
  function getStreakMeta() {
    const today = todayStr();
    const todaySum = window.FiddyMath.computeDaySummary(state.dailyLogs[today], state.targets, state.profile);
    const todaySecured = Boolean(todaySum.hasAnyLog || todaySum.isFrozen);

    let currentStreak = 0;
    const cursor = parseDate(today);
    for (let i = 0; i < 730; i++) {
      const key = formatDate(cursor);
      const summary = window.FiddyMath.computeDaySummary(state.dailyLogs[key], state.targets, state.profile);
      if (summary.hasAnyLog || summary.isFrozen) {
        currentStreak++;
      } else if (i > 0) {
        break;
      }
      cursor.setDate(cursor.getDate() - 1);
    }

    const loggedDates = Object.keys(state.dailyLogs || {})
      .filter((k) => {
        const s = window.FiddyMath.computeDaySummary(state.dailyLogs[k], state.targets, state.profile);
        return s.hasAnyLog || s.isFrozen;
      })
      .sort();

    let bestRun = 0;
    let run = 0;
    let prev = null;
    let totalEarnedTokens = 0;

    loggedDates.forEach((dStr) => {
      const d = parseDate(dStr);
      if (prev && Math.round((d - prev) / 86400000) === 1) {
        run++;
      } else {
        run = 1;
      }
      if (run % 14 === 0) totalEarnedTokens++;
      if (run > bestRun) bestRun = run;
      prev = d;
    });

    const usedTokens = Number(state.streakFreezesUsed) || 0;
    const availableTokens = Math.max(0, totalEarnedTokens - usedTokens);
    const daysToNextFreeze = 14 - (currentStreak % 14);
    const todayFrozen = Boolean(todaySum.isFrozen);

    return {
      currentStreak,
      bestStreak: bestRun,
      todaySecured,
      todayFrozen,
      atRisk: !todaySecured,
      availableTokens,
      totalEarnedTokens,
      daysToNextFreeze: daysToNextFreeze === 0 ? 14 : daysToNextFreeze
    };
  }

  function getWeeklyStreakStrip() {
    const today = parseDate(todayStr());
    const todayKey = todayStr();
    // Monday-anchored 7-day strip (Mon..Sun)
    const dayOfWeek = today.getDay(); // 0=Sun..6=Sat
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(today);
    monday.setDate(today.getDate() + mondayOffset);

    const letters = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const strip = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const key = formatDate(d);
      const isToday = key === todayKey;
      const isFuture = key > todayKey;
      const sum = window.FiddyMath.computeDaySummary(state.dailyLogs[key], state.targets, state.profile);

      let status = 'missed';
      if (isFuture) status = 'future';
      else if (sum.isFrozen) status = 'frozen';
      else if (sum.hasAnyLog) status = 'secured';
      else if (isToday) status = 'at_risk';

      strip.push({
        dateStr: key,
        letter: letters[i],
        dayNum: d.getDate(),
        isToday,
        isFuture,
        status,
        score: sum.adherenceScore
      });
    }
    return strip;
  }

  function calculateStreak() {
    return getStreakMeta().currentStreak;
  }

  function applyStreakFreeze(dateStr) {
    const meta = getStreakMeta();
    if (meta.availableTokens <= 0) return false;
    const log = ensureDayLog(dateStr);
    if (log.isFrozen) return false;
    pushUndoSnapshot();
    log.isFrozen = true;
    state.streakFreezesUsed = (Number(state.streakFreezesUsed) || 0) + 1;
    save();
    return true;
  }

  function getTheme() {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
    return state.theme === 'dark' ? 'dark' : 'light';
  }

  function setTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    state.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
    save();
  }

  function exportBackup() {
    const customFoods = window.FiddyCustomFoods ? window.FiddyCustomFoods.getAll() : [];
    const payload = {
      ...state,
      fiddy_custom_foods: customFoods
    };
    return JSON.stringify(payload, null, 2);
  }

  function importBackup(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object' || !parsed.dailyLogs) {
      throw new Error('Invalid FIDDY backup structure');
    }
    const { fiddy_custom_foods, ...restState } = parsed;
    if (Array.isArray(fiddy_custom_foods) && window.FiddyCustomFoods) {
      window.FiddyCustomFoods.replaceAll(fiddy_custom_foods);
    }
    const defaults = createDefaultState();
    state = { ...defaults, ...restState, version: 6 };
    if (!Array.isArray(state.subjects) || !state.subjects.length) state.subjects = createDefaultSubjects();
    if (!Array.isArray(state.exams)) state.exams = defaults.exams;
    if (!state.reminders) state.reminders = createDefaultReminders();
    save();
  }

  function resetAll() {
    localStorage.removeItem(STORAGE_KEY);
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    if (window.FiddyCustomFoods) window.FiddyCustomFoods.clear();
    undoStack = [];
    state = createDefaultState();
    save();
  }

  return {
    SRS_INTERVALS,
    formatDate,
    parseDate,
    addDays,
    todayStr,
    formatTimeHHMM,
    computeDefaultTimeWindow,
    getState,
    subscribe,
    ensureDayLog,
    setSelectedDate,
    updateProfileAndTargets,
    updateManualTargets,
    resetTargetsToTdee,
    getCustomFoods,
    saveCustomFood,
    updateCustomFood,
    deleteCustomFood,
    addMealItems,
    deleteMeal,
    addWater,
    toggleRestDay,
    addFavorite,
    deleteFavorite,
    addRecipe,
    deleteRecipe,
    logRecipeServing,
    addWorkout,
    deleteWorkout,
    addStudyBlock,
    deleteStudyBlock,
    setBodyweight,
    findSubjectByIdOrName,
    addSubject,
    updateSubject,
    deleteSubject,
    addChapter,
    setChapterStatus,
    completeSrsRevision,
    deleteChapter,
    getDueRevisions,
    addExam,
    pinExam,
    deleteExam,
    getPinnedExam,
    updateReminderSettings,
    toggleReminderItem,
    updateReminderTime,
    markReminderFired,
    calculateStreak,
    getStreakMeta,
    getWeeklyStreakStrip,
    applyStreakFreeze,
    undoLastAction,
    getTheme,
    setTheme,
    exportBackup,
    importBackup,
    resetAll
  };
})();
