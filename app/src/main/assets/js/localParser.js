/**
 * FIDDY 100% Local Natural-Language Parser & Command Palette Intent Engine
 * Runs instantaneously on-device with zero external APIs or cloud dependencies.
 * - Parses Indian meal strings against js/indianFoods.js + saved Recipe Lab mixes.
 * - Auto-detects Command Palette intents: subject-aware study ("45m physics", "2h coding"),
 *   workout/run, bodyweight, hydration, and meal.
 */
window.FiddyLocalParser = (function () {
  const FOOD_ALIAS_RULES = [
    { id: 'sambar_sadam', aliases: ['sambar sadam', 'sambar rice', 'bisibele bath', 'bisibele', 'bisi bele'] },
    { id: 'puli_sadam', aliases: ['puli sadam', 'tamarind rice', 'puliyogare', 'puliyodharai', 'pulihora'] },
    { id: 'curd_rice', aliases: ['curd rice', 'thayir sadam', 'dahi chawal', 'yogurt rice'] },
    { id: 'masala_dosa', aliases: ['masala dosa', 'masala dosai', 'masala dosas'] },
    { id: 'plain_dosa', aliases: ['plain dosa', 'plain dosas', 'plain dosai', 'ghee dosa', 'roast dosa', 'dosa', 'dosas', 'dosai', 'thosai'] },
    { id: 'idli', aliases: ['steamed idli', 'mini idli', 'idli', 'idlis', 'idly', 'idlies'] },
    { id: 'ven_pongal', aliases: ['ven pongal', 'ghee pongal', 'khara pongal', 'pongal'] },
    { id: 'coconut_chutney', aliases: ['coconut chutney', 'thengai chutney', 'white chutney', 'chutney'] },
    { id: 'sambar', aliases: ['sambar', 'sambhar', 'tiffin sambar', 'lentil stew'] },
    { id: 'rava_upma', aliases: ['rava upma', 'upma', 'uppuma', 'semolina upma'] },
    { id: 'ragi_mudde', aliases: ['ragi mudde', 'ragi kali', 'ragi ball', 'kelvaragu kali', 'mudde'] },
    { id: 'ragi_koozh', aliases: ['ragi koozh', 'kelvaragu koozh', 'ragi porridge', 'ragi malt', 'kelvaragu', 'ragi'] },
    { id: 'kambu_koozh', aliases: ['kambu koozh', 'pearl millet', 'kambu', 'bajra'] },
    { id: 'sathu_maavu_dry', aliases: ['sathu maavu powder', 'sathu maavu dry', 'health mix powder', 'dry sathu maavu'] },
    { id: 'sathu_maavu', aliases: ['sathu maavu', 'sathumaavu', 'sattu maavu', 'sattu', 'health mix', 'kanji mix'] },
    { id: 'egg_white', aliases: ['boiled egg white', 'boiled egg whites', 'egg white', 'egg whites'] },
    { id: 'boiled_egg', aliases: ['boiled egg', 'boiled eggs', 'whole egg', 'whole eggs', 'egg bhurji', 'omelette', 'omlette', 'egg', 'eggs'] },
    { id: 'chicken_breast', aliases: ['chicken breast', 'grilled chicken', 'boiled chicken', 'tandoori chicken', 'chicken'] },
    { id: 'paneer', aliases: ['paneer bhurji', 'paneer tikka', 'grilled paneer', 'paneer', 'cottage cheese'] },
    { id: 'kondakadalai', aliases: ['kondakadalai', 'kala chana', 'boiled chana', 'chickpeas', 'chickpea', 'chana', 'channa', 'chole'] },
    { id: 'moong_sundal', aliases: ['moong sundal', 'pachai payaru', 'green moong', 'moong dal sundal', 'sprouts', 'sundal', 'moong'] },
    { id: 'whey_protein', aliases: ['whey protein', 'protein shake', 'whey isolate', 'whey', 'protein scoop'] },
    { id: 'milk_toned', aliases: ['toned milk', 'skim milk', 'warm milk', 'milk', 'paal'] },
    { id: 'curd_plain', aliases: ['plain curd', 'curd', 'dahi', 'yogurt', 'yoghurt', 'thayir'] },
    { id: 'roasted_peanuts', aliases: ['roasted peanuts', 'roasted peanut', 'peanuts', 'peanut', 'verkadalai', 'groundnuts', 'groundnut'] },
    { id: 'chapati', aliases: ['whole wheat roti', 'chapati', 'chapatis', 'chapathi', 'chapathis', 'roti', 'rotis', 'phulka', 'phulkas', 'paratha', 'parathas'] },
    { id: 'steamed_rice', aliases: ['steamed rice', 'white rice', 'ponni rice', 'cooked rice', 'rice', 'sadam', 'chawal'] },
    { id: 'dal_tadka', aliases: ['dal tadka', 'toor dal', 'dal fry', 'yellow dal', 'dal', 'dhal', 'paruppu', 'lentils'] },
    { id: 'banana', aliases: ['yelakki banana', 'robusta banana', 'bananas', 'banana', 'vazhaipazham'] }
  ];

  // Smart study subject alias hints mapping shorthand ("coding", "dsa", "math", "phys") to user subjects
  const SUBJECT_SYNONYM_GROUPS = [
    ['computer science', 'cs', 'coding', 'code', 'programming', 'dsa', 'algorithms', 'algo', 'python', 'java', 'kotlin', 'web dev', 'system design', 'os', 'dbms'],
    ['maths', 'math', 'mathematics', 'calculus', 'algebra', 'linear algebra', 'probability', 'stats', 'statistics', 'trigonometry'],
    ['physics', 'phys', 'mechanics', 'electromagnetism', 'optics', 'quantum', 'thermodynamics'],
    ['exam prep', 'exam', 'revision', 'mock test', 'past paper', 'gate', 'jee', 'neet', 'upsc', 'cat', 'prep'],
    ['chemistry', 'chem', 'organic', 'inorganic'],
    ['biology', 'bio', 'anatomy', 'botany']
  ];

  const WORD_NUMBERS = {
    half: 0.5, quarter: 0.25, a: 1, an: 1, one: 1, two: 2, three: 3,
    four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10
  };

  function getFoodById(id) {
    return (window.FIDDY_INDIAN_FOODS || []).find((f) => f.id === id) || null;
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function extractQuantityBefore(prefixText) {
    const clean = (prefixText || '').trim().toLowerCase();
    if (!clean) return { count: 1, grams: null, unitLabel: null };

    const weightMatch = clean.match(/(\d+(?:\.\d+)?)\s*(g|gm|gms|gram|grams|ml|milliliters?)\b(?:\s+of)?$/i);
    if (weightMatch) {
      const amount = parseFloat(weightMatch[1]);
      const unit = weightMatch[2].toLowerCase().startsWith('m') ? 'ml' : 'g';
      if (amount > 0) return { count: null, grams: Math.round(amount), unitLabel: `${Math.round(amount)}${unit}` };
    }

    const fracMatch = clean.match(/(\d+)\s*\/\s*(\d+)\s*(?:(glass|glasses|bowl|bowls|katori|katoris|cup|cups|plate|plates|piece|pieces|pcs|scoop|scoops|handful|handfuls|tbsp|tablespoon|tablespoons|tsp|serving|servings|slice|slices)\b)?(?:\s+of)?$/i);
    if (fracMatch) {
      const num = parseFloat(fracMatch[1]) / parseFloat(fracMatch[2]);
      if (num > 0) return { count: num, grams: null, unitLabel: fracMatch[3] || null };
    }

    const numMatch = clean.match(/(\d+(?:\.\d+)?)\s*(?:(glass|glasses|bowl|bowls|katori|katoris|cup|cups|plate|plates|piece|pieces|pcs|scoop|scoops|handful|handfuls|tbsp|tablespoon|tablespoons|tsp|serving|servings|slice|slices)\b)?(?:\s+of)?$/i);
    if (numMatch) {
      const num = parseFloat(numMatch[1]);
      if (num > 0 && num <= 50) return { count: num, grams: null, unitLabel: numMatch[2] || null };
    }

    const wordMatch = clean.match(/\b(half|quarter|one|two|three|four|five|six|seven|eight|nine|ten|a|an)\b(?:\s+(?:a|an))?(?:\s+(glass|glasses|bowl|bowls|katori|katoris|cup|cups|plate|plates|piece|pieces|scoop|scoops|handful|tbsp))?(?:\s+of)?$/i);
    if (wordMatch) {
      const val = WORD_NUMBERS[wordMatch[1].toLowerCase()];
      if (val) return { count: val, grams: null, unitLabel: wordMatch[2] || null };
    }

    return { count: 1, grams: null, unitLabel: null };
  }

  function parseMealText(promptText) {
    const raw = String(promptText || '').trim();
    if (!raw) return [];

    const segments = raw
      .split(/(?:,|\n|;|\+|&|\band\b|\bwith\b|\bplus\b)/i)
      .map((s) => s.trim())
      .filter(Boolean);

    const savedRecipes = (window.FiddyStore && window.FiddyStore.getState().recipes) || [];
    const parsedItems = [];

    segments.forEach((segment) => {
      let working = segment.toLowerCase();

      for (let i = 0; i < savedRecipes.length; i++) {
        const rec = savedRecipes[i];
        const recName = (rec.name || '').toLowerCase();
        if (recName && working.includes(recName)) {
          const idx = working.indexOf(recName);
          const qty = extractQuantityBefore(working.slice(0, idx));
          const mult = qty.grams !== null && rec.servingGrams > 0
            ? qty.grams / rec.servingGrams
            : (qty.count || 1);
          parsedItems.push({
            name: rec.name,
            servingLabel: qty.grams !== null ? `${qty.grams}g` : (mult === 1 ? rec.servingLabel : `${mult}× ${rec.servingLabel}`),
            weightGrams: Math.round(rec.servingGrams * mult),
            calories: Math.round(rec.perServing.calories * mult),
            protein_g: Math.round(rec.perServing.protein_g * mult * 10) / 10,
            carbs_g: Math.round(rec.perServing.carbs_g * mult * 10) / 10,
            fat_g: Math.round(rec.perServing.fat_g * mult * 10) / 10,
            fiber_g: Math.round(rec.perServing.fiber_g * mult * 10) / 10
          });
          working = working.slice(idx + recName.length);
        }
      }

      let safety = 0;
      while (working.trim() && safety < 6) {
        safety++;
        let bestMatch = null;

        for (let r = 0; r < FOOD_ALIAS_RULES.length; r++) {
          const rule = FOOD_ALIAS_RULES[r];
          for (let a = 0; a < rule.aliases.length; a++) {
            const alias = rule.aliases[a];
            const regex = new RegExp(`\\b${escapeRegex(alias)}\\b`, 'i');
            const m = regex.exec(working);
            if (m) {
              if (
                !bestMatch ||
                m.index < bestMatch.index ||
                (m.index === bestMatch.index && alias.length > bestMatch.alias.length)
              ) {
                bestMatch = { foodId: rule.id, alias, index: m.index, length: m[0].length };
              }
            }
          }
        }

        if (!bestMatch) break;

        const food = getFoodById(bestMatch.foodId);
        if (food) {
          const prefix = working.slice(0, bestMatch.index);
          const qty = extractQuantityBefore(prefix);
          let grams = food.servingGrams;
          let servingLabel = food.servingLabel;

          if (qty.grams !== null) {
            grams = qty.grams;
            servingLabel = qty.unitLabel || `${grams}g`;
          } else {
            const count = qty.count || 1;
            grams = Math.round(food.servingGrams * count);
            servingLabel = count === 1
              ? (qty.unitLabel ? `1 ${qty.unitLabel}` : food.servingLabel)
              : `${count}× ${food.servingLabel}`;
          }

          const scaled = window.scaleFoodItem(food, grams);
          parsedItems.push({
            name: food.name,
            servingLabel,
            weightGrams: scaled.weightGrams,
            calories: scaled.calories,
            protein_g: scaled.protein_g,
            carbs_g: scaled.carbs_g,
            fat_g: scaled.fat_g,
            fiber_g: scaled.fiber_g
          });
        }

        working = working.slice(bestMatch.index + bestMatch.length);
      }
    });

    return parsedItems;
  }

  /**
   * Matches freeform study text ("45m physics", "2h coding", "1.5h calculus") to a configured Subject.
   */
  function matchConfiguredSubject(lowerText) {
    const subjects = (window.FiddyStore && window.FiddyStore.getState().subjects) || [];

    // 1. Direct exact/word match against user's configured Subject names (longest first)
    const sorted = [...subjects].sort((a, b) => b.name.length - a.name.length);
    for (let i = 0; i < sorted.length; i++) {
      const s = sorted[i];
      const rx = new RegExp(`\\b${escapeRegex(s.name.toLowerCase())}\\b`, 'i');
      if (rx.test(lowerText)) return { subject: s, matchedBy: s.name };
    }

    // 2. Synonym groups mapped back to a matching user subject
    for (let g = 0; g < SUBJECT_SYNONYM_GROUPS.length; g++) {
      const group = SUBJECT_SYNONYM_GROUPS[g];
      const hitAlias = group.find((alias) => new RegExp(`\\b${escapeRegex(alias)}\\b`, 'i').test(lowerText));
      if (hitAlias) {
        const linked = subjects.find((s) => {
          const sLow = s.name.toLowerCase();
          return group.some((alias) => sLow === alias || sLow.includes(alias) || alias.includes(sLow));
        });
        if (linked) return { subject: linked, matchedBy: hitAlias };
      }
    }

    return null;
  }

  function extractDurationMinutes(lower) {
    let total = 0;
    const hrMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i);
    const minMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minutes?)\b/i);
    if (hrMatch) total += Math.round(parseFloat(hrMatch[1]) * 60);
    if (minMatch) total += Math.round(parseFloat(minMatch[1]));
    return total;
  }

  function detectCommandIntent(rawInput) {
    const text = String(rawInput || '').trim();
    if (!text) return null;
    const lower = text.toLowerCase();

    // 1. Bodyweight intent: "68.5 kg" or "weight 68.5"
    const weightOnly = lower.match(/^(?:(?:body)?weight\s*[:=]?\s*)?(\d{2,3}(?:\.\d+)?)\s*(?:kg|kgs|kilograms?)?$/i);
    if (weightOnly && (lower.includes('kg') || lower.includes('weight'))) {
      const kg = parseFloat(weightOnly[1]);
      if (kg >= 25 && kg <= 250) {
        return {
          type: 'bodyweight',
          label: `Log Bodyweight · ${kg} kg`,
          badge: 'Bodyweight',
          payload: { weightKg: kg }
        };
      }
    }

    // 2. Hydration intent: "500ml water" / "water 250ml"
    if (/\b(water|hydrate|hydration)\b/i.test(lower)) {
      const mlMatch = lower.match(/(\d+(?:\.\d+)?)\s*(l|liter|liters|litre|litres|ml)?/i);
      let ml = 250;
      if (mlMatch) {
        const num = parseFloat(mlMatch[1]);
        const unit = (mlMatch[2] || 'ml').toLowerCase();
        ml = unit.startsWith('l') ? Math.round(num * 1000) : Math.round(num);
      }
      ml = Math.max(50, Math.min(3000, ml));
      return {
        type: 'water',
        label: `Add Water · +${ml} ml`,
        badge: 'Hydration',
        payload: { waterMl: ml }
      };
    }

    // 3. Subject-Aware Study / Deep Work intent ("45m physics", "2h coding", "60m deep work algorithms")
    const subjectMatch = matchConfiguredSubject(lower);
    const hasStudyKeyword = /\b(deep\s*work|study|studying|pomodoro|flowtime|focus|reading|coding|dsa|lecture|revision|revise|homework|assignment)\b/i.test(lower);
    const parsedDur = extractDurationMinutes(lower);

    if ((subjectMatch && (parsedDur > 0 || hasStudyKeyword)) || hasStudyKeyword) {
      const durationMin = parsedDur > 0 ? parsedDur : 45;
      const cleanedNotes = text
        .replace(/\b\d+(?:\.\d+)?\s*(?:h|hr|hrs|hour|hours|m|min|mins|minutes?)\b/gi, '')
        .replace(/\b(study|studying|pomodoro|flowtime|focus|block|session)\b/gi, '')
        .trim();

      const subjObj = subjectMatch ? subjectMatch.subject : null;
      const subjectName = subjObj ? subjObj.name : (cleanedNotes || 'Deep Work');
      const noteText = subjObj && cleanedNotes.toLowerCase() !== subjObj.name.toLowerCase() ? cleanedNotes : '';

      return {
        type: 'study',
        label: `Log Study · ${subjectName} (${durationMin} min)`,
        badge: subjObj ? `Study · ${subjObj.name}` : 'Study',
        payload: {
          subjectId: subjObj ? subjObj.id : null,
          subject: subjectName,
          color: subjObj ? subjObj.color : '#10B981',
          durationMin,
          mode: 'manual',
          notes: noteText
        }
      };
    }

    // 4. Workout / Run / Skipping / Badminton / Strength intent
    const isWorkout = /\b(run|running|jog|jogging|5k|10k|km|skip|skipping|jump\s*rope|badminton|tennis|football|cricket|sports|pushups?|pullups?|squats?|strength|workout|gym|hiit|calisthenics|mobility|walk|walking)\b/i.test(lower);
    if (isWorkout) {
      let activityType = 'Running';
      if (/\b(skip|skipping|jump\s*rope)\b/i.test(lower)) activityType = 'Skipping';
      else if (/\b(badminton|tennis|football|cricket|sports)\b/i.test(lower)) activityType = 'Badminton / Sports';
      else if (/\b(hiit|interval|intervals)\b/i.test(lower)) activityType = 'HIIT / Intervals';
      else if (/\b(pushups?|pullups?|squats?|strength|gym|calisthenics|bodyweight)\b/i.test(lower)) activityType = 'Bodyweight Strength';
      else if (/\b(mobility|walk|walking|stretch)\b/i.test(lower)) activityType = 'Mobility / Walk';

      let distanceKm = 0;
      const distMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:km|k)\b/i);
      if (distMatch) distanceKm = parseFloat(distMatch[1]);

      let durationMin = parsedDur > 0 ? parsedDur : (distanceKm > 0 ? Math.round(distanceKm * 5.5) : 30);

      let reps = 0;
      const repMatch = lower.match(/(\d+)\s*(?:reps?|skips?|jumps?|pushups?|pullups?|squats?)\b/i);
      if (repMatch) reps = parseInt(repMatch[1], 10);

      const intensity = /\b(easy|light|recovery|walk|mobility)\b/i.test(lower)
        ? 'Low'
        : /\b(hard|fast|hiit|sprint|intense|match|5k|10k|skipping)\b/i.test(lower)
          ? 'High'
          : 'Medium';

      const metaBits = [
        `${durationMin}m`,
        distanceKm > 0 ? `${distanceKm} km` : '',
        reps > 0 ? `${reps} reps` : ''
      ].filter(Boolean).join(' · ');

      return {
        type: 'workout',
        label: `Log ${activityType} · ${metaBits}`,
        badge: 'Workout',
        payload: {
          type: activityType,
          durationMin,
          distanceKm,
          reps,
          intensity,
          notes: text
        }
      };
    }

    // 5. Meal intent (matches js/indianFoods.js or saved recipes)
    const items = parseMealText(text);
    if (items.length > 0) {
      const totCal = items.reduce((s, i) => s + i.calories, 0);
      const totPro = Math.round(items.reduce((s, i) => s + i.protein_g, 0) * 10) / 10;
      return {
        type: 'meal',
        label: `Log ${items.length} Food Item${items.length > 1 ? 's' : ''} · ${totCal} kcal (${totPro}g P)`,
        badge: 'Nutrition',
        payload: { items }
      };
    }

    return null;
  }

  return {
    parseMealText,
    detectCommandIntent
  };
})();
