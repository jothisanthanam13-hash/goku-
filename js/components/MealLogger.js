/**
 * MealLogger Component (100% Local Offline Tanglish + South Indian Nutrition Engine)
 * - Native Tanglish + English offline parser with phonetic normalization & Levenshtein fuzzy matching
 * - Editable Staged Meal Preview: direct gram input, 0.5×/1×/1.5×/2× buttons, 1-tap item swap
 *   (alternative chips + full DB selector), live (per100g * grams)/100 macro & micronutrient scaling
 * - 50+ ICMR-NIN Tamil Nadu & South Indian Staples DB with Tanglish alias search, Favorites & Recipe Lab
 * - Daily Micronutrients readout + Sticky MacroRing + Dynamic Hydration + Tactile Haptics
 */
window.MealLogger = (function () {
  let activeCategory = 'All';
  let searchQuery = '';
  let stagedItems = [];
  let parseNotice = '';
  let activeSubTab = 'database'; // 'manual' | 'database' | 'favorites' | 'recipelab'
  let showDailyMicros = true;

  // Manual Entry + Edit Custom Food form state
  let manualForm = {
    editingId: null,
    name: '',
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
    fiber: '',
    servingLabel: '',
    saveToList: false,
    saveTouched: false
  };

  function resetManualForm() {
    manualForm = {
      editingId: null,
      name: '',
      calories: '',
      protein: '',
      carbs: '',
      fats: '',
      fiber: '',
      servingLabel: '',
      saveToList: false,
      saveTouched: false
    };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function allFoods() {
    return window.getAllFoods ? window.getAllFoods() : (window.FIDDY_INDIAN_FOODS || []);
  }

  function getFoodById(id) {
    return allFoods().find((f) => f.id === id) || null;
  }

  /**
   * Computes live macros + micros for a staged item strictly via (per100gValue * totalGrams) / 100.
   */
  function computeStagedMetrics(it) {
    const grams = Math.max(1, Math.round(Number(it.grams) || 1));
    if (it.foodId) {
      const food = getFoodById(it.foodId);
      if (food) {
        const scaled = window.scaleFoodItem(food, grams, { cookingModifier: it.cookingModifier });
        const displayName = it.cookingModifier === 'fried'
          ? `${food.name} (Poricha / Fried)`
          : food.name;
        return {
          ...scaled,
          name: displayName,
          defaultServingGrams: food.defaultServingGrams || food.servingGrams || 100,
          servingLabel: `${grams}g`
        };
      }
    }
    // Fallback for custom Recipe Lab staged items
    const ratio = grams / Math.max(1, Number(it.baseWeight) || 100);
    return {
      foodId: null,
      name: it.name,
      weightGrams: grams,
      defaultServingGrams: it.baseWeight || 100,
      servingLabel: `${grams}g`,
      calories: Math.round((it.baseCal || 0) * ratio),
      protein_g: Math.round((it.basePro || 0) * ratio * 10) / 10,
      carbs_g: Math.round((it.baseCarbs || 0) * ratio * 10) / 10,
      fat_g: Math.round((it.baseFat || 0) * ratio * 10) / 10,
      fiber_g: Math.round((it.baseFiber || 0) * ratio * 10) / 10,
      micros: window.emptyMicros ? window.emptyMicros() : {}
    };
  }

  function computeStagedTotals() {
    const computed = stagedItems.map((it) => computeStagedMetrics(it));
    const calories = computed.reduce((s, c) => s + c.calories, 0);
    const protein_g = Math.round(computed.reduce((s, c) => s + c.protein_g, 0) * 10) / 10;
    const carbs_g = Math.round(computed.reduce((s, c) => s + c.carbs_g, 0) * 10) / 10;
    const fat_g = Math.round(computed.reduce((s, c) => s + c.fat_g, 0) * 10) / 10;
    const fiber_g = Math.round(computed.reduce((s, c) => s + c.fiber_g, 0) * 10) / 10;
    const micros = window.sumMicros ? window.sumMicros(computed) : {};
    return { computed, calories, protein_g, carbs_g, fat_g, fiber_g, micros };
  }

  function formatMicroVal(val, meta) {
    const num = Number(val) || 0;
    if (meta.decimals === 0) return String(Math.round(num));
    return num.toFixed(meta.decimals).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
  }

  function parseNaturalMeal(e) {
    if (e) e.preventDefault();
    const inputEl = document.getElementById('local-meal-prompt');
    const promptText = inputEl ? inputEl.value.trim() : '';
    if (!promptText) {
      window.FiddyApp.toast('Describe your meal in Tanglish or English (e.g., rendu idli kooda sambar)');
      return;
    }

    parseNotice = '';
    const result = window.FiddyLocalParser.parseMealTextWithDetails
      ? window.FiddyLocalParser.parseMealTextWithDetails(promptText)
      : { items: window.FiddyLocalParser.parseMealText(promptText), unrecognized: [] };
    const items = result.items || [];
    const unrecognized = result.unrecognized || [];

    if (items.length > 0) {
      stagedItems = items.map((it, idx) => ({
        uid: 'stg_' + Date.now() + '_' + idx,
        foodId: it.foodId || null,
        name: it.name,
        servingLabel: it.servingLabel,
        grams: Math.max(1, Math.round(Number(it.weightGrams) || 100)),
        baseWeight: Math.max(1, Math.round(Number(it.weightGrams) || 100)),
        baseCal: Math.max(0, Math.round(Number(it.calories) || 0)),
        basePro: Math.max(0, Number(it.protein_g) || 0),
        baseCarbs: Math.max(0, Number(it.carbs_g) || 0),
        baseFat: Math.max(0, Number(it.fat_g) || 0),
        baseFiber: Math.max(0, Number(it.fiber_g) || 0),
        cookingModifier: it.cookingModifier || null,
        matchType: it.matchType || 'exact',
        matchedInput: it.matchedInput || '',
        alternatives: Array.isArray(it.alternatives) ? it.alternatives : []
      }));
      if (inputEl) inputEl.value = '';
      if (unrecognized.length > 0) {
        parseNotice = `Unrecognized item${unrecognized.length > 1 ? 's' : ''} skipped (strict match): "${unrecognized.join('", "')}" — search the 245+ food DB below or swap in preview.`;
      }
      window.FiddyApp.haptic('tap');
    } else {
      stagedItems = [];
      parseNotice = `No exact match found for "${promptText}" — try Tanglish or English foods like "kaaramani kulambu rice with vaththal", "2 tbsp pb + 2 slices brown bread", "3 milk bikis + 1 scoop whey", or search the 245+ food DB below.`;
      window.FiddyApp.haptic('tick');
    }
    render();
  }

  function updateLiveStagedDom(uid) {
    const item = stagedItems.find((i) => i.uid === uid);
    if (!item) return;
    const m = computeStagedMetrics(item);
    const rowMeta = document.getElementById(`stg-meta-${uid}`);
    if (rowMeta) {
      rowMeta.innerHTML = `${m.weightGrams}g · <strong class="text-[#111111]">${m.calories} kcal</strong> · P ${m.protein_g}g · C ${m.carbs_g}g · F ${m.fat_g}g · Fib ${m.fiber_g}g`;
    }

    const totals = computeStagedTotals();
    const totHeader = document.getElementById('stg-total-macros');
    if (totHeader) {
      totHeader.innerHTML = `Total: <strong class="text-[#111111]">${totals.calories} kcal</strong> · P ${totals.protein_g}g · C ${totals.carbs_g}g · F ${totals.fat_g}g · Fib ${totals.fiber_g}g`;
    }

    const microGrid = document.getElementById('stg-micro-grid');
    if (microGrid && window.FIDDY_MICRO_META) {
      microGrid.innerHTML = renderMicroPillsHtml(totals.micros);
    }
  }

  function setStagedGrams(uid, rawGrams, liveOnly) {
    const item = stagedItems.find((i) => i.uid === uid);
    if (!item) return;
    const parsed = parseFloat(rawGrams);
    if (isNaN(parsed) || parsed <= 0) return;
    item.grams = Math.max(1, Math.min(3000, Math.round(parsed)));
    if (liveOnly) {
      updateLiveStagedDom(uid);
    } else {
      window.FiddyApp.haptic('tick');
      render();
    }
  }

  function setStagedMultiplier(uid, mult) {
    const item = stagedItems.find((i) => i.uid === uid);
    if (!item) return;
    const food = item.foodId ? getFoodById(item.foodId) : null;
    const refGrams = food ? (food.defaultServingGrams || food.servingGrams || 100) : (item.baseWeight || 100);
    item.grams = Math.max(5, Math.round(refGrams * Number(mult)));
    window.FiddyApp.haptic('tick');
    render();
  }

  function swapStagedFood(uid, newFoodId) {
    const item = stagedItems.find((i) => i.uid === uid);
    const nextFood = getFoodById(newFoodId);
    if (!item || !nextFood) return;
    const prevFoodId = item.foodId;
    item.foodId = nextFood.id;
    item.name = nextFood.name;
    item.grams = nextFood.defaultServingGrams || nextFood.servingGrams || 100;
    item.cookingModifier = null;
    item.matchType = 'exact';
    // Put previous food into alternatives so user can undo swap in 1 tap
    if (prevFoodId && prevFoodId !== newFoodId) {
      item.alternatives = [prevFoodId, ...item.alternatives.filter((id) => id !== newFoodId && id !== prevFoodId)].slice(0, 3);
    }
    window.FiddyApp.haptic('tap');
    render();
  }

  function removeStagedItem(uid) {
    stagedItems = stagedItems.filter((i) => i.uid !== uid);
    window.FiddyApp.haptic('tick');
    render();
  }

  function commitStagedItems() {
    if (!stagedItems.length) return;
    const finalItems = stagedItems.map((it) => {
      const m = computeStagedMetrics(it);
      return {
        foodId: m.foodId,
        name: m.name,
        servingLabel: `${m.weightGrams}g`,
        weightGrams: m.weightGrams,
        calories: m.calories,
        protein_g: m.protein_g,
        carbs_g: m.carbs_g,
        fat_g: m.fat_g,
        fiber_g: m.fiber_g,
        micros: m.micros
      };
    });
    window.FiddyStore.addMealItems(finalItems);
    stagedItems = [];
    window.FiddyApp.haptic('meal');
    window.FiddyApp.toast(`Logged ${finalItems.length} meal item${finalItems.length > 1 ? 's' : ''}`, { undoable: true });
  }

  function logLocalFood(foodId) {
    const food = getFoodById(foodId);
    if (!food) return;
    const qtyInput = document.getElementById(`food-qty-${foodId}`);
    const qty = Math.max(0.25, Number(qtyInput ? qtyInput.value : 1) || 1);
    const grams = Math.round((food.defaultServingGrams || food.servingGrams) * qty);
    const scaled = window.scaleFoodItem(food, grams);
    window.FiddyStore.addMealItems([{
      ...scaled,
      servingLabel: qty === 1 ? `${food.servingLabel} (${grams}g)` : `${qty}× ${food.servingLabel} (${grams}g)`
    }]);
    window.FiddyApp.haptic('meal');
    window.FiddyApp.toast(`Added ${food.name} (${scaled.calories} kcal)`, { undoable: true });
  }

  function stageLocalFood(foodId) {
    const food = getFoodById(foodId);
    if (!food) return;
    const grams = food.defaultServingGrams || food.servingGrams || 100;
    const scaled = window.scaleFoodItem(food, grams);
    stagedItems.push({
      uid: 'stg_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      foodId: food.id,
      name: food.name,
      servingLabel: `${grams}g`,
      grams,
      baseWeight: grams,
      baseCal: scaled.calories,
      basePro: scaled.protein_g,
      baseCarbs: scaled.carbs_g,
      baseFat: scaled.fat_g,
      baseFiber: scaled.fiber_g,
      cookingModifier: null,
      matchType: 'exact',
      matchedInput: food.name,
      alternatives: []
    });
    window.FiddyApp.haptic('tap');
    render();
  }

  function logFavorite(favId) {
    const st = window.FiddyStore.getState();
    const fav = st.favorites.find((f) => f.id === favId);
    if (!fav) return;
    window.FiddyStore.addMealItems([fav]);
    window.FiddyApp.haptic('meal');
    window.FiddyApp.toast(`Quick-logged ${fav.name}`, { undoable: true });
  }

  function starMeal(mealId) {
    const st = window.FiddyStore.getState();
    const log = st.dailyLogs[st.selectedDate];
    const meal = log && log.meals.find((m) => m.id === mealId);
    if (!meal) return;
    const added = window.FiddyStore.addFavorite(meal);
    window.FiddyApp.haptic('tap');
    window.FiddyApp.toast(added ? 'Saved to Favorites' : 'Already in Favorites');
  }

  function quickAddWater(ml) {
    window.FiddyStore.addWater(ml);
    window.FiddyApp.haptic('tap');
    window.FiddyApp.toast(`+${ml}ml water logged`, { undoable: true });
  }

  function renderMicroPillsHtml(micros) {
    return (window.FIDDY_MICRO_META || []).map((meta) => {
      const val = (micros && micros[meta.key]) || 0;
      return `
        <div class="px-2 py-1 bg-white border border-[#E5E5E5] rounded-md flex items-center justify-between gap-1">
          <span class="text-[10px] text-[#666666] truncate">${meta.short}</span>
          <span class="text-[10px] font-mono tabular-nums font-medium text-[#111111]">${formatMicroVal(val, meta)}${meta.unit}</span>
        </div>
      `;
    }).join('');
  }

  // ==================== MANUAL CALORIE & MACRO ENTRY + CUSTOM FOOD MEMORY ====================
  function onManualNameInput(val) {
    manualForm.name = val;
    const hasName = val.trim().length > 0;
    if (!manualForm.saveTouched && !manualForm.editingId) {
      manualForm.saveToList = hasName;
      const cb = document.getElementById('manual-save-checkbox');
      if (cb) cb.checked = hasName;
    }
  }

  function onManualFieldInput(field, val) {
    manualForm[field] = val;
  }

  function onManualSaveToggle(checked) {
    manualForm.saveToList = Boolean(checked);
    manualForm.saveTouched = true;
  }

  function submitManualEntry(e) {
    if (e) e.preventDefault();
    const rawName = String(manualForm.name || '').trim();
    const calories = Math.round(Number(manualForm.calories));
    if (isNaN(calories) || calories <= 0) {
      window.FiddyApp.toast('Enter valid calories (kcal)');
      return;
    }

    const protein_g = Math.max(0, Math.round((Number(manualForm.protein) || 0) * 10) / 10);
    const carbs_g = Math.max(0, Math.round((Number(manualForm.carbs) || 0) * 10) / 10);
    const fat_g = Math.max(0, Math.round((Number(manualForm.fats) || 0) * 10) / 10);
    const fiber_g = Math.max(0, Math.round((Number(manualForm.fiber) || 0) * 10) / 10);
    const servingLabel = String(manualForm.servingLabel || '').trim() || '1 serving';
    const displayName = rawName || 'Quick Entry';

    // Editing an existing custom food in fiddy_custom_foods
    if (manualForm.editingId) {
      const updated = window.FiddyStore.updateCustomFood(manualForm.editingId, {
        name: displayName,
        calories,
        protein: protein_g,
        carbs: carbs_g,
        fats: fat_g,
        fiber: fiber_g,
        servingLabel
      });
      resetManualForm();
      activeSubTab = 'database';
      window.FiddyApp.haptic('confirm');
      window.FiddyApp.toast(updated ? `Updated "${updated.name}" in Food DB` : 'Custom food updated');
      render();
      return;
    }

    // Optionally save to persistent fiddy_custom_foods memory
    let savedFood = null;
    if (manualForm.saveToList && rawName) {
      savedFood = window.FiddyStore.saveCustomFood({
        name: rawName,
        calories,
        protein: protein_g,
        carbs: carbs_g,
        fats: fat_g,
        fiber: fiber_g,
        servingLabel
      });
    }

    const weightGrams = savedFood ? savedFood.defaultServingGrams : 100;
    window.FiddyStore.addMealItems([{
      foodId: savedFood ? savedFood.id : null,
      name: displayName,
      servingLabel,
      weightGrams,
      calories,
      protein_g,
      carbs_g,
      fat_g,
      fiber_g,
      micros: window.emptyMicros ? window.emptyMicros() : null
    }]);

    resetManualForm();
    window.FiddyApp.haptic('meal');
    window.FiddyApp.toast(
      savedFood
        ? `Logged ${displayName} (${calories} kcal) & saved to Food DB`
        : `Logged ${displayName} (${calories} kcal)`,
      { undoable: true }
    );
    render();
  }

  function startEditCustomFood(foodId) {
    const food = getFoodById(foodId);
    if (!food || !food.isCustom) return;
    const s = window.scaleFoodItem(food, food.defaultServingGrams);
    manualForm = {
      editingId: food.id,
      name: food.name,
      calories: String(s.calories),
      protein: s.protein_g ? String(s.protein_g) : '',
      carbs: s.carbs_g ? String(s.carbs_g) : '',
      fats: s.fat_g ? String(s.fat_g) : '',
      fiber: s.fiber_g ? String(s.fiber_g) : '',
      servingLabel: food.servingLabel || '1 serving',
      saveToList: true,
      saveTouched: true
    };
    activeSubTab = 'manual';
    window.FiddyApp.haptic('tap');
    render();
  }

  function cancelEditCustomFood() {
    resetManualForm();
    activeSubTab = 'database';
    window.FiddyApp.haptic('tick');
    render();
  }

  function deleteCustomFood(foodId) {
    const food = getFoodById(foodId);
    if (!food || !food.isCustom) return;
    if (!confirm(`Delete custom food "${food.name}" from your Food DB?`)) return;
    window.FiddyStore.deleteCustomFood(foodId);
    if (manualForm.editingId === foodId) resetManualForm();
    window.FiddyApp.haptic('tap');
    window.FiddyApp.toast(`Removed "${food.name}" from Food DB`);
    render();
  }

  function openManualTab() {
    activeSubTab = 'manual';
    window.FiddyApp.haptic('tick');
    render();
    setTimeout(() => {
      const el = document.getElementById('manual-food-name');
      if (el) el.focus();
    }, 40);
  }

  function renderFoodOptionsHtml(selectedFoodId) {
    const foods = allFoods();
    const grouped = {};
    foods.forEach((f) => {
      if (!grouped[f.category]) grouped[f.category] = [];
      grouped[f.category].push(f);
    });
    return Object.keys(grouped).map((cat) => `
      <optgroup label="${escapeHtml(cat)}">
        ${grouped[cat].map((f) => `
          <option value="${f.id}" ${f.id === selectedFoodId ? 'selected' : ''}>${escapeHtml(f.name)} (${f.defaultServingGrams}g)</option>
        `).join('')}
      </optgroup>
    `).join('');
  }

  function render() {
    const host = document.getElementById('view-nutrition');
    if (!host) return;
    const st = window.FiddyStore.getState();
    const log = window.FiddyStore.ensureDayLog(st.selectedDate);
    const summary = window.FiddyMath.computeDaySummary(log, st.targets, st.profile);

    const foodsList = allFoods();
    const customFoodsCount = foodsList.filter((f) => f.isCustom).length;
    const baseCategories = window.FIDDY_FOOD_CATEGORIES || [
      'All', 'Breakfast & Tiffin', 'Rice Dishes', 'Kulambu & Curries',
      'Poriyal & Sides', 'Flatbreads', 'Eggs, Meat & Protein', 'Millets, Snacks & Drinks'
    ];
    const categories = customFoodsCount > 0
      ? ['All', 'Custom', ...baseCategories.filter((c) => c !== 'All' && c !== 'Custom')]
      : baseCategories;
    if (activeCategory === 'Custom' && customFoodsCount === 0) activeCategory = 'All';

    const qLower = searchQuery.trim().toLowerCase();
    const qNorm = qLower && window.FiddyLocalParser.normalizeText ? window.FiddyLocalParser.normalizeText(qLower) : qLower;

    const filteredFoods = foodsList.filter((f) => {
      const catOk = activeCategory === 'All' || f.category === activeCategory || (activeCategory === 'Custom' && f.isCustom);
      if (!qLower) return catOk;
      const inName = f.name.toLowerCase().includes(qLower);
      const inCat = f.category.toLowerCase().includes(qLower);
      const inAlias = (f.aliases || []).some((a) => {
        const al = a.toLowerCase();
        return al.includes(qLower) || (qNorm && al.includes(qNorm));
      });
      return catOk && (inName || inCat || inAlias);
    });

    // ==================== EDITABLE STAGED MEAL PREVIEW ====================
    let stagedHtml = '';
    if (stagedItems.length > 0) {
      const totals = computeStagedTotals();

      stagedHtml = `
        <div class="p-4 bg-[#F9F9F8] border border-[#111111] rounded-xl space-y-3">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-semibold text-[#111111]">Editable Meal Preview</span>
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-white border border-[#E5E5E5] text-[#10B981]">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>Tanglish + ICMR-NIN
                </span>
              </div>
              <div id="stg-total-macros" class="text-[11px] font-mono tabular-nums text-[#666666] mt-1">
                Total: <strong class="text-[#111111]">${totals.calories} kcal</strong> · P ${totals.protein_g}g · C ${totals.carbs_g}g · F ${totals.fat_g}g · Fib ${totals.fiber_g}g
              </div>
            </div>
            <button type="button" onclick="MealLogger.clearStaged()" class="text-[11px] text-[#666666] hover:text-[#111111] px-2 py-1">Discard</button>
          </div>

          <!-- Staged Items List with Direct Gram Input + 1-Tap Food Swap -->
          <div class="space-y-2.5">
            ${stagedItems.map((it, idx) => {
              const m = totals.computed[idx];
              const food = it.foodId ? getFoodById(it.foodId) : null;
              const defG = food ? (food.defaultServingGrams || food.servingGrams || 100) : it.baseWeight;
              const altFoods = (it.alternatives || []).map((id) => getFoodById(id)).filter(Boolean);

              return `
                <div class="p-3 bg-white border border-[#E5E5E5] rounded-lg space-y-2">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex-1 min-w-[170px]">
                      ${food ? `
                        <div class="flex items-center gap-1.5">
                          <select aria-label="Swap matched food item"
                            onchange="MealLogger.swapFood('${it.uid}', this.value)"
                            class="w-full max-w-[270px] px-2 py-1 text-xs font-medium text-[#111111] bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-md outline-none">
                            ${renderFoodOptionsHtml(it.foodId)}
                          </select>
                          ${it.matchType === 'fuzzy' ? `
                            <span class="shrink-0 px-1.5 py-0.5 text-[9px] font-mono rounded bg-[#F9F9F8] border border-[#E5E5E5] text-[#F59E0B]" title="Fuzzy matched from: ${escapeHtml(it.matchedInput)}">
                              Fuzzy
                            </span>
                          ` : ''}
                          ${it.cookingModifier === 'fried' ? `
                            <span class="shrink-0 px-1.5 py-0.5 text-[9px] font-mono rounded bg-[#F9F9F8] border border-[#E5E5E5] text-[#F59E0B]">
                              +Poricha Oil
                            </span>
                          ` : ''}
                        </div>
                      ` : `
                        <div class="text-xs font-medium text-[#111111]">${escapeHtml(m.name)}</div>
                      `}
                      <div id="stg-meta-${it.uid}" class="text-[11px] text-[#666666] font-mono tabular-nums mt-1">
                        ${m.weightGrams}g · <strong class="text-[#111111]">${m.calories} kcal</strong> · P ${m.protein_g}g · C ${m.carbs_g}g · F ${m.fat_g}g · Fib ${m.fiber_g}g
                      </div>
                    </div>

                    <!-- Direct Grams Editor + Remove -->
                    <div class="flex items-center gap-1.5 shrink-0">
                      <div class="flex items-center bg-[#F9F9F8] border border-[#E5E5E5] focus-within:border-[#111111] rounded-md px-1.5 py-0.5">
                        <input type="number" min="1" max="3000" step="5" value="${it.grams}"
                          aria-label="Edit grams for ${escapeHtml(m.name)}"
                          oninput="MealLogger.setGrams('${it.uid}', this.value, true)"
                          onchange="MealLogger.setGrams('${it.uid}', this.value, false)"
                          class="w-14 text-right text-xs font-mono tabular-nums bg-transparent text-[#111111] outline-none py-0.5">
                        <span class="text-[10px] font-mono text-[#666666] pl-0.5 pr-1">g</span>
                      </div>
                      <button type="button" onclick="MealLogger.removeStaged('${it.uid}')" aria-label="Remove item" class="p-1.5 text-[#666666] hover:text-[#EF4444]">
                        <i data-lucide="x" class="w-3.5 h-3.5"></i>
                      </button>
                    </div>
                  </div>

                  <!-- Quick Multipliers + 1-Tap Alternative Swap Chips -->
                  <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#E5E5E5]">
                    <div class="flex items-center gap-1">
                      ${[0.5, 1, 1.5, 2].map((mult) => {
                        const targetG = Math.round(defG * mult);
                        const active = Math.abs(it.grams - targetG) <= 2;
                        return `
                          <button type="button" onclick="MealLogger.setMult('${it.uid}', ${mult})"
                            class="px-2 py-0.5 text-[10px] font-mono tabular-nums rounded border transition ${active ? 'bg-[#111111] text-white border-[#111111]' : 'bg-[#F9F9F8] text-[#111111] border-[#E5E5E5]'}">
                            ${mult}×
                          </button>
                        `;
                      }).join('')}
                    </div>

                    ${altFoods.length > 0 ? `
                      <div class="flex flex-wrap items-center gap-1">
                        <span class="text-[10px] text-[#666666]">Swap:</span>
                        ${altFoods.map((alt) => `
                          <button type="button" onclick="MealLogger.swapFood('${it.uid}', '${alt.id}')"
                            class="px-2 py-0.5 text-[10px] bg-[#F9F9F8] hover:border-[#111111] text-[#111111] border border-[#E5E5E5] rounded-full transition truncate max-w-[130px]">
                            ${escapeHtml(alt.name.replace(/\s*\(.*?\)/g, ''))}
                          </button>
                        `).join('')}
                      </div>
                    ` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Staged Meal Micronutrients Breakdown -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between">
              <span class="text-[10px] font-semibold uppercase tracking-wider text-[#666666]">Meal Micronutrients (Scaled per Gram)</span>
              <span class="text-[10px] font-mono text-[#666666]">(per100g × g) / 100</span>
            </div>
            <div id="stg-micro-grid" class="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              ${renderMicroPillsHtml(totals.micros)}
            </div>
          </div>

          <div class="flex justify-end pt-1">
            <button type="button" onclick="MealLogger.commitStaged()"
              class="px-4 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
              Log Meal (${stagedItems.length} item${stagedItems.length > 1 ? 's' : ''})
            </button>
          </div>
        </div>
      `;
    }

    // ==================== SUB-TAB LIBRARY (MANUAL / DB / FAVORITES / RECIPE LAB) ====================
    let libraryHtml = '';
    if (activeSubTab === 'manual') {
      const isEditing = Boolean(manualForm.editingId);
      libraryHtml = `
        <form onsubmit="MealLogger.submitManual(event)" class="p-4 bg-white border border-[#E5E5E5] rounded-xl space-y-3.5">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h4 class="text-xs font-semibold text-[#111111]">${isEditing ? 'Edit Saved Custom Food' : 'Manual Calorie & Macro Entry'}</h4>
              <p class="text-[11px] text-[#666666] mt-0.5">
                ${isEditing
                  ? 'Changes immediately sync with the Food DB, Tanglish/English Meal Parser, and Ctrl+K Quick Log.'
                  : 'Log any packaged food or restaurant meal directly. Named entries automatically save to your local Food DB.'}
              </p>
            </div>
            ${isEditing ? `
              <button type="button" onclick="MealLogger.cancelEditCustom()"
                class="text-[11px] text-[#666666] hover:text-[#111111] px-2 py-1 shrink-0">Cancel</button>
            ` : ''}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div class="sm:col-span-7">
              <label for="manual-food-name" class="text-[10px] font-medium text-[#666666] block mb-1">Food / Meal Name <span class="font-normal opacity-75">(optional · defaults to Quick Entry)</span></label>
              <input type="text" id="manual-food-name" value="${escapeHtml(manualForm.name)}"
                oninput="MealLogger.onManualName(this.value)"
                placeholder="e.g., Amul Kool Protein Shake, Hostel Veg Thali"
                class="w-full px-3 py-2 text-xs bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
            <div class="sm:col-span-5">
              <label for="manual-food-serving" class="text-[10px] font-medium text-[#666666] block mb-1">Serving Size / Label <span class="font-normal opacity-75">(optional)</span></label>
              <input type="text" id="manual-food-serving" value="${escapeHtml(manualForm.servingLabel)}"
                oninput="MealLogger.onManualField('servingLabel', this.value)"
                placeholder="1 serving (or e.g. 1 bottle, 250ml, 1 bar)"
                class="w-full px-3 py-2 text-xs bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <div class="col-span-2 sm:col-span-1">
              <label for="manual-food-cal" class="text-[10px] font-semibold text-[#111111] block mb-1">Calories (kcal) *</label>
              <input type="number" id="manual-food-cal" required min="1" max="10000" step="1"
                value="${escapeHtml(manualForm.calories)}"
                oninput="MealLogger.onManualField('calories', this.value)"
                placeholder="450"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#111111]/40 focus:border-[#111111] rounded-lg outline-none">
            </div>
            <div>
              <label for="manual-food-pro" class="text-[10px] text-[#666666] block mb-1">Protein (g)</label>
              <input type="number" id="manual-food-pro" min="0" max="500" step="0.1"
                value="${escapeHtml(manualForm.protein)}"
                oninput="MealLogger.onManualField('protein', this.value)"
                placeholder="0"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
            <div>
              <label for="manual-food-carbs" class="text-[10px] text-[#666666] block mb-1">Carbs (g)</label>
              <input type="number" id="manual-food-carbs" min="0" max="1000" step="0.1"
                value="${escapeHtml(manualForm.carbs)}"
                oninput="MealLogger.onManualField('carbs', this.value)"
                placeholder="0"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
            <div>
              <label for="manual-food-fats" class="text-[10px] text-[#666666] block mb-1">Fats (g)</label>
              <input type="number" id="manual-food-fats" min="0" max="500" step="0.1"
                value="${escapeHtml(manualForm.fats)}"
                oninput="MealLogger.onManualField('fats', this.value)"
                placeholder="0"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
            <div>
              <label for="manual-food-fiber" class="text-[10px] text-[#666666] block mb-1">Fiber (g)</label>
              <input type="number" id="manual-food-fiber" min="0" max="200" step="0.1"
                value="${escapeHtml(manualForm.fiber)}"
                oninput="MealLogger.onManualField('fiber', this.value)"
                placeholder="0"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#E5E5E5]">
            ${!isEditing ? `
              <label class="inline-flex items-center gap-2 cursor-pointer select-none">
                <input type="checkbox" id="manual-save-checkbox"
                  ${manualForm.saveToList ? 'checked' : ''}
                  onchange="MealLogger.onManualSaveToggle(this.checked)"
                  class="w-3.5 h-3.5 rounded accent-[#111111]">
                <span class="text-xs text-[#111111]">Save to Food List <span class="text-[11px] text-[#666666]">(auto-recognized in parser &amp; ⌘K)</span></span>
              </label>
            ` : `<span class="text-[11px] text-[#666666] font-mono">Stored in fiddy_custom_foods</span>`}

            <button type="submit"
              class="px-4 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg flex items-center gap-1.5 transition shrink-0">
              <i data-lucide="${isEditing ? 'check' : 'plus'}" class="w-3.5 h-3.5"></i>
              <span>${isEditing ? 'Save Changes' : 'Log Entry'}</span>
            </button>
          </div>
        </form>
      `;
    } else if (activeSubTab === 'database') {
      libraryHtml = `
        <div class="space-y-3">
          <div class="relative">
            <i data-lucide="search" class="w-3.5 h-3.5 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input type="text" id="food-db-search" value="${escapeHtml(searchQuery)}"
              oninput="MealLogger.setSearch(this.value)"
              placeholder="Search custom, Tanglish or English: thosai, eral, apple, pb, milk bikis, whey..."
              class="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
          </div>
          <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            ${categories.map((cat) => `
              <button type="button" onclick="MealLogger.setCategory('${cat}')"
                class="shrink-0 px-2.5 py-1 text-[11px] font-medium rounded-md border transition ${activeCategory === cat ? 'bg-[#111111] text-white border-[#111111]' : 'bg-white text-[#666666] border-[#E5E5E5] hover:text-[#111111]'}">
                ${cat === 'Custom' ? `Custom (${customFoodsCount})` : cat}
              </button>
            `).join('')}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[420px] overflow-y-auto pr-1">
            ${filteredFoods.length === 0
              ? `<p class="col-span-full text-xs text-[#666666] py-6 text-center">No matching food items found. Use <button type="button" onclick="MealLogger.openManual()" class="underline text-[#111111] font-medium">Manual Entry</button> to add &amp; save it.</p>`
              : filteredFoods.map((f) => {
                const s = window.scaleFoodItem(f, f.defaultServingGrams);
                return `
                  <div class="p-3 bg-white border border-[#E5E5E5] rounded-lg flex items-center justify-between gap-2">
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 min-w-0">
                        <span class="text-xs font-medium text-[#111111] truncate">${escapeHtml(f.name)}</span>
                        ${f.isCustom ? `
                          <span class="shrink-0 px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wide rounded bg-[#F9F9F8] border border-[#10B981]/50 text-[#10B981]">Custom</span>
                        ` : ''}
                      </div>
                      <div class="text-[11px] text-[#666666] font-mono tabular-nums mt-0.5">
                        ${escapeHtml(f.servingLabel)}${f.isCustom ? '' : ` (${f.defaultServingGrams}g)`} · <span class="text-[#111111] font-medium">${s.calories} kcal</span>
                      </div>
                      <div class="text-[10px] text-[#666666] font-mono tabular-nums">
                        P ${s.protein_g}g · C ${s.carbs_g}g · F ${s.fat_g}g${f.isCustom ? (s.fiber_g > 0 ? ` · Fib ${s.fiber_g}g` : '') : ` · Ca ${Math.round(s.micros.calcium_mg)}mg · Fe ${s.micros.iron_mg}mg`}
                      </div>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                      ${f.isCustom ? `
                        <button type="button" onclick="MealLogger.editCustom('${f.id}')" title="Edit custom food" aria-label="Edit ${escapeHtml(f.name)}"
                          class="p-1.5 text-[#666666] hover:text-[#111111] rounded-md transition">
                          <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                        </button>
                        <button type="button" onclick="MealLogger.deleteCustom('${f.id}')" title="Delete custom food" aria-label="Delete ${escapeHtml(f.name)}"
                          class="p-1.5 text-[#666666] hover:text-[#EF4444] rounded-md transition">
                          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                        </button>
                      ` : ''}
                      <input type="number" id="food-qty-${f.id}" value="1" min="0.25" max="10" step="0.5"
                        aria-label="Servings for ${escapeHtml(f.name)}"
                        class="w-11 px-1 py-1.5 text-center text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] rounded-md outline-none">
                      <button type="button" onclick="MealLogger.logLocal('${f.id}')"
                        class="px-2.5 py-1.5 bg-[#111111] hover:bg-[#333333] text-white text-[11px] font-medium rounded-md transition">
                        + Log
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
          </div>
        </div>
      `;
    } else if (activeSubTab === 'favorites') {
      libraryHtml = `
        <div class="space-y-2">
          ${st.favorites.length === 0
            ? `<p class="text-xs text-[#666666] py-6 text-center">Star any logged meal to build your 1-tap Favorites.</p>`
            : st.favorites.map((fav) => `
              <div class="p-3 bg-white border border-[#E5E5E5] rounded-lg flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-medium text-[#111111] truncate">${escapeHtml(fav.name)}</div>
                  <div class="text-[11px] text-[#666666] font-mono tabular-nums mt-0.5">
                    ${fav.calories} kcal · P ${fav.protein_g}g · C ${fav.carbs_g}g · F ${fav.fat_g}g
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" onclick="MealLogger.logFav('${fav.id}')"
                    class="px-3 py-1.5 bg-[#111111] hover:bg-[#333333] text-white text-[11px] font-medium rounded-md transition">
                    1-Tap Log
                  </button>
                  <button type="button" onclick="FiddyStore.deleteFavorite('${fav.id}')"
                    class="p-1.5 text-[#666666] hover:text-[#EF4444]">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>
            `).join('')}
        </div>
      `;
    } else {
      libraryHtml = window.RecipeLab.renderHtml();
    }

    const waterPct = Math.min(100, Math.round((summary.waterMl / Math.max(1000, summary.waterTargetMl)) * 100));
    const dailyMicros = summary.microsIn || (window.emptyMicros ? window.emptyMicros() : {});

    const tanglishExamples = [
      'kaaramani kulambu rice with vaththal',
      'rendu idli kooda oru karandi sambar apram rendu avicha muttai',
      'oru kal dosa, konjam thengai chutney, oru tumbler filter coffee'
    ];

    host.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-end justify-between gap-2 border-b border-[#E5E5E5] pb-3">
          <div>
            <h2 class="text-lg font-semibold tracking-tight text-[#111111]">Nutrition Engine</h2>
            <p class="text-xs text-[#666666]">Tanglish & English offline meal parser, 245+ Indian, Tamil Nadu & global ICMR-NIN/USDA foods, micronutrients & hydration.</p>
          </div>
          <span class="text-[11px] font-mono tabular-nums text-[#666666]">${st.selectedDate}</span>
        </div>

        <!-- Widescreen Split-Screen Layout -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <!-- RIGHT COLUMN (Sticky on Desktop) -->
          <div class="lg:col-span-5 lg:order-2 lg:sticky lg:top-6 space-y-4">
            <!-- Macro Ring Card with generous top padding -->
            <div class="editorial-card pt-7 pb-5 px-5 overflow-visible">
              <div id="nutrition-macro-ring" class="pt-1 overflow-visible"></div>
            </div>

            <!-- Dynamic Hydration Counter -->
            <div class="editorial-card p-4 space-y-2.5">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-1.5">
                  <i data-lucide="droplets" class="w-3.5 h-3.5 text-[#10B981]"></i>
                  <span class="text-xs font-semibold text-[#111111]">Dynamic Hydration</span>
                </div>
                <span class="font-mono tabular-nums text-xs font-semibold text-[#111111]">
                  ${(summary.waterMl / 1000).toFixed(2)} <span class="font-normal text-[#666666]">/ ${(summary.waterTargetMl / 1000).toFixed(2)}L</span>
                </span>
              </div>
              <div class="h-1.5 w-full bg-[#ECECEB] rounded-full overflow-hidden">
                <div class="h-full rounded-full transition-all duration-300" style="width:${waterPct}%; background-color:${waterPct >= 95 ? '#10B981' : 'var(--ink-primary)'};"></div>
              </div>
              <div class="flex items-center justify-between gap-2 pt-0.5">
                <span class="text-[10px] font-mono text-[#666666]">
                  Base ${(summary.waterBaseMl / 1000).toFixed(2)}L${summary.waterSweatBonusMl > 0 ? ` + ${(summary.waterSweatBonusMl / 1000).toFixed(2)}L sweat` : ''}
                </span>
                <div class="flex items-center gap-1.5">
                  <button type="button" onclick="MealLogger.addWater(250)"
                    class="px-2.5 py-1 text-[11px] font-mono font-medium bg-white border border-[#E5E5E5] hover:border-[#111111] text-[#111111] rounded-md transition">+250ml</button>
                  <button type="button" onclick="MealLogger.addWater(500)"
                    class="px-2.5 py-1 text-[11px] font-mono font-medium bg-[#111111] hover:bg-[#333333] text-white rounded-md transition">+500ml</button>
                </div>
              </div>
            </div>

            <!-- Daily Micronutrients Breakdown -->
            <div class="editorial-card p-4 space-y-2.5">
              <button type="button" onclick="MealLogger.toggleMicros()"
                class="w-full flex items-center justify-between text-left">
                <div class="flex items-center gap-1.5">
                  <i data-lucide="sparkles" class="w-3.5 h-3.5 text-[#111111]"></i>
                  <span class="text-xs font-semibold text-[#111111]">Daily Micronutrients (ICMR-NIN)</span>
                </div>
                <span class="text-[10px] font-mono text-[#666666]">${showDailyMicros ? 'Hide' : 'Show'}</span>
              </button>
              ${showDailyMicros ? `
                <div class="grid grid-cols-2 gap-2 pt-1">
                  ${(window.FIDDY_MICRO_META || []).map((meta) => {
                    const val = Number(dailyMicros[meta.key]) || 0;
                    const pct = Math.min(100, Math.round((val / meta.rda) * 100));
                    const isSodiumHigh = meta.key === 'sodium_mg' && val > meta.rda;
                    const barColor = isSodiumHigh ? '#EF4444' : pct >= 80 ? '#10B981' : 'var(--ink-primary)';
                    return `
                      <div class="p-2 bg-white border border-[#E5E5E5] rounded-lg space-y-1">
                        <div class="flex items-center justify-between gap-1">
                          <span class="text-[10px] font-medium text-[#111111]">${meta.short}</span>
                          <span class="text-[10px] font-mono tabular-nums text-[#666666]">
                            <strong class="text-[#111111]">${formatMicroVal(val, meta)}</strong>/${meta.rda}${meta.unit}
                          </span>
                        </div>
                        <div class="h-1 w-full bg-[#ECECEB] rounded-full overflow-hidden">
                          <div class="h-full rounded-full" style="width:${pct}%; background-color:${barColor};"></div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : ''}
            </div>

            <!-- Logged Meals Feed -->
            <div class="editorial-card p-5 space-y-3">
              <div class="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
                <h3 class="text-xs font-semibold text-[#111111]">Logged Meals (${log.meals.length})</h3>
                <span class="font-mono tabular-nums text-xs text-[#666666]">${summary.caloriesIn} kcal · ${summary.proteinIn}g P</span>
              </div>
              ${log.meals.length === 0
                ? `<p class="text-xs text-[#666666] py-5 text-center">No meals logged for ${st.selectedDate}. Type a Tanglish or English meal or tap any staple.</p>`
                : `<div class="divide-y divide-[#E5E5E5] max-h-[340px] overflow-y-auto pr-1">
                    ${log.meals.map((m) => `
                      <div class="py-2.5 flex items-center justify-between gap-2">
                        <div class="min-w-0">
                          <div class="text-xs font-medium text-[#111111] truncate">${escapeHtml(m.name)}</div>
                          <div class="text-[11px] text-[#666666] font-mono tabular-nums mt-0.5">
                            ${escapeHtml(m.servingLabel)} · P ${m.protein_g}g · C ${m.carbs_g}g · F ${m.fat_g}g
                          </div>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                          <span class="font-mono tabular-nums text-xs font-semibold text-[#111111]">${m.calories}</span>
                          <button type="button" onclick="MealLogger.star('${m.id}')" title="Save to Favorites" class="p-1 text-[#666666] hover:text-[#F59E0B]">
                            <i data-lucide="star" class="w-3.5 h-3.5"></i>
                          </button>
                          <button type="button" onclick="FiddyStore.deleteMeal('${m.id}')" title="Delete" class="p-1 text-[#666666] hover:text-[#EF4444]">
                            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                          </button>
                        </div>
                      </div>
                    `).join('')}
                  </div>`
              }
            </div>
          </div>

          <!-- LEFT COLUMN: Instant Tanglish Local Meal Parser + Tamil Nadu Staples DB / Favorites / Recipe Lab -->
          <div class="lg:col-span-7 lg:order-1 space-y-5">
            <div class="editorial-card p-5 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <i data-lucide="zap" class="w-4 h-4 text-[#111111]"></i>
                  <h3 class="text-xs font-semibold text-[#111111]">Tanglish + English Local Parser</h3>
                </div>
                <span class="text-[10px] font-mono text-[#10B981] flex items-center gap-1.5">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>100% Offline · Fuzzy + Micros
                </span>
              </div>

              <form onsubmit="MealLogger.parse(event)" class="space-y-2.5">
                <textarea id="local-meal-prompt" rows="2"
                  placeholder="Try Tanglish: rendu idli kooda oru karandi sambar apram rendu avicha muttai"
                  class="w-full p-3 text-xs bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none resize-none leading-relaxed"></textarea>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap gap-1.5">
                    ${tanglishExamples.map((ex) => `
                      <button type="button" onclick="document.getElementById('local-meal-prompt').value='${ex}'; FiddyApp.haptic('tick');"
                        class="text-[10px] text-[#666666] hover:text-[#111111] bg-white border border-[#E5E5E5] px-2 py-1 rounded-md transition truncate max-w-[240px]">
                        “${ex}”
                      </button>
                    `).join('')}
                  </div>
                  <button type="submit"
                    class="px-4 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg flex items-center gap-1.5 transition shrink-0">
                    <span>Parse Meal</span>
                    <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </form>

              ${parseNotice ? `
                <div class="p-3 bg-white border border-[#E5E5E5] text-[#666666] text-xs rounded-lg">${escapeHtml(parseNotice)}</div>
              ` : ''}
              ${stagedHtml}
            </div>

            <!-- Manual Entry / Food DB / Favorites / Recipe Lab Tabs -->
            <div class="editorial-card p-5 space-y-4">
              <div class="flex flex-wrap items-center gap-1.5 border-b border-[#E5E5E5] pb-2.5">
                ${[
                  { id: 'database', label: `Food DB (${foodsList.length})` },
                  { id: 'manual', label: manualForm.editingId ? 'Edit Custom Food' : '+ Manual Entry' },
                  { id: 'favorites', label: `Favorites (${st.favorites.length})` },
                  { id: 'recipelab', label: `Recipe Lab (${st.recipes.length})` }
                ].map((t) => `
                  <button type="button" onclick="MealLogger.setTab('${t.id}')"
                    class="px-3 py-1.5 text-xs font-medium rounded-md transition ${activeSubTab === t.id ? 'bg-[#111111] text-white' : 'text-[#666666] hover:text-[#111111]'}">
                    ${t.label}
                  </button>
                `).join('')}
              </div>
              ${libraryHtml}
            </div>
          </div>
        </div>
      </div>
    `;

    window.MacroRingComponent.render('nutrition-macro-ring', summary, st.targets);
    if (window.lucide) window.lucide.createIcons();
  }

  return {
    render,
    parse: parseNaturalMeal,
    setGrams: setStagedGrams,
    setMult: setStagedMultiplier,
    swapFood: swapStagedFood,
    removeStaged: removeStagedItem,
    clearStaged: () => { stagedItems = []; render(); },
    commitStaged: commitStagedItems,
    setCategory: (c) => { activeCategory = c; window.FiddyApp.haptic('tick'); render(); },
    setSearch: (q) => {
      searchQuery = q;
      render();
      const inp = document.getElementById('food-db-search');
      if (inp) { inp.focus(); inp.setSelectionRange(q.length, q.length); }
    },
    setTab: (t) => {
      if (t !== 'manual' && manualForm.editingId) resetManualForm();
      activeSubTab = t;
      window.FiddyApp.haptic('tick');
      render();
    },
    openManual: openManualTab,
    onManualName: onManualNameInput,
    onManualField: onManualFieldInput,
    onManualSaveToggle,
    submitManual: submitManualEntry,
    editCustom: startEditCustomFood,
    cancelEditCustom: cancelEditCustomFood,
    deleteCustom: deleteCustomFood,
    toggleMicros: () => { showDailyMicros = !showDailyMicros; window.FiddyApp.haptic('tick'); render(); },
    logLocal: logLocalFood,
    stageLocal: stageLocalFood,
    logFav: logFavorite,
    star: starMeal,
    addWater: quickAddWater
  };
})();
