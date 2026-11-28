/**
 * OnboardingWizard Component
 * Multi-step precision calibration collecting biometrics, activity level, primary goal,
 * and computing Mifflin-St Jeor BMR, TDEE, and Macros with optional manual override.
 */
window.OnboardingWizard = (function () {
  let step = 1;
  let draft = null;
  let manualOverride = false;
  let customTargets = null;

  function open(forceFirstStep) {
    const st = window.FiddyStore.getState();
    draft = { ...st.profile };
    manualOverride = Boolean(st.targets.manualOverride);
    customTargets = {
      calories: st.targets.calories,
      protein_g: st.targets.protein_g,
      carbs_g: st.targets.carbs_g,
      fat_g: st.targets.fat_g,
      fiber_g: st.targets.fiber_g,
      workoutMin: st.targets.workoutMin || 45,
      studyHours: st.targets.studyHours || 2.5
    };
    step = forceFirstStep ? 1 : 1;
    const modal = document.getElementById('onboarding-modal');
    if (modal) {
      modal.classList.add('open');
      render();
    }
  }

  function close() {
    const modal = document.getElementById('onboarding-modal');
    if (modal) modal.classList.remove('open');
  }

  function updateDraft(field, value) {
    draft[field] = value;
    if (!manualOverride) {
      const calc = window.FiddyMath.calculateMetabolics(draft);
      customTargets.calories = calc.calories;
      customTargets.protein_g = calc.protein_g;
      customTargets.carbs_g = calc.carbs_g;
      customTargets.fat_g = calc.fat_g;
      customTargets.fiber_g = calc.fiber_g;
    }
    if (step === 3) render();
  }

  function toggleManualOverride(enabled) {
    manualOverride = enabled;
    if (!enabled) {
      const calc = window.FiddyMath.calculateMetabolics(draft);
      customTargets.calories = calc.calories;
      customTargets.protein_g = calc.protein_g;
      customTargets.carbs_g = calc.carbs_g;
      customTargets.fat_g = calc.fat_g;
      customTargets.fiber_g = calc.fiber_g;
    }
    render();
  }

  function nextStep() {
    if (step < 3) {
      step++;
      render();
    }
  }

  function prevStep() {
    if (step > 1) {
      step--;
      render();
    }
  }

  function finish() {
    const calc = window.FiddyMath.calculateMetabolics(draft);
    const finalTargets = manualOverride
      ? {
          bmr: calc.bmr,
          tdee: calc.tdee,
          calories: Math.max(1000, Number(customTargets.calories) || calc.calories),
          protein_g: Math.max(30, Number(customTargets.protein_g) || calc.protein_g),
          carbs_g: Math.max(20, Number(customTargets.carbs_g) || calc.carbs_g),
          fat_g: Math.max(20, Number(customTargets.fat_g) || calc.fat_g),
          fiber_g: Math.max(15, Number(customTargets.fiber_g) || calc.fiber_g),
          workoutMin: Math.max(10, Number(customTargets.workoutMin) || 45),
          studyHours: Math.max(0.5, Number(customTargets.studyHours) || 2.5),
          manualOverride: true
        }
      : {
          ...calc,
          workoutMin: Math.max(10, Number(customTargets.workoutMin) || 45),
          studyHours: Math.max(0.5, Number(customTargets.studyHours) || 2.5),
          manualOverride: false
        };

    window.FiddyStore.updateProfileAndTargets(draft, finalTargets);
    close();
    if (window.FiddyApp) {
      window.FiddyApp.haptic(20);
      window.FiddyApp.toast('Precision targets calibrated');
    }
  }

  function render() {
    const host = document.getElementById('onboarding-modal-body');
    if (!host || !draft) return;

    const calc = window.FiddyMath.calculateMetabolics(draft);
    const stepsHeader = [1, 2, 3].map((n) => {
      const active = n === step;
      const done = n < step;
      const labels = ['Biometrics', 'Activity & Goal', 'Calibration'];
      return `
        <div class="flex items-center gap-2 ${active ? 'text-[#111111]' : done ? 'text-[#10B981]' : 'text-[#666666]'}">
          <span class="w-5 h-5 rounded-full text-[11px] font-mono tabular-nums flex items-center justify-center border ${
            active ? 'bg-[#111111] text-white border-[#111111]' :
            done ? 'bg-[#10B981] text-white border-[#10B981]' :
            'bg-white text-[#666666] border-[#E5E5E5]'
          }">${done ? '✓' : n}</span>
          <span class="text-xs font-medium hidden sm:inline">${labels[n - 1]}</span>
        </div>
      `;
    }).join('<div class="flex-1 h-px bg-[#E5E5E5] mx-2"></div>');

    let stepContent = '';

    if (step === 1) {
      stepContent = `
        <div class="space-y-4">
          <div>
            <h4 class="text-sm font-semibold text-[#111111]">Step 1 · Biometric Baseline</h4>
            <p class="text-xs text-[#666666] mt-0.5">Used exclusively for the Mifflin-St Jeor metabolic equation.</p>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-[#666666] mb-1">Biological Sex</label>
              <div class="grid grid-cols-2 gap-1.5">
                <button type="button" onclick="OnboardingWizard.setField('sex', 'male'); OnboardingWizard.rerender();"
                  class="py-2 text-xs font-medium rounded-lg border transition ${draft.sex === 'male' ? 'bg-[#111111] text-white border-[#111111]' : 'bg-[#F9F9F8] text-[#111111] border-[#E5E5E5]'}">
                  Male
                </button>
                <button type="button" onclick="OnboardingWizard.setField('sex', 'female'); OnboardingWizard.rerender();"
                  class="py-2 text-xs font-medium rounded-lg border transition ${draft.sex === 'female' ? 'bg-[#111111] text-white border-[#111111]' : 'bg-[#F9F9F8] text-[#111111] border-[#E5E5E5]'}">
                  Female
                </button>
              </div>
            </div>
            <div>
              <label class="block text-xs font-medium text-[#666666] mb-1">Age (years)</label>
              <input type="number" min="12" max="100" value="${draft.age}"
                oninput="OnboardingWizard.setField('age', Number(this.value))"
                class="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
          </div>
          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-medium text-[#666666] mb-1">Height (cm)</label>
              <input type="number" min="100" max="240" value="${draft.heightCm}"
                oninput="OnboardingWizard.setField('heightCm', Number(this.value))"
                class="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
            <div>
              <label class="block text-xs font-medium text-[#666666] mb-1">Current (kg)</label>
              <input type="number" min="30" max="250" step="0.5" value="${draft.weightKg}"
                oninput="OnboardingWizard.setField('weightKg', Number(this.value))"
                class="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
            <div>
              <label class="block text-xs font-medium text-[#666666] mb-1">Target (kg)</label>
              <input type="number" min="30" max="250" step="0.5" value="${draft.targetWeightKg}"
                oninput="OnboardingWizard.setField('targetWeightKg', Number(this.value))"
                class="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#F9F9F8] border border-[#E5E5E5] focus:border-[#111111] rounded-lg outline-none">
            </div>
          </div>
        </div>
      `;
    } else if (step === 2) {
      const actCards = Object.entries(window.FiddyMath.ACTIVITY_MULTIPLIERS).map(([k, cfg]) => {
        const selected = draft.activityKey === k;
        return `
          <button type="button" onclick="OnboardingWizard.setField('activityKey', '${k}'); OnboardingWizard.rerender();"
            class="w-full text-left px-3 py-2.5 rounded-lg border transition flex items-center justify-between ${selected ? 'bg-[#111111] text-white border-[#111111]' : 'bg-[#F9F9F8] text-[#111111] border-[#E5E5E5] hover:border-[#111111]'}">
            <div>
              <div class="text-xs font-medium">${cfg.label}</div>
              <div class="text-[11px] ${selected ? 'text-white/70' : 'text-[#666666]'}">${cfg.desc}</div>
            </div>
            <span class="font-mono tabular-nums text-xs font-semibold">${cfg.value}×</span>
          </button>
        `;
      }).join('');

      const goalCards = Object.values(window.FiddyMath.GOAL_CONFIGS).map((g) => {
        const selected = draft.goal === g.id;
        return `
          <button type="button" onclick="OnboardingWizard.setField('goal', '${g.id}'); OnboardingWizard.rerender();"
            class="text-left p-2.5 rounded-lg border transition ${selected ? 'bg-[#111111] text-white border-[#111111]' : 'bg-[#F9F9F8] text-[#111111] border-[#E5E5E5] hover:border-[#111111]'}">
            <div class="text-xs font-medium">${g.label}</div>
            <div class="text-[10px] mt-0.5 leading-snug ${selected ? 'text-white/70' : 'text-[#666666]'}">${g.desc}</div>
          </button>
        `;
      }).join('');

      stepContent = `
        <div class="space-y-4">
          <div>
            <h4 class="text-sm font-semibold text-[#111111]">Step 2 · Activity & Objective</h4>
            <p class="text-xs text-[#666666] mt-0.5">Select your weekly training load and primary performance goal.</p>
          </div>
          <div class="space-y-1.5">
            <label class="block text-xs font-medium text-[#666666]">Activity Multiplier</label>
            ${actCards}
          </div>
          <div>
            <label class="block text-xs font-medium text-[#666666] mb-1.5">Primary Goal</label>
            <div class="grid grid-cols-2 gap-2">${goalCards}</div>
          </div>
        </div>
      `;
    } else {
      const displayTargets = manualOverride ? customTargets : calc;
      stepContent = `
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <h4 class="text-sm font-semibold text-[#111111]">Step 3 · Metabolic Calibration</h4>
              <p class="text-xs text-[#666666] mt-0.5">Mifflin-St Jeor calculation ready. Override manually if desired.</p>
            </div>
            <label class="flex items-center gap-1.5 text-xs text-[#111111] cursor-pointer select-none">
              <input type="checkbox" ${manualOverride ? 'checked' : ''} onchange="OnboardingWizard.toggleManual(this.checked)" class="accent-[#111111]">
              <span>Manual override</span>
            </label>
          </div>

          <div class="grid grid-cols-2 gap-3 p-3 bg-[#F9F9F8] border border-[#E5E5E5] rounded-xl">
            <div>
              <span class="text-[11px] text-[#666666] block">Basal Metabolic Rate (BMR)</span>
              <span class="font-mono tabular-nums text-lg font-semibold text-[#111111]">${calc.bmr} <span class="text-xs font-normal text-[#666666]">kcal</span></span>
            </div>
            <div>
              <span class="text-[11px] text-[#666666] block">Maintenance (TDEE)</span>
              <span class="font-mono tabular-nums text-lg font-semibold text-[#111111]">${calc.tdee} <span class="text-xs font-normal text-[#666666]">kcal</span></span>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div>
              <label class="text-[11px] text-[#666666] block mb-1">Daily Calories</label>
              <input type="number" ${manualOverride ? '' : 'disabled'} value="${displayTargets.calories}"
                oninput="OnboardingWizard.setCustomTarget('calories', Number(this.value))"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums font-semibold rounded-lg border border-[#E5E5E5] ${manualOverride ? 'bg-white text-[#111111]' : 'bg-[#F9F9F8] text-[#666666]'}">
            </div>
            <div>
              <label class="text-[11px] text-[#666666] block mb-1">Protein (g)</label>
              <input type="number" ${manualOverride ? '' : 'disabled'} value="${displayTargets.protein_g}"
                oninput="OnboardingWizard.setCustomTarget('protein_g', Number(this.value))"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums font-semibold rounded-lg border border-[#E5E5E5] ${manualOverride ? 'bg-white text-[#111111]' : 'bg-[#F9F9F8] text-[#666666]'}">
            </div>
            <div>
              <label class="text-[11px] text-[#666666] block mb-1">Carbs (g)</label>
              <input type="number" ${manualOverride ? '' : 'disabled'} value="${displayTargets.carbs_g}"
                oninput="OnboardingWizard.setCustomTarget('carbs_g', Number(this.value))"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums font-semibold rounded-lg border border-[#E5E5E5] ${manualOverride ? 'bg-white text-[#111111]' : 'bg-[#F9F9F8] text-[#666666]'}">
            </div>
            <div>
              <label class="text-[11px] text-[#666666] block mb-1">Fats (g)</label>
              <input type="number" ${manualOverride ? '' : 'disabled'} value="${displayTargets.fat_g}"
                oninput="OnboardingWizard.setCustomTarget('fat_g', Number(this.value))"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums font-semibold rounded-lg border border-[#E5E5E5] ${manualOverride ? 'bg-white text-[#111111]' : 'bg-[#F9F9F8] text-[#666666]'}">
            </div>
            <div>
              <label class="text-[11px] text-[#666666] block mb-1">Fiber (g)</label>
              <input type="number" ${manualOverride ? '' : 'disabled'} value="${displayTargets.fiber_g}"
                oninput="OnboardingWizard.setCustomTarget('fiber_g', Number(this.value))"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums font-semibold rounded-lg border border-[#E5E5E5] ${manualOverride ? 'bg-white text-[#111111]' : 'bg-[#F9F9F8] text-[#666666]'}">
            </div>
            <div>
              <label class="text-[11px] text-[#666666] block mb-1">Workout (min/d)</label>
              <input type="number" value="${customTargets.workoutMin}"
                oninput="OnboardingWizard.setCustomTarget('workoutMin', Number(this.value))"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums font-semibold rounded-lg border border-[#E5E5E5] bg-white text-[#111111]">
            </div>
            <div class="col-span-2 sm:col-span-3">
              <label class="text-[11px] text-[#666666] block mb-1">Daily Study Target (hours/day)</label>
              <input type="number" step="0.5" min="0.5" max="16" value="${customTargets.studyHours}"
                oninput="OnboardingWizard.setCustomTarget('studyHours', Number(this.value))"
                class="w-full px-2.5 py-2 text-xs font-mono tabular-nums font-semibold rounded-lg border border-[#E5E5E5] bg-white text-[#111111]">
            </div>
          </div>
        </div>
      `;
    }

    host.innerHTML = `
      <div class="flex items-center mb-5 pb-3 border-b border-[#E5E5E5]">${stepsHeader}</div>
      ${stepContent}
      <div class="flex items-center justify-between pt-4 mt-5 border-t border-[#E5E5E5]">
        ${step > 1
          ? `<button type="button" onclick="OnboardingWizard.prev()" class="px-3.5 py-2 text-xs font-medium text-[#666666] hover:text-[#111111] transition">Back</button>`
          : `<button type="button" onclick="OnboardingWizard.close()" class="px-3.5 py-2 text-xs font-medium text-[#666666] hover:text-[#111111] transition">Dismiss</button>`
        }
        ${step < 3
          ? `<button type="button" onclick="OnboardingWizard.next()" class="px-5 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">Continue</button>`
          : `<button type="button" onclick="OnboardingWizard.finish()" class="px-5 py-2 bg-[#111111] hover:bg-[#333333] text-white text-xs font-medium rounded-lg transition">Save & Calibrate</button>`
        }
      </div>
    `;
  }

  return {
    open,
    close,
    rerender: render,
    setField: updateDraft,
    setCustomTarget: (k, v) => { customTargets[k] = v; },
    toggleManual: toggleManualOverride,
    next: nextStep,
    prev: prevStep,
    finish
  };
})();
