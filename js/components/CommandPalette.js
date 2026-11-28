/**
 * CommandPalette Component
 * Global Quick-Log Modal accessible via Ctrl+K / Cmd+K (desktop) or Floating "+" (mobile):
 * - Hands-Free Voice Logging (Android native RecognizerIntent + Web Speech API)
 * - Auto-detects intent: meal, workout/run, bodyweight, deep work/study, hydration
 * - Single-action commit with tactile haptic feedback & bottom toast with Undo button
 */
window.CommandPalette = (function () {
  let isOpen = false;
  let isListening = false;
  let webRecognition = null;

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function open() {
    isOpen = true;
    const modal = document.getElementById('command-palette-modal');
    if (modal) modal.classList.add('open');
    window.FiddyApp.haptic('tap');
    renderPreview('');
    setTimeout(() => {
      const inp = document.getElementById('cmd-palette-input');
      if (inp) {
        inp.value = '';
        inp.focus();
      }
    }, 60);
  }

  function close() {
    isOpen = false;
    stopVoice();
    const modal = document.getElementById('command-palette-modal');
    if (modal) modal.classList.remove('open');
  }

  function renderPreview(rawText) {
    const previewEl = document.getElementById('cmd-palette-preview');
    const submitBtn = document.getElementById('cmd-palette-submit');
    if (!previewEl) return;

    const intent = window.FiddyLocalParser.detectCommandIntent(rawText);
    if (!rawText.trim()) {
      previewEl.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
          ${[
            { cmd: '500 kcal 30p 50c 15f', tag: 'Manual' },
            { cmd: '3 idlis with sambar', tag: 'Meal' },
            { cmd: '45m physics', tag: 'Study' },
            { cmd: '5k run 25m', tag: 'Workout' }
          ].map((ex) => `
            <button type="button" onclick="CommandPalette.fill('${ex.cmd}')"
              class="text-left px-2.5 py-2 rounded-lg bg-[#F9F9F8] border border-[#E5E5E5] hover:border-[#111111] flex items-center justify-between gap-2 transition">
              <span class="truncate text-[#111111] font-mono text-[11px]">${ex.cmd}</span>
              <span class="shrink-0 text-[10px] text-[#666666] px-1.5 py-0.5 rounded bg-white border border-[#E5E5E5]">${ex.tag}</span>
            </button>
          `).join('')}
        </div>
      `;
      if (submitBtn) submitBtn.disabled = true;
      return;
    }

    if (intent) {
      previewEl.innerHTML = `
        <div class="p-3 rounded-lg bg-[#F9F9F8] border border-[#10B981] flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full bg-[#10B981]"></span>
              <span class="text-[10px] font-mono uppercase tracking-wider text-[#10B981]">${escapeHtml(intent.badge)}</span>
            </div>
            <div class="text-xs font-medium text-[#111111] mt-0.5 truncate">${escapeHtml(intent.label)}</div>
          </div>
          <span class="text-[10px] font-mono text-[#666666] shrink-0">Press Enter ↵</span>
        </div>
      `;
      if (submitBtn) submitBtn.disabled = false;
    } else {
      previewEl.innerHTML = `
        <div class="p-3 rounded-lg bg-[#F9F9F8] border border-[#E5E5E5] text-[11px] text-[#666666]">
          Try manual macros (<span class="font-mono text-[#111111]">450 kcal</span> or <span class="font-mono text-[#111111]">500 kcal 30p 50c 15f</span>), any custom or Indian food (<span class="font-mono text-[#111111]">2 dosa with sambar</span>), study (<span class="font-mono text-[#111111]">45m physics</span>), workout (<span class="font-mono text-[#111111]">5k run 25m</span>), or water (<span class="font-mono text-[#111111]">500ml water</span>).
        </div>
      `;
      if (submitBtn) submitBtn.disabled = true;
    }
  }

  function fill(text) {
    const inp = document.getElementById('cmd-palette-input');
    if (inp) {
      inp.value = text;
      inp.focus();
      renderPreview(text);
    }
    window.FiddyApp.haptic('tick');
  }

  function execute(e) {
    if (e) e.preventDefault();
    const inp = document.getElementById('cmd-palette-input');
    const raw = inp ? inp.value.trim() : '';
    const intent = window.FiddyLocalParser.detectCommandIntent(raw);
    if (!intent) {
      window.FiddyApp.toast('Could not detect a food, workout, weight, or study intent');
      return;
    }

    if (intent.type === 'meal') {
      window.FiddyStore.addMealItems(intent.payload.items);
      window.FiddyApp.haptic('meal');
      window.FiddyApp.toast(`Logged ${intent.label.replace('Log ', '')}`, { undoable: true });
    } else if (intent.type === 'workout') {
      window.FiddyStore.addWorkout(intent.payload);
      window.FiddyApp.haptic('confirm');
      window.FiddyApp.toast(`Logged ${intent.label.replace('Log ', '')}`, { undoable: true });
    } else if (intent.type === 'bodyweight') {
      window.FiddyStore.setBodyweight(intent.payload.weightKg);
      window.FiddyApp.haptic('confirm');
      window.FiddyApp.toast(`Bodyweight saved: ${intent.payload.weightKg} kg`, { undoable: true });
    } else if (intent.type === 'study') {
      window.FiddyStore.addStudyBlock(intent.payload);
      window.FiddyApp.haptic('confirm');
      window.FiddyApp.toast(`Logged ${intent.payload.durationMin}m ${intent.payload.subject}`, { undoable: true });
    } else if (intent.type === 'water') {
      window.FiddyStore.addWater(intent.payload.waterMl);
      window.FiddyApp.haptic('tap');
      window.FiddyApp.toast(`Added +${intent.payload.waterMl}ml hydration`, { undoable: true });
    }

    close();
  }

  function updateMicUi(active) {
    isListening = active;
    const btn = document.getElementById('cmd-voice-btn');
    if (!btn) return;
    btn.classList.toggle('border-[#EF4444]', active);
    btn.classList.toggle('text-[#EF4444]', active);
    btn.title = active ? 'Listening... tap to stop' : 'Hands-Free Voice Logging';
  }

  function stopVoice() {
    if (webRecognition) {
      try { webRecognition.stop(); } catch (_) {}
      webRecognition = null;
    }
    updateMicUi(false);
  }

  function startVoice() {
    if (isListening) {
      stopVoice();
      return;
    }
    window.FiddyApp.haptic('tap');

    // 1. Android native RecognizerIntent bridge (works offline/on-device without WebView mic permission friction)
    if (window.Android && typeof window.Android.startVoiceInput === 'function') {
      updateMicUi(true);
      window._fiddyVoiceCallback = function (spokenText) {
        updateMicUi(false);
        if (spokenText && spokenText.trim()) {
          fill(spokenText.trim());
          window.FiddyApp.haptic('confirm');
        }
      };
      window.Android.startVoiceInput('window._fiddyVoiceCallback');
      return;
    }

    // 2. Standard Web Speech API (Desktop Chrome/Edge/Safari & Mobile Web)
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      window.FiddyApp.toast('Voice input is not supported in this browser');
      return;
    }

    try {
      webRecognition = new SpeechRec();
      webRecognition.lang = 'en-IN';
      webRecognition.interimResults = true;
      webRecognition.maxAlternatives = 1;
      updateMicUi(true);

      webRecognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((r) => r[0].transcript)
          .join(' ')
          .trim();
        if (transcript) fill(transcript);
      };
      webRecognition.onerror = () => {
        updateMicUi(false);
      };
      webRecognition.onend = () => {
        updateMicUi(false);
      };
      webRecognition.start();
    } catch (_) {
      updateMicUi(false);
      window.FiddyApp.toast('Unable to start voice recognition');
    }
  }

  return {
    open,
    close,
    isOpen: () => isOpen,
    onInput: renderPreview,
    fill,
    execute,
    startVoice
  };
})();
