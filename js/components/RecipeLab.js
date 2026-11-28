/**
 * RecipeLab Component
 * Custom Bulk Recipe & Mix Calculator:
 * - Combine multiple raw ingredients by exact gram weight (e.g., homemade multi-grain mixes, smoothies, sambar)
 * - Auto-compute total batch and exact per-scoop / per-serving macros
 * - Save batches for one-tap logging in Nutrition
 */
window.RecipeLab = (function () {
  let draftName = '';
  let draftServingMode = 'grams'; // 'grams' | 'count'
  let draftServingGrams = 30;
  let draftServingCount = 10;
  let draftServingUnit = 'scoop';
  let draftIngredients = []; // [{ uid, foodId, name, grams, calories, protein_g, carbs_g, fat_g, fiber_g }]

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function addIngredient() {
    const sel = document.getElementById('rl-food-select');
    const gramsIn = document.getElementById('rl-food-grams');
    if (!sel || !gramsIn) return;
    const all = window.getAllFoods ? window.getAllFoods() : (window.FIDDY_INDIAN_FOODS || []);
    const food = all.find((f) => f.id === sel.value);
    const grams = Math.max(1, Number(gramsIn.value) || 100);
    if (!food) return;

    const scaled = window.scaleFoodItem(food, grams);
    draftIngredients.push({
      uid: 'ing_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      foodId: food.id,
      name: food.name,
      grams: Math.round(grams),
      calories: scaled.calories,
      protein_g: scaled.protein_g,
      carbs_g: scaled.carbs_g,
      fat_g: scaled.fat_g,
      fiber_g: scaled.fiber_g
    });
    window.FiddyApp.haptic('tap');
    window.MealLogger.render();
  }

  function removeIngredient(uid) {
    draftIngredients = draftIngredients.filter((i) => i.uid !== uid);
    window.FiddyApp.haptic('tick');
    window.MealLogger.render();
  }

  function computeBatch() {
    const totalGrams = draftIngredients.reduce((s, i) => s + i.grams, 0);
    const tot = draftIngredients.reduce(
      (acc, i) => ({
        calories: acc.calories + i.calories,
        protein_g: acc.protein_g + i.protein_g,
        carbs_g: acc.carbs_g + i.carbs_g,
        fat_g: acc.fat_g + i.fat_g,
        fiber_g: acc.fiber_g + i.fiber_g
      }),
      { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 }
    );

    let servingGrams = 30;
    let servingCount = 1;
    if (totalGrams > 0) {
      if (draftServingMode === 'grams') {
        servingGrams = Math.max(5, Number(draftServingGrams) || 30);
        servingCount = Math.max(0.1, totalGrams / servingGrams);
      } else {
        servingCount = Math.max(1, Number(draftServingCount) || 1);
        servingGrams = Math.round(totalGrams / servingCount);
      }
    }

    const ratio = totalGrams > 0 ? (servingGrams / totalGrams) : 0;
    const perServing = {
      calories: Math.round(tot.calories * ratio),
      protein_g: Math.round(tot.protein_g * ratio * 10) / 10,
      carbs_g: Math.round(tot.carbs_g * ratio * 10) / 10,
      fat_g: Math.round(tot.fat_g * ratio * 10) / 10,
      fiber_g: Math.round(tot.fiber_g * ratio * 10) / 10
    };

    return { totalGrams, tot, servingGrams, servingCount: Math.round(servingCount * 10) / 10, perServing };
  }

  function saveRecipe(e) {
    if (e) e.preventDefault();
    const nameEl = document.getElementById('rl-recipe-name');
    const name = (nameEl ? nameEl.value : draftName).trim();
    if (!name) {
      window.FiddyApp.toast('Name your batch mix first');
      return;
    }
    if (!draftIngredients.length) {
      window.FiddyApp.toast('Add at least one raw ingredient');
      return;
    }

    const batch = computeBatch();
    window.FiddyStore.addRecipe({
      name,
      ingredients: draftIngredients,
      totalGrams: batch.totalGrams,
      servingGrams: batch.servingGrams,
      servingCount: batch.servingCount,
      servingLabel: `1 ${draftServingUnit || 'scoop'} (${batch.servingGrams}g)`,
      perServing: batch.perServing
    });

    draftName = '';
    draftIngredients = [];
    window.FiddyApp.haptic('confirm');
    window.FiddyApp.toast(`Saved "${name}" to Recipe Lab`);
  }

  function logRecipe(recipeId) {
    const qtyEl = document.getElementById(`rl-log-qty-${recipeId}`);
    const qty = Math.max(0.25, Number(qtyEl ? qtyEl.value : 1) || 1);
    const logged = window.FiddyStore.logRecipeServing(recipeId, qty);
    if (logged) {
      window.FiddyApp.haptic('meal');
      window.FiddyApp.toast(`Logged ${logged.name} (${logged.calories} kcal)`, { undoable: true });
    }
  }

  function renderHtml() {
    const st = window.FiddyStore.getState();
    const batch = computeBatch();
    const foods = window.getAllFoods ? window.getAllFoods() : (window.FIDDY_INDIAN_FOODS || []);

    return `
      <div class="space-y-4">
        <!-- Builder Form -->
        <div class="p-3.5 bg-white border border-[#E5E5E5] rounded-xl space-y-3">
          <div class="flex items-center justify-between">
            <div>
              <h4 class="text-xs font-semibold text-[#111111]">Bulk Recipe & Mix Calculator</h4>
              <p class="text-[11px] text-[#666666]">Weigh raw ingredients once; FIDDY computes exact per-scoop or per-bowl macros.</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div class="sm:col-span-6">
              <label class="text-[10px] text-[#666666] block mb-1">Batch / Mix Name</label>
              <input type="text" id="rl-recipe-name" value="${escapeHtml(draftName)}"
                oninput="RecipeLab.setField('name', this.value)"
                placeholder="e.g. Homemade Sathu Maavu Mix, High-Pro Smoothie"
                class="w-full px-3 py-2 text-xs bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
            <div class="sm:col-span-3">
              <label class="text-[10px] text-[#666666] block mb-1">Portion Unit</label>
              <input type="text" value="${escapeHtml(draftServingUnit)}"
                oninput="RecipeLab.setField('unit', this.value)"
                placeholder="scoop / bowl"
                class="w-full px-2.5 py-2 text-xs bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg outline-none">
            </div>
            <div class="sm:col-span-3">
              <label class="text-[10px] text-[#666666] block mb-1">${draftServingMode === 'grams' ? 'Scoop Size (g)' : 'Total Servings'}</label>
              <div class="flex gap-1">
                <input type="number" min="1" value="${draftServingMode === 'grams' ? draftServingGrams : draftServingCount}"
                  oninput="RecipeLab.setServingVal(this.value)"
                  class="w-full px-2 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg outline-none">
                <button type="button" onclick="RecipeLab.toggleMode()" title="Switch between grams/scoop or serving count"
                  class="px-2 py-1 text-[10px] font-mono bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg text-[#666666] hover:text-[#111111]">
                  ${draftServingMode === 'grams' ? 'g' : '×'}
                </button>
              </div>
            </div>
          </div>

          <!-- Add Raw Ingredient Row -->
          <div class="flex flex-wrap items-end gap-2 pt-1">
            <div class="flex-1 min-w-[160px]">
              <label class="text-[10px] text-[#666666] block mb-1">Add Raw Ingredient</label>
              <select id="rl-food-select" class="w-full px-2.5 py-2 text-xs bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg outline-none">
                ${foods.map((f) => `<option value="${f.id}">${escapeHtml(f.name)} (${f.per100g.calories} kcal/100g)</option>`).join('')}
              </select>
            </div>
            <div class="w-24">
              <label class="text-[10px] text-[#666666] block mb-1">Weight (g)</label>
              <input type="number" id="rl-food-grams" value="100" min="5" max="5000"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg outline-none">
            </div>
            <button type="button" onclick="RecipeLab.addIngredient()"
              class="px-3.5 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
              + Add
            </button>
          </div>

          ${draftIngredients.length > 0 ? `
            <div class="divide-y divide-[#E5E5E5] border border-[#E5E5E5] rounded-lg px-3 bg-[#F9F9F8]">
              ${draftIngredients.map((ing) => `
                <div class="py-2 flex items-center justify-between gap-2 text-xs">
                  <div class="min-w-0">
                    <span class="font-medium text-[#111111]">${escapeHtml(ing.name)}</span>
                    <span class="font-mono tabular-nums text-[11px] text-[#666666] ml-1.5">${ing.grams}g · ${ing.calories} kcal · P ${ing.protein_g}g</span>
                  </div>
                  <button type="button" onclick="RecipeLab.removeIngredient('${ing.uid}')" class="p-1 text-[#666666] hover:text-[#EF4444]">
                    <i data-lucide="x" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              `).join('')}
            </div>

            <div class="p-3 bg-[#F9F9F8] border border-[#E5E5E5] rounded-lg flex flex-wrap items-center justify-between gap-2">
              <div class="text-[11px] font-mono tabular-nums">
                <div class="text-[#666666]">Batch: <strong class="text-[#111111]">${batch.totalGrams}g</strong> (${batch.servingCount} servings)</div>
                <div class="text-[#111111] font-semibold mt-0.5">
                  Per 1 ${escapeHtml(draftServingUnit)} (${batch.servingGrams}g):
                  <span class="text-[#10B981]">${batch.perServing.calories} kcal</span> ·
                  P ${batch.perServing.protein_g}g · C ${batch.perServing.carbs_g}g · F ${batch.perServing.fat_g}g · Fib ${batch.perServing.fiber_g}g
                </div>
              </div>
              <button type="button" onclick="RecipeLab.save()"
                class="px-4 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">
                Save Batch Mix
              </button>
            </div>
          ` : ''}
        </div>

        <!-- Saved Bulk Recipes -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-[#666666]">Saved Recipe Lab Mixes (${st.recipes.length})</span>
          </div>
          ${st.recipes.length === 0
            ? `<p class="text-xs text-[#666666] py-4 text-center border border-dashed border-[#E5E5E5] rounded-lg">No saved batch mixes yet. Combine raw ingredients above to build your custom scoop calculator.</p>`
            : st.recipes.map((rec) => `
              <div class="p-3 bg-white border border-[#E5E5E5] rounded-lg flex flex-wrap items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-xs font-semibold text-[#111111] truncate">${escapeHtml(rec.name)}</div>
                  <div class="text-[11px] font-mono tabular-nums text-[#666666] mt-0.5">
                    ${escapeHtml(rec.servingLabel)} · <strong class="text-[#111111]">${rec.perServing.calories} kcal</strong> ·
                    P ${rec.perServing.protein_g}g · C ${rec.perServing.carbs_g}g · F ${rec.perServing.fat_g}g
                  </div>
                  <div class="text-[10px] text-[#666666] mt-0.5">Batch total: ${rec.totalGrams}g (${rec.ingredients.length} ingredients)</div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <input type="number" id="rl-log-qty-${rec.id}" value="1" min="0.5" max="10" step="0.5"
                    class="w-12 px-1.5 py-1.5 text-center text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] rounded-md outline-none">
                  <button type="button" onclick="RecipeLab.log('${rec.id}')"
                    class="px-3 py-1.5 bg-[#111111] hover:bg-[#333333] text-white text-[11px] font-medium rounded-md transition">
                    + Log
                  </button>
                  <button type="button" onclick="FiddyStore.deleteRecipe('${rec.id}')"
                    class="p-1.5 text-[#666666] hover:text-[#EF4444]">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>
            `).join('')
          }
        </div>
      </div>
    `;
  }

  return {
    renderHtml,
    addIngredient,
    removeIngredient,
    save: saveRecipe,
    log: logRecipe,
    setField: (k, v) => {
      if (k === 'name') draftName = v;
      if (k === 'unit') draftServingUnit = v || 'scoop';
    },
    setServingVal: (v) => {
      if (draftServingMode === 'grams') draftServingGrams = Math.max(5, Number(v) || 30);
      else draftServingCount = Math.max(1, Number(v) || 1);
      window.MealLogger.render();
    },
    toggleMode: () => {
      draftServingMode = draftServingMode === 'grams' ? 'count' : 'grams';
      window.FiddyApp.haptic('tick');
      window.MealLogger.render();
    }
  };
})();
