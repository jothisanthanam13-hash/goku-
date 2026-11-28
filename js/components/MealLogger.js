/**
 * MealLogger Component (100% Local Offline Nutrition Engine)
 * - Instant local regex + keyword Indian meal parser with portion staging before logging
 * - Desktop Split-Screen: Left (Local Parser + Indian Staples DB / Favorites / Recipe Lab),
 *   Right (Sticky MacroRing with generous top padding, Dynamic Hydration bar, Logged Meals)
 * - Tactile Android HapticFeedback on all Add Meal & primary actions + Undo toast
 */
window.MealLogger = (function () {
  let activeCategory = 'All';
  let searchQuery = '';
  let stagedItems = [];
  let parseNotice = '';
  let activeSubTab = 'database'; // 'database' | 'favorites' | 'recipelab'

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function parseNaturalMeal(e) {
    if (e) e.preventDefault();
    const inputEl = document.getElementById('local-meal-prompt');
    const promptText = inputEl ? inputEl.value.trim() : '';
    if (!promptText) {
      window.FiddyApp.toast('Describe your meal first (e.g., 3 idlis with sambar)');
      return;
    }

    parseNotice = '';
    const items = window.FiddyLocalParser.parseMealText(promptText);
    if (items.length > 0) {
      stagedItems = items.map((it, idx) => ({
        uid: 'stg_' + Date.now() + '_' + idx,
        name: it.name,
        servingLabel: it.servingLabel,
        baseWeight: Math.max(10, Math.round(Number(it.weightGrams) || 100)),
        baseCal: Math.max(0, Math.round(Number(it.calories) || 0)),
        basePro: Math.max(0, Number(it.protein_g) || 0),
        baseCarbs: Math.max(0, Number(it.carbs_g) || 0),
        baseFat: Math.max(0, Number(it.fat_g) || 0),
        baseFiber: Math.max(0, Number(it.fiber_g) || 0),
        multiplier: 1
      }));
      if (inputEl) inputEl.value = '';
      window.FiddyApp.haptic('tap');
    } else {
      stagedItems = [];
      parseNotice = 'No exact match found in the Indian Staples DB — try names like idli, dosa, sambar, boiled eggs, sathu maavu, paneer, ragi, chicken, or create a batch in Recipe Lab.';
      window.FiddyApp.haptic('tick');
    }
    render();
  }

  function adjustStagedMultiplier(uid, mult) {
    const item = stagedItems.find((i) => i.uid === uid);
    if (item) {
      item.multiplier = Math.max(0.25, Math.min(10, Number(mult) || 1));
      window.FiddyApp.haptic('tick');
      render();
    }
  }

  function removeStagedItem(uid) {
    stagedItems = stagedItems.filter((i) => i.uid !== uid);
    window.FiddyApp.haptic('tick');
    render();
  }

  function commitStagedItems() {
    if (!stagedItems.length) return;
    const finalItems = stagedItems.map((it) => ({
      name: it.name,
      servingLabel: it.multiplier === 1 ? it.servingLabel : `${it.multiplier}× ${it.servingLabel}`,
      weightGrams: Math.round(it.baseWeight * it.multiplier),
      calories: Math.round(it.baseCal * it.multiplier),
      protein_g: Math.round(it.basePro * it.multiplier * 10) / 10,
      carbs_g: Math.round(it.baseCarbs * it.multiplier * 10) / 10,
      fat_g: Math.round(it.baseFat * it.multiplier * 10) / 10,
      fiber_g: Math.round(it.baseFiber * it.multiplier * 10) / 10
    }));
    window.FiddyStore.addMealItems(finalItems);
    stagedItems = [];
    window.FiddyApp.haptic('meal');
    window.FiddyApp.toast(`Added ${finalItems.length} meal item${finalItems.length > 1 ? 's' : ''}`, { undoable: true });
  }

  function logLocalFood(foodId) {
    const food = window.FIDDY_INDIAN_FOODS.find((f) => f.id === foodId);
    if (!food) return;
    const qtyInput = document.getElementById(`food-qty-${foodId}`);
    const qty = Math.max(0.5, Number(qtyInput ? qtyInput.value : 1) || 1);
    const grams = food.servingGrams * qty;
    const scaled = window.scaleFoodItem(food, grams);
    window.FiddyStore.addMealItems([{
      ...scaled,
      servingLabel: qty === 1 ? `${food.servingLabel} (${Math.round(grams)}g)` : `${qty}× ${food.servingLabel} (${Math.round(grams)}g)`
    }]);
    window.FiddyApp.haptic('meal');
    window.FiddyApp.toast(`Added ${food.name} (${scaled.calories} kcal)`, { undoable: true });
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

  function render() {
    const host = document.getElementById('view-nutrition');
    if (!host) return;
    const st = window.FiddyStore.getState();
    const log = window.FiddyStore.ensureDayLog(st.selectedDate);
    const summary = window.FiddyMath.computeDaySummary(log, st.targets, st.profile);

    const categories = ['All', 'South Indian', 'Millets', 'Protein', 'Dairy & Nuts', 'Everyday'];
    const filteredFoods = window.FIDDY_INDIAN_FOODS.filter((f) => {
      const catOk = activeCategory === 'All' || f.category === activeCategory;
      const qOk = !searchQuery || f.name.toLowerCase().includes(searchQuery.toLowerCase()) || f.category.toLowerCase().includes(searchQuery.toLowerCase());
      return catOk && qOk;
    });

    // Staged Meal Review UI
    let stagedHtml = '';
    if (stagedItems.length > 0) {
      const totCal = stagedItems.reduce((s, i) => s + Math.round(i.baseCal * i.multiplier), 0);
      const totPro = Math.round(stagedItems.reduce((s, i) => s + i.basePro * i.multiplier, 0) * 10) / 10;
      const totCarb = Math.round(stagedItems.reduce((s, i) => s + i.baseCarbs * i.multiplier, 0) * 10) / 10;
      const totFat = Math.round(stagedItems.reduce((s, i) => s + i.baseFat * i.multiplier, 0) * 10) / 10;

      stagedHtml = `
        <div class="p-4 bg-[#F9F9F8] border border-[#111111] rounded-xl space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-semibold text-[#111111]">Parsed Meal Preview · Adjust Portions</span>
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-white border border-[#E5E5E5] text-[#10B981]">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>Instant Local DB
                </span>
              </div>
              <div class="text-[11px] font-mono tabular-nums text-[#666666] mt-0.5">
                Total: <strong class="text-[#111111]">${totCal} kcal</strong> · P ${totPro}g · C ${totCarb}g · F ${totFat}g
              </div>
            </div>
            <button type="button" onclick="MealLogger.clearStaged()" class="text-[11px] text-[#666666] hover:text-[#111111]">Discard</button>
          </div>
          <div class="space-y-2">
            ${stagedItems.map((it) => `
              <div class="p-2.5 bg-white border border-[#E5E5E5] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div class="text-xs font-medium text-[#111111]">${escapeHtml(it.name)}</div>
                  <div class="text-[11px] text-[#666666] font-mono tabular-nums">
                    ${escapeHtml(it.servingLabel)} (${Math.round(it.baseWeight * it.multiplier)}g) ·
                    ${Math.round(it.baseCal * it.multiplier)} kcal ·
                    P ${Math.round(it.basePro * it.multiplier * 10) / 10}g ·
                    C ${Math.round(it.baseCarbs * it.multiplier * 10) / 10}g ·
                    F ${Math.round(it.baseFat * it.multiplier * 10) / 10}g
                  </div>
                </div>
                <div class="flex items-center gap-1.5">
                  ${[0.5, 1, 1.5, 2].map((m) => `
                    <button type="button" onclick="MealLogger.setMult('${it.uid}', ${m})"
                      class="px-2 py-1 text-[11px] font-mono tabular-nums rounded border transition ${it.multiplier === m ? 'bg-[#111111] text-white border-[#111111]' : 'bg-[#F9F9F8] text-[#111111] border-[#E5E5E5]'}">
                      ${m}×
                    </button>
                  `).join('')}
                  <button type="button" onclick="MealLogger.removeStaged('${it.uid}')" class="p-1 text-[#666666] hover:text-[#EF4444]">
                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
          <div class="flex justify-end">
            <button type="button" onclick="MealLogger.commitStaged()"
              class="px-4 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
              Add ${stagedItems.length} Meal Item${stagedItems.length > 1 ? 's' : ''}
            </button>
          </div>
        </div>
      `;
    }

    // Sub-tab body
    let libraryHtml = '';
    if (activeSubTab === 'database') {
      libraryHtml = `
        <div class="space-y-3">
          <div class="relative">
            <i data-lucide="search" class="w-3.5 h-3.5 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2"></i>
            <input type="text" id="food-db-search" value="${escapeHtml(searchQuery)}"
              oninput="MealLogger.setSearch(this.value)"
              placeholder="Search Idli, Pongal, Sambar Sadam, Ragi, Sathu Maavu, Paneer..."
              class="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
          </div>
          <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            ${categories.map((cat) => `
              <button type="button" onclick="MealLogger.setCategory('${cat}')"
                class="shrink-0 px-2.5 py-1 text-[11px] font-medium rounded-md border transition ${activeCategory === cat ? 'bg-[#111111] text-white border-[#111111]' : 'bg-white text-[#666666] border-[#E5E5E5] hover:text-[#111111]'}">
                ${cat}
              </button>
            `).join('')}
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
            ${filteredFoods.map((f) => {
              const s = window.scaleFoodItem(f, f.servingGrams);
              return `
                <div class="p-3 bg-white border border-[#E5E5E5] rounded-lg flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-medium text-[#111111] truncate">${escapeHtml(f.name)}</div>
                    <div class="text-[11px] text-[#666666] font-mono tabular-nums mt-0.5">
                      ${f.servingLabel} (${f.servingGrams}g) · <span class="text-[#111111] font-medium">${s.calories} kcal</span>
                    </div>
                    <div class="text-[10px] text-[#666666] font-mono tabular-nums">
                      P ${s.protein_g}g · C ${s.carbs_g}g · F ${s.fat_g}g · Fib ${s.fiber_g}g
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <input type="number" id="food-qty-${f.id}" value="1" min="0.5" max="10" step="0.5"
                      class="w-12 px-1.5 py-1.5 text-center text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] rounded-md outline-none">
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

    host.innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-end justify-between gap-2 border-b border-[#E5E5E5] pb-3">
          <div>
            <h2 class="text-lg font-semibold tracking-tight text-[#111111]">Nutrition Engine</h2>
            <p class="text-xs text-[#666666]">Instant on-device Indian meal parser, ICMR-NIN staples, Recipe Lab & dynamic hydration.</p>
          </div>
          <span class="text-[11px] font-mono tabular-nums text-[#666666]">${st.selectedDate}</span>
        </div>

        <!-- Widescreen Split-Screen Layout -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <!-- RIGHT COLUMN FIRST ON MOBILE? Keep MacroRing visible at top on mobile, sticky right on desktop -->
          <div class="lg:col-span-5 lg:order-2 lg:sticky lg:top-6 space-y-4">
            <!-- Macro Ring Card with generous top padding so top arc is never clipped -->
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

            <!-- Logged Meals Feed -->
            <div class="editorial-card p-5 space-y-3">
              <div class="flex items-center justify-between border-b border-[#E5E5E5] pb-2.5">
                <h3 class="text-xs font-semibold text-[#111111]">Logged Meals (${log.meals.length})</h3>
                <span class="font-mono tabular-nums text-xs text-[#666666]">${summary.caloriesIn} kcal · ${summary.proteinIn}g P</span>
              </div>
              ${log.meals.length === 0
                ? `<p class="text-xs text-[#666666] py-5 text-center">No meals logged for ${st.selectedDate}. Parse a meal or tap any Indian staple.</p>`
                : `<div class="divide-y divide-[#E5E5E5] max-h-[360px] overflow-y-auto pr-1">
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

          <!-- LEFT COLUMN: Instant Local Meal Parser + Staples DB / Favorites / Recipe Lab -->
          <div class="lg:col-span-7 lg:order-1 space-y-5">
            <div class="editorial-card p-5 space-y-3">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <i data-lucide="zap" class="w-4 h-4 text-[#111111]"></i>
                  <h3 class="text-xs font-semibold text-[#111111]">Instant Local Meal Parser</h3>
                </div>
                <span class="text-[10px] font-mono text-[#10B981] flex items-center gap-1.5">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>100% On-Device · 0ms
                </span>
              </div>

              <form onsubmit="MealLogger.parse(event)" class="space-y-2.5">
                <textarea id="local-meal-prompt" rows="2"
                  placeholder="e.g., 3 idlis with sambar, 2 boiled eggs, 1 glass sathu maavu"
                  class="w-full p-3 text-xs bg-white border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none resize-none leading-relaxed"></textarea>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex flex-wrap gap-1.5">
                    ${[
                      '3 idlis with sambar, 2 boiled eggs, 1 glass sathu maavu',
                      '2 plain dosas with coconut chutney and 1 glass ragi koozh',
                      '1 bowl sambar sadam with 100g paneer'
                    ].map((ex) => `
                      <button type="button" onclick="document.getElementById('local-meal-prompt').value='${ex}'; FiddyApp.haptic('tick');"
                        class="text-[10px] text-[#666666] hover:text-[#111111] bg-white border border-[#E5E5E5] px-2 py-1 rounded-md transition truncate max-w-[230px]">
                        “${ex}”
                      </button>
                    `).join('')}
                  </div>
                  <button type="submit"
                    class="px-4 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg flex items-center gap-1.5 transition shrink-0">
                    <span>Parse Macros</span>
                    <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </form>

              ${parseNotice ? `
                <div class="p-3 bg-white border border-[#E5E5E5] text-[#666666] text-xs rounded-lg">${escapeHtml(parseNotice)}</div>
              ` : ''}
              ${stagedHtml}
            </div>

            <!-- Indian Staples DB / Favorites / Recipe Lab Tabs -->
            <div class="editorial-card p-5 space-y-4">
              <div class="flex flex-wrap items-center gap-1.5 border-b border-[#E5E5E5] pb-2.5">
                ${[
                  { id: 'database', label: 'Indian Staples DB' },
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
    setMult: adjustStagedMultiplier,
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
    setTab: (t) => { activeSubTab = t; window.FiddyApp.haptic('tick'); render(); },
    logLocal: logLocalFood,
    logFav: logFavorite,
    star: starMeal,
    addWater: quickAddWater
  };
})();
