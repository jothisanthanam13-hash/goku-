/**
 * FIDDY 100% Local Offline Tanglish + English Nutrition Parser & Command Intent Engine
 * - Native Tanglish number, fraction, colloquial quantity & Tamil household unit parsing
 * - Compound phrase decomposition (e.g., "kaaramani kulambu rice with vaththal" -> 3 items)
 * - Phonetic spelling normalization & cooking-style modifier awareness
 * - Strict Levenshtein-distance fuzzy matcher (never silently maps unrecognized dishes)
 * - Strict (per100gValue * totalGrams) / 100 scaling for all macros & micronutrients
 * - Zero external APIs or network calls
 */
window.FiddyLocalParser = (function () {
  // Tanglish + English number & quantity dictionary
  const TANGLISH_NUMBERS = {
    oru: 1, onnu: 1, or: 1, one: 1, a: 1, an: 1,
    rendu: 2, irandu: 2, rantu: 2, two: 2,
    moonu: 3, munu: 3, moondru: 3, three: 3,
    naalu: 4, nalu: 4, naangu: 4, four: 4,
    anju: 5, ainthu: 5, aindhu: 5, five: 5,
    aaru: 6, aru: 6, six: 6,
    ezhu: 7, elu: 7, yezhu: 7, seven: 7,
    ettu: 8, yettu: 8, eight: 8,
    onbathu: 9, ombathu: 9, nine: 9,
    pathu: 10, pattu: 10, ten: 10,
    onnarai: 1.5, onnara: 1.5,
    rendarai: 2.5, rendara: 2.5,
    moonarai: 3.5, moonara: 3.5
  };

  const FRACTION_WORDS = {
    arai: 0.5, ara: 0.5, half: 0.5,
    kaal: 0.25, quarter: 0.25,
    mukkal: 0.75, mukkaal: 0.75
  };

  const COLLOQUIAL_QTY = {
    konjam: 0.5, konja: 0.5, konjo: 0.5, little: 0.5, small: 0.5,
    niraiya: 1.5, neraiya: 1.5, naraiya: 1.5, full: 1.5, large: 1.5, heavy: 1.5, extra: 1.5
  };

  const WEIGHT_UNIT_SET = new Set(['g', 'gm', 'gms', 'gram', 'grams', 'ml', 'milliliter', 'milliliters', 'millilitre', 'millilitres']);

  const UNIT_CANONICAL = {
    tumbler: 'tumbler', tumblers: 'tumbler',
    glass: 'glass', glasses: 'glass',
    cup: 'cup', cups: 'cup',
    kinnam: 'kinnam', kinnams: 'kinnam',
    bowl: 'bowl', bowls: 'bowl',
    katori: 'bowl', katoris: 'bowl',
    plate: 'plate', plates: 'plate',
    karandi: 'karandi', karandis: 'karandi', ladle: 'karandi', ladles: 'karandi',
    tbsp: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp',
    spoon: 'spoon', spoons: 'spoon',
    tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
    piece: 'piece', pieces: 'piece', pcs: 'pcs', pc: 'pcs',
    slice: 'slice', slices: 'slice',
    biscuit: 'biscuit', biscuits: 'biscuit', cookie: 'biscuit', cookies: 'biscuit',
    square: 'square', squares: 'square',
    cube: 'cube', cubes: 'cube',
    scoop: 'scoop', scoops: 'scoop',
    handful: 'handful', handfuls: 'handful',
    serving: 'serving', servings: 'serving',
    pack: 'pack', packs: 'pack', packet: 'pack', packets: 'pack', sachet: 'pack', sachets: 'pack',
    medium: 'medium', med: 'medium',
    bar: 'bar', bars: 'bar',
    bottle: 'bottle', bottles: 'bottle', can: 'bottle', cans: 'bottle'
  };

  const FIXED_UNIT_GRAMS = {
    karandi: 50,
    tbsp: 15,
    spoon: 15,
    tsp: 5,
    square: 10
  };

  // Phonetic spelling & plural normalizer for Tanglish + Tamil Nadu + English foods
  const PHONETIC_REPLACEMENTS = [
    [/\b(thosai|dosai|dosas|thosa|dhosa|dhosai|dhosas)\b/g, 'dosa'],
    [/\b(idly|idlies|idlis|iddli|idlyy|idlii)\b/g, 'idli'],
    [/\b(muttai|mutta|mottai|motta)\b/g, 'muttai'],
    [/\beggs\b/g, 'egg'],
    [/\b(satham|saadham|saadam|saatham|soru|choru|sooru)\b/g, 'sadam'],
    [/\b(paal|paalu|pal)\b/g, 'paal'],
    [/\b(thayir|thair|tayir|thayiru)\b/g, 'thayir'],
    [/\b(sambhar|sambaar|sambhr|sambar)\b/g, 'sambar'],
    [/\b(chapathi|chappathi|chappati|chapathis|chapatis|chappathis)\b/g, 'chapati'],
    [/\b(porotta|parota|porota|barotta|parottas|porottas)\b/g, 'parotta'],
    [/\b(verkadala|ver\s+kadalai|ver\s+kadala|nilakadalai|nilakadala)\b/g, 'verkadalai'],
    [/\b(kadala)\b/g, 'kadalai'],
    [/\b(chundal|sundl)\b/g, 'sundal'],
    [/\b(kelvaragu|kezhvaragu|keppai|raghi)\b/g, 'ragi'],
    [/\b(payiru|payru|payaru)\b/g, 'payaru'],
    [/\b(pappu|parupu|paruppu)\b/g, 'paruppu'],
    [/\b(vazhaipazham|valaipazham|vazhapazham|pazham|bananas)\b/g, 'banana'],
    [/\b(thakkali|thakali|takali|takkali)\b/g, 'thakkali'],
    [/\b(elumichai|elumicha|elumbichai)\b/g, 'elumichai'],
    [/\b(thengai|thenga|tengai)\b/g, 'thengai'],
    [/\b(vadai|vada|vadais|vadas|vadaiy)\b/g, 'vadai'],
    [/\b(kuzhambu|kulambu|kolambu|kozhambu|kolumbu)\b/g, 'kulambu'],
    [/\b(koozhu|kool|koozh)\b/g, 'koozh'],
    [/\b(ganji|kanji)\b/g, 'kanji'],
    [/\b(sathumaavu|sathumavu|sathu\s+mavu|sattu\s+maavu|sattumaavu)\b/g, 'sathu maavu'],
    [/\b(kotthu|kothu)\b/g, 'kothu'],
    [/\b(kalaki|kalakki|kalakkiy)\b/g, 'kalakki'],
    [/\b(omlette|omlet|omelet|omelette)\b/g, 'omelette'],
    [/\b(biriyani|briyani|biryani|biryaani)\b/g, 'biryani'],
    [/\b(puri|pooris|puris)\b/g, 'poori'],
    [/\b(uthappam|oothappam|utthapam|uttapam|uthapam)\b/g, 'uttapam'],
    [/\b(khichdi|khichadi|kitchadi|kichadi)\b/g, 'kichadi'],
    [/\b(uppuma|upma|uppma)\b/g, 'upma'],
    [/\b(nei|ney)\b/g, 'ghee'],
    [/\b(kaapi|kapi|koffee|cofee)\b/g, 'coffee'],
    [/\b(meenu|meen)\b/g, 'meen'],
    [/\b(chalna|salna)\b/g, 'salna'],
    [/\b(pasi|paasi)\b/g, 'paasi'],
    [/\b(pachai|pacha)\b/g, 'pachai'],
    [/\b(kaara|kara)\b/g, 'kara'],
    [/\b(medu|medhu|methu)\b/g, 'medhu'],
    [/\b(ulundu|ulundhu)\b/g, 'ulundhu'],
    [/\b(avicha|avichha|vecha)\b/g, 'avicha'],
    [/\b(poricha|porichha)\b/g, 'poricha'],
    [/\b(varutha|varuthha)\b/g, 'varutha'],
    [/\b(karamani|kaaramani|karamni)\b/g, 'kaaramani'],
    [/\b(vaththal|vatthal|vathal|vadagam|vadam)\b/g, 'vaththal'],
    [/\b(vendakai|vendakkai)\b/g, 'vendakkai'],
    [/\b(kathirikai|kathirikkai|katharikai)\b/g, 'kathirikkai'],
    [/\b(urulaikizhangu|urulaikilangu|urulai)\b/g, 'urulaikizhangu'],
    [/\b(kirai|keerai)\b/g, 'keerai'],
    [/\b(idiappam|idiyappam)\b/g, 'idiyappam'],
    [/\b(aappam|appam)\b/g, 'appam'],
    [/\b(pittu|puttu)\b/g, 'puttu'],
    [/\b(sarkkarai|sakkarai|chakkara)\b/g, 'sakkarai'],
    [/\b(urugai|oorugai)\b/g, 'oorugai'],
    [/\b(pappadam|papadam|appalam)\b/g, 'appalam'],
    [/\b(kuruma|kurma|korma)\b/g, 'kurma'],
    [/\b(mealmaker|meal\s+maker)\b/g, 'soya chunks'],
    [/\b(godhumai|gothumai)\b/g, 'wheat'],
    [/\b(neermor|neer\s+mor)\b/g, 'buttermilk'],
    [/\b(kozhukattai|kolukattai|kozhukatai)\b/g, 'kozhukattai'],
    [/\b(athirasam|adhirasam|adirasam)\b/g, 'athirasam'],
    [/\b(elaneer|ilaneer|elani|ilani)\b/g, 'elaneer'],
    [/\b(nellikai|nellikkai|nelli)\b/g, 'nellikai'],
    [/\b(murungai|murunga)\b/g, 'murungai'],
    [/\b(eral|iraal|iral|prawns|shrimps)\b/g, 'eral'],
    [/\b(nandu|nandhu)\b/g, 'nandu'],
    [/\b(pavakkai|paavakkai|pakarkai|pagarkai)\b/g, 'pavakkai'],
    [/\b(vazhaipoo|valaipoo)\b/g, 'vazhaipoo'],
    [/\b(vazhaithandu|valaithandu)\b/g, 'vazhaithandu'],
    [/\b(vazhakkai|valakkai)\b/g, 'vazhakkai'],
    [/\b(karuvadu|karuvaadu)\b/g, 'karuvadu'],
    [/\b(vellarikkai|vellarikai)\b/g, 'vellarikkai'],
    [/\b(mambazham|maambazham)\b/g, 'mambazham'],
    [/\b(tharpoosani|tharboosani)\b/g, 'tharpoosani'],
    [/\b(madhulai|maadhulai)\b/g, 'madhulai'],
    [/\b(pattani|patani)\b/g, 'pattani'],
    [/\b(paayasam|payasam)\b/g, 'payasam'],
    [/\bsugars\b/g, 'sugar'],
    [/\bapples\b/g, 'apple'],
    [/\boranges\b/g, 'orange'],
    [/\b(mangoes|mangos)\b/g, 'mango'],
    [/\bguavas\b/g, 'guava'],
    [/\balmonds\b/g, 'almond'],
    [/\bcashews\b/g, 'cashew'],
    [/\bwalnuts\b/g, 'walnut'],
    [/\bpistachios\b/g, 'pistachio'],
    [/\boreos\b/g, 'oreo'],
    [/\bsamosas\b/g, 'samosa'],
    [/\bpuffs\b/g, 'puff'],
    [/\bburgers\b/g, 'burger'],
    [/\bsandwiches\b/g, 'sandwich'],
    [/\bpizzas\b/g, 'pizza'],
    [/\b(donuts|doughnuts|doughnut)\b/g, 'donut'],
    [/\bbrownies\b/g, 'brownie'],
    [/\bcupcakes\b/g, 'cupcake'],
    [/\brusks\b/g, 'rusk'],
    [/\bcarrots\b/g, 'carrot'],
    [/\btomatoes\b/g, 'tomato'],
    [/\bonions\b/g, 'onion'],
    [/\bpotatoes\b/g, 'potato'],
    [/\bcucumbers\b/g, 'cucumber'],
    [/\bstrawberries\b/g, 'strawberry'],
    [/\bkiwis\b/g, 'kiwi'],
    [/\bpears\b/g, 'pear']
  ];

  // Filler / noise words stripped when checking unmatched residual phrases
  const FILLER_WORDS = new Set([
    'of', 'in', 'with', 'for', 'my', 'i', 'had', 'ate', 'eat', 'eating', 'drank', 'drink',
    'saapten', 'sapten', 'saptain', 'kudichen', 'kudichan', 'breakfast', 'lunch', 'dinner',
    'snack', 'morning', 'evening', 'night', 'today', 'some', 'just', 'only', 'hot', 'warm',
    'fresh', 'home', 'homemade', 'hotel', 'served', 'side', 'dish'
  ]);

  const ALREADY_FRIED_IDS = new Set([
    'fish_fry', 'omelette', 'kalakki', 'poori', 'medhu_vadai', 'paruppu_vadai',
    'chicken_65', 'vaththal', 'fried_appalam', 'bajji_bonda', 'potato_fry',
    'kathirikkai_fry', 'egg_fried_rice', 'french_fries', 'samosa', 'onion_pakoda',
    'vazhakkai_bajji', 'paneer_pakora', 'fried_chicken', 'bhatura', 'murukku',
    'madras_mixture', 'ribbon_pakoda', 'banana_chips', 'potato_chips', 'jalebi',
    'gulab_jamun', 'athirasam', 'fried_egg', 'chicken_lollipop', 'karuvadu_fry',
    'vazhakkai_fry', 'seppankizhangu_roast'
  ]);

  // Study subject synonym groups for Command Palette
  const SUBJECT_SYNONYM_GROUPS = [
    ['computer science', 'cs', 'coding', 'code', 'programming', 'dsa', 'algorithms', 'algo', 'python', 'java', 'kotlin', 'web dev', 'system design', 'os', 'dbms'],
    ['maths', 'math', 'mathematics', 'calculus', 'algebra', 'linear algebra', 'probability', 'stats', 'statistics', 'trigonometry'],
    ['physics', 'phys', 'mechanics', 'electromagnetism', 'optics', 'quantum', 'thermodynamics'],
    ['exam prep', 'exam', 'revision', 'mock test', 'past paper', 'gate', 'jee', 'neet', 'upsc', 'cat', 'prep'],
    ['chemistry', 'chem', 'organic', 'inorganic'],
    ['biology', 'bio', 'anatomy', 'botany']
  ];

  function getFoods() {
    return window.getAllFoods ? window.getAllFoods() : (window.FIDDY_INDIAN_FOODS || []);
  }

  function getFoodById(id) {
    return getFoods().find((f) => f.id === id) || null;
  }

  function escapeRegex(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normalizeText(str) {
    let s = String(str || '')
      .toLowerCase()
      .replace(/['"`’]/g, '')
      .replace(/\bhide\s*(?:&|and|n)\s*seek\b/g, 'hideandseekdish')
      .replace(/\b50\s*[-/]\s*50\b/g, 'fiftyfiftydish')
      .replace(/\b7[\s-]*up\b/g, 'sevenupdish')
      .replace(/[^a-z0-9./+\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Protect special food compounds so phonetic/number/hyphen rules don't corrupt them
    s = s
      .replace(/\bhalf[\s-]*boil(?:ed)?\b/g, 'halfboil_dish')
      .replace(/\bkal[\s-]+(dosa|dosai|thosai|dhosa)\b/g, 'kaldosa_dish')
      .replace(/\bkallu[\s-]+(dosa|dosai|thosai)\b/g, 'kaldosa_dish')
      .replace(/\bghee[\s-]+roast\b/g, 'gheeroast_dish')
      .replace(/\b(nei|ney)[\s-]+roast\b/g, 'gheeroast_dish')
      .replace(/\bchicken[\s-]*65\b/g, 'chicken65_dish')
      .replace(/\bfried[\s-]+rice\b/g, 'friedrice_dish')
      .replace(/\bfried[\s-]+(appalam|papad|pappadam)\b/g, 'friedappalam_dish')
      .replace(/\bfried[\s-]+(vathal|vaththal)\b/g, 'friedvathal_dish')
      .replace(/\broasted[\s-]+(papad|appalam)\b/g, 'roastedpapad_dish')
      .replace(/\bvatha[\s-]+(kulambu|kuzhambu)\b/g, 'vathakulambu_dish')
      .replace(/\bvathal[\s-]+(kulambu|kuzhambu)\b/g, 'vathakulambu_dish')
      .replace(/\bmoru?[\s-]+(kulambu|kuzhambu)\b/g, 'morukulambu_dish')
      .replace(/-/g, ' ');

    for (let i = 0; i < PHONETIC_REPLACEMENTS.length; i++) {
      s = s.replace(PHONETIC_REPLACEMENTS[i][0], PHONETIC_REPLACEMENTS[i][1]);
    }

    // Restore protected tokens into canonical searchable forms
    s = s
      .replace(/\bhideandseekdish\b/g, 'hide and seek')
      .replace(/\bfiftyfiftydish\b/g, '50 50')
      .replace(/\bsevenupdish\b/g, '7up')
      .replace(/\bhalfboil_dish\b/g, 'halfboil')
      .replace(/\bkaldosa_dish\b/g, 'kal dosa')
      .replace(/\bgheeroast_dish\b/g, 'ghee roast')
      .replace(/\bchicken65_dish\b/g, 'chicken 65')
      .replace(/\bfriedrice_dish\b/g, 'fried rice')
      .replace(/\bfriedappalam_dish\b/g, 'fried appalam')
      .replace(/\bfriedvathal_dish\b/g, 'fried vathal')
      .replace(/\broastedpapad_dish\b/g, 'roasted papad')
      .replace(/\bvathakulambu_dish\b/g, 'vatha kulambu')
      .replace(/\bmorukulambu_dish\b/g, 'moru kulambu');

    return s.replace(/\s+/g, ' ').trim();
  }

  /**
   * Classic Levenshtein edit distance for offline fuzzy Tanglish typo matching.
   */
  function levenshtein(a, b) {
    const s = String(a || '');
    const t = String(b || '');
    const m = s.length;
    const n = t.length;
    if (m === 0) return n;
    if (n === 0) return m;
    if (s === t) return 0;

    let prev = new Array(n + 1);
    let curr = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;

    for (let i = 1; i <= m; i++) {
      curr[0] = i;
      const sc = s.charCodeAt(i - 1);
      for (let j = 1; j <= n; j++) {
        const cost = sc === t.charCodeAt(j - 1) ? 0 : 1;
        curr[j] = Math.min(
          prev[j] + 1,
          curr[j - 1] + 1,
          prev[j - 1] + cost
        );
      }
      const tmp = prev;
      prev = curr;
      curr = tmp;
    }
    return prev[n];
  }

  function stringSimilarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 1;
    return Math.max(0, 1 - levenshtein(a, b) / maxLen);
  }

  /**
   * Builds normalized alias index for all foods in FIDDY_INDIAN_FOODS.
   */
  function buildAliasIndex() {
    const foods = getFoods();
    const index = [];
    foods.forEach((food) => {
      const seen = new Set();
      const explicitAliases = food.aliases || [];
      const rawList = [
        { text: food.name, isExplicit: false },
        ...explicitAliases.map((a) => ({ text: a, isExplicit: true }))
      ];
      rawList.forEach(({ text: rawAlias, isExplicit }) => {
        const minLen = isExplicit ? 2 : 3;
        const noParens = String(rawAlias || '').replace(/\(.*?\)/g, ' ').replace(/\//g, ' ').trim();
        [rawAlias, noParens].forEach((candidate) => {
          const norm = normalizeText(candidate);
          if (norm && norm.length >= minLen && !seen.has(norm)) {
            seen.add(norm);
            index.push({ food, foodId: food.id, alias: norm });
          }
          const plain = String(candidate || '').toLowerCase().replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
          if (plain && plain.length >= minLen && !seen.has(plain)) {
            seen.add(plain);
            index.push({ food, foodId: food.id, alias: plain });
          }
        });
      });
    });
    // Longest aliases first for greedy compound matching; custom foods win equal-length ties
    index.sort((a, b) => (b.alias.length - a.alias.length) || ((b.food.isCustom ? 1 : 0) - (a.food.isCustom ? 1 : 0)));
    return index;
  }

  function parseNumToken(tok) {
    if (!tok) return null;
    if (/^\d+(?:\.\d+)?$/.test(tok)) return parseFloat(tok);
    const frac = tok.match(/^(\d+)\/(\d+)$/);
    if (frac && parseFloat(frac[2]) > 0) return parseFloat(frac[1]) / parseFloat(frac[2]);
    if (TANGLISH_NUMBERS[tok] !== undefined) return TANGLISH_NUMBERS[tok];
    if (FRACTION_WORDS[tok] !== undefined) return FRACTION_WORDS[tok];
    if (COLLOQUIAL_QTY[tok] !== undefined) return COLLOQUIAL_QTY[tok];
    return null;
  }

  function parseInlineWeight(tok) {
    const m = String(tok || '').match(/^(\d+(?:\.\d+)?)(g|gm|gms|gram|grams|ml|milliliters?)$/i);
    if (m) {
      const val = parseFloat(m[1]);
      const u = m[2].toLowerCase().startsWith('m') ? 'ml' : 'g';
      if (val > 0) return { grams: Math.round(val), unit: u, unitRaw: `${Math.round(val)}${u}` };
    }
    return null;
  }

  /**
   * Parses quantity & unit tokens from a prefix string right before a food match.
   * Returns { count, grams, unit, unitRaw, consumedPrefix, residualText }
   */
  function extractQtyFromPrefix(prefixStr) {
    const tokens = String(prefixStr || '').trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) {
      return { count: 1, grams: null, unit: null, unitRaw: null, hasQty: false, residualText: '' };
    }

    // Strip trailing connector "of"
    let end = tokens.length;
    if (end > 0 && tokens[end - 1] === 'of') end--;

    // 1. Trailing inline weight e.g. "... 150g"
    if (end >= 1) {
      const w = parseInlineWeight(tokens[end - 1]);
      if (w) {
        return {
          count: null, grams: w.grams, unit: w.unit, unitRaw: w.unitRaw, hasQty: true,
          residualText: tokens.slice(0, end - 1).join(' ')
        };
      }
    }

    // 2. Trailing separated weight e.g. "... 150 g" or "... 250 ml"
    if (end >= 2 && WEIGHT_UNIT_SET.has(tokens[end - 1]) && /^\d+(?:\.\d+)?$/.test(tokens[end - 2])) {
      const val = Math.round(parseFloat(tokens[end - 2]));
      const u = tokens[end - 1].startsWith('m') ? 'ml' : 'g';
      return {
        count: null, grams: val, unit: u, unitRaw: `${val}${u}`, hasQty: true,
        residualText: tokens.slice(0, end - 2).join(' ')
      };
    }

    // 3. Optional unit at end + preceding number/fraction e.g. "oru arai plate", "rendu karandi", "konjam", "karandi"
    let unit = null;
    let unitRaw = null;
    let cursor = end;
    if (cursor >= 1 && UNIT_CANONICAL[tokens[cursor - 1]]) {
      unit = UNIT_CANONICAL[tokens[cursor - 1]];
      unitRaw = tokens[cursor - 1];
      cursor--;
    }

    if (cursor >= 1) {
      const lastNum = parseNumToken(tokens[cursor - 1]);
      if (lastNum !== null) {
        let total = lastNum;
        cursor--;
        // Support compound "oru arai" (1.5), "rendu arai" (2.5), "1 half" (1.5)
        if (cursor >= 1 && FRACTION_WORDS[tokens[cursor]] !== undefined) {
          const prevNum = parseNumToken(tokens[cursor - 1]);
          if (prevNum !== null && prevNum >= 1) {
            total = prevNum + lastNum;
            cursor--;
          }
        }
        return {
          count: total, grams: null, unit, unitRaw, hasQty: true,
          residualText: tokens.slice(0, cursor).join(' ')
        };
      }
    }

    // Bare unit without number e.g. "karandi", "tumbler", "kinnam"
    if (unit) {
      return {
        count: 1, grams: null, unit, unitRaw, hasQty: true,
        residualText: tokens.slice(0, cursor).join(' ')
      };
    }

    return {
      count: 1, grams: null, unit: null, unitRaw: null, hasQty: false,
      residualText: tokens.join(' ')
    };
  }

  /**
   * Checks if a trailing suffix string after the last food match is purely a quantity/weight
   * (e.g., "50g", "100 ml", "2 karandi", "3").
   */
  function extractQtyFromSuffix(suffixStr) {
    const tokens = String(suffixStr || '').trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return null;

    if (tokens.length === 1) {
      const w = parseInlineWeight(tokens[0]);
      if (w) return { count: null, grams: w.grams, unit: w.unit, unitRaw: w.unitRaw, consumedAll: true };
      const n = parseNumToken(tokens[0]);
      if (n !== null && tokens[0] !== 'a' && tokens[0] !== 'an') {
        return { count: n, grams: null, unit: null, unitRaw: null, consumedAll: true };
      }
    }

    if (tokens.length === 2) {
      if (/^\d+(?:\.\d+)?$/.test(tokens[0]) && WEIGHT_UNIT_SET.has(tokens[1])) {
        const val = Math.round(parseFloat(tokens[0]));
        const u = tokens[1].startsWith('m') ? 'ml' : 'g';
        return { count: null, grams: val, unit: u, unitRaw: `${val}${u}`, consumedAll: true };
      }
      const n = parseNumToken(tokens[0]);
      const u = UNIT_CANONICAL[tokens[1]];
      if (n !== null && u) {
        return { count: n, grams: null, unit: u, unitRaw: tokens[1], consumedAll: true };
      }
    }

    return null;
  }

  function detectCookingStyle(text) {
    const s = String(text || '');
    return {
      hasAvicha: /\b(avicha|boiled)\b/.test(s),
      hasPoricha: /\b(poricha|fried|varuval)\b/.test(s),
      hasVarutha: /\b(varutha|roasted)\b/.test(s),
      hasGhee: /\b(ghee)\b/.test(s)
    };
  }

  function computePortion(food, qty) {
    const baseGrams = food.defaultServingGrams || food.servingGrams || 100;

    if (qty.grams !== null && qty.grams > 0) {
      return {
        grams: Math.round(qty.grams),
        servingLabel: qty.unitRaw || `${Math.round(qty.grams)}g`
      };
    }

    const count = qty.count && qty.count > 0 ? qty.count : 1;
    const countStr = Number.isInteger(count) ? String(count) : String(Math.round(count * 100) / 100);

    // 1. Food-specific unitGrams always takes priority (e.g., 1 tbsp pb = 16g, 1 tbsp honey = 21g, 1 biscuit = 5g)
    if (qty.unit && food.unitGrams) {
      const aliasUnit =
        food.unitGrams[qty.unit] !== undefined ? qty.unit
          : (qty.unit === 'tbsp' && food.unitGrams.spoon !== undefined) ? 'spoon'
          : (qty.unit === 'spoon' && food.unitGrams.tbsp !== undefined) ? 'tbsp'
          : ((qty.unit === 'biscuit' || qty.unit === 'slice' || qty.unit === 'pcs') && food.unitGrams.piece !== undefined) ? 'piece'
          : (qty.unit === 'piece' && food.unitGrams.biscuit !== undefined) ? 'biscuit'
          : (qty.unit === 'piece' && food.unitGrams.slice !== undefined) ? 'slice'
          : (qty.unit === 'glass' && food.unitGrams.tumbler !== undefined) ? 'tumbler'
          : (qty.unit === 'tumbler' && food.unitGrams.glass !== undefined) ? 'glass'
          : (qty.unit === 'kinnam' && food.unitGrams.bowl !== undefined) ? 'bowl'
          : null;

      if (aliasUnit !== null) {
        const grams = Math.round(food.unitGrams[aliasUnit] * count);
        return {
          grams,
          servingLabel: `${countStr} ${qty.unitRaw || qty.unit} (${grams}g)`
        };
      }
    }

    // 2. Fixed universal household units (karandi 50g, tbsp/spoon 15g, tsp 5g, square 10g)
    if (qty.unit && FIXED_UNIT_GRAMS[qty.unit]) {
      const grams = Math.round(FIXED_UNIT_GRAMS[qty.unit] * count);
      return {
        grams,
        servingLabel: `${countStr} ${qty.unitRaw || qty.unit} (${grams}g)`
      };
    }

    // 3. When user writes an explicit count with no unit on a multi-biscuit item (e.g., "2 oreos", "4 parle-g"),
    //    interpret the number as individual biscuits rather than N multi-biscuit servings
    if (!qty.unit && qty.hasQty && food.unitGrams && food.unitGrams.biscuit !== undefined) {
      const grams = Math.round(food.unitGrams.biscuit * count);
      return {
        grams,
        servingLabel: `${countStr} biscuit${count === 1 ? '' : 's'} (${grams}g)`
      };
    }

    const grams = Math.round(baseGrams * count);
    const servingLabel = count === 1
      ? (qty.unitRaw ? `1 ${qty.unitRaw}` : `1 ${food.servingLabel}`)
      : `${countStr}× ${food.servingLabel}`;

    return { grams, servingLabel };
  }

  /**
   * Computes exact + token Levenshtein similarity between user phrase and DB alias.
   */
  function computeStrictFuzzyScore(phrase, alias) {
    if (!phrase || !alias) return { score: 0, minTokenSim: 0, dist: 99 };
    if (phrase === alias) return { score: 1.0, minTokenSim: 1.0, dist: 0 };

    const dist = levenshtein(phrase, alias);
    const wholeSim = stringSimilarity(phrase, alias);

    const pTokens = phrase.split(/\s+/).filter((t) => t.length >= 2);
    const aTokens = alias.split(/\s+/).filter((t) => t.length >= 2);
    if (!pTokens.length || !aTokens.length) return { score: wholeSim, minTokenSim: wholeSim, dist };

    // Require every query token to strongly match an alias token (prevents false positives on foreign dishes)
    let sumP = 0;
    let minTokenSim = 1.0;
    pTokens.forEach((pt) => {
      let best = 0;
      aTokens.forEach((at) => {
        const s = stringSimilarity(pt, at);
        if (s > best) best = s;
      });
      if (best < minTokenSim) minTokenSim = best;
      sumP += best;
    });
    const avgP = sumP / pTokens.length;

    let sumA = 0;
    aTokens.forEach((at) => {
      let best = 0;
      pTokens.forEach((pt) => {
        const s = stringSimilarity(at, pt);
        if (s > best) best = s;
      });
      sumA += best;
    });
    const avgA = sumA / aTokens.length;

    const harmonic = (avgP + avgA) > 0 ? (2 * avgP * avgA) / (avgP + avgA) : 0;
    return { score: Math.max(wholeSim, harmonic), minTokenSim, dist };
  }

  function findAlternatives(foodId, candidateText, aliasIndex) {
    const targetFood = getFoodById(foodId);
    const scores = new Map();

    if (candidateText) {
      aliasIndex.forEach((entry) => {
        if (entry.foodId === foodId) return;
        const { score } = computeStrictFuzzyScore(candidateText, entry.alias);
        const prev = scores.get(entry.foodId) || 0;
        if (score > prev) scores.set(entry.foodId, score);
      });
    }

    if (targetFood) {
      getFoods().forEach((f) => {
        if (f.id === foodId) return;
        const cur = scores.get(f.id) || 0;
        const boost = f.category === targetFood.category ? 0.18 : 0;
        scores.set(f.id, cur + boost);
      });
    }

    return Array.from(scores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map((pair) => pair[0]);
  }

  /**
   * Strict fuzzy matcher for unmatched residuals.
   * Enforces high similarity (>= 0.80), strict edit distance ceiling, and per-token agreement
   * so unrecognized dishes (e.g., "sushi", "avocado toast", "pizza") NEVER silently map to wrong Indian foods.
   */
  function strictFuzzyMatch(rawResidual, cooking, aliasIndex) {
    const cleanedTokens = String(rawResidual || '')
      .replace(/\b(avicha|boiled|poricha|fried|varutha|roasted)\b/g, ' ')
      .split(/\s+/)
      .filter((t) =>
        t.length >= 2 &&
        !FILLER_WORDS.has(t) &&
        !UNIT_CANONICAL[t] &&
        !WEIGHT_UNIT_SET.has(t) &&
        parseNumToken(t) === null &&
        !parseInlineWeight(t)
      );

    const query = cleanedTokens.join(' ').trim();
    if (!query || query.length < 4) return null;

    let best = null;
    for (let i = 0; i < aliasIndex.length; i++) {
      const entry = aliasIndex[i];
      if (entry.alias.length < 4) continue;

      const { score, minTokenSim, dist } = computeStrictFuzzyScore(query, entry.alias);
      const minLen = Math.min(query.length, entry.alias.length);
      const maxLen = Math.max(query.length, entry.alias.length);

      // Guard length disparity (e.g., 4-char word shouldn't match 10-char phrase)
      if (minLen / maxLen < 0.65) continue;

      // Strict edit-distance & similarity gates
      let accepted = false;
      if (cleanedTokens.length === 1) {
        if (minLen >= 4 && minLen <= 5) {
          accepted = dist <= 1 && score >= 0.80;
        } else if (minLen >= 6 && minLen <= 8) {
          accepted = (dist <= 1 && score >= 0.82) || (dist <= 2 && score >= 0.80 && query[0] === entry.alias[0]);
        } else {
          accepted = dist <= 2 && score >= 0.80;
        }
      } else {
        // Multi-word dish: every significant word must strongly align
        accepted = score >= 0.80 && minTokenSim >= 0.76 && dist <= Math.max(2, cleanedTokens.length + 1);
      }

      if (accepted && (!best || score > best.score)) {
        best = { food: entry.food, alias: entry.alias, score, dist };
      }
    }

    if (!best) return null;

    const applyFried = cooking.hasPoricha && !ALREADY_FRIED_IDS.has(best.food.id);
    return {
      food: best.food,
      matchType: 'fuzzy',
      cookingModifier: applyFried ? 'fried' : null,
      query
    };
  }

  /**
   * Finds all non-overlapping exact food spans inside a normalized clause (longest match wins).
   * Enables compound splitting like "kaaramani kulambu rice" -> [kaaramani_kulambu, steamed_rice]
   * while keeping unified dishes like "sambar sadam" intact as 1 item.
   */
  function findNonOverlappingExactSpans(normClause, aliasIndex) {
    const candidates = [];
    for (let i = 0; i < aliasIndex.length; i++) {
      const entry = aliasIndex[i];
      if (entry.alias.length < 2) continue;
      const rx = new RegExp(`\\b${escapeRegex(entry.alias)}\\b`, 'gi');
      let m;
      while ((m = rx.exec(normClause)) !== null) {
        candidates.push({
          start: m.index,
          end: m.index + m[0].length,
          length: m[0].length,
          text: m[0],
          food: entry.food,
          foodId: entry.foodId
        });
      }
    }

    // Sort by longest span first, custom foods win equal-length ties, then earliest index
    candidates.sort((a, b) => (b.length - a.length) || ((b.food.isCustom ? 1 : 0) - (a.food.isCustom ? 1 : 0)) || (a.start - b.start));

    const selected = [];
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      const overlaps = selected.some((s) => !(c.end <= s.start || c.start >= s.end));
      if (!overlaps) selected.push(c);
    }

    // Order left-to-right as written by the user
    selected.sort((a, b) => a.start - b.start);
    return selected;
  }

  function splitMealClauses(rawText) {
    const protectedStr = String(rawText || '')
      .replace(/\bhide\s*(?:&|and|n)\s*seek\b/gi, 'hide_and_seek_token');
    return protectedStr
      .split(/(?:,|\n|;|\+|&|\band\b|\bwith\b|\bplus\b|\bkooda\b|\bkuda\b|\bapram\b|\bapparam\b|\bappuram\b|\bmatrum\b|\bathukooda\b|\badhukooda\b)/i)
      .map((s) => s.replace(/hide_and_seek_token/g, 'hide and seek').trim())
      .filter(Boolean);
  }

  function buildStagedEntry(food, qty, cookingModifier, matchType, matchedInput, candidatePhrase, aliasIndex) {
    const portion = computePortion(food, qty);
    const scaled = window.scaleFoodItem(food, portion.grams, { cookingModifier });
    const displayName = cookingModifier === 'fried' ? `${food.name} (Poricha / Fried)` : food.name;

    return {
      foodId: food.id,
      name: displayName,
      servingLabel: portion.servingLabel,
      weightGrams: scaled.weightGrams,
      calories: scaled.calories,
      protein: scaled.protein,
      carbs: scaled.carbs,
      fats: scaled.fats,
      fiber: scaled.fiber,
      protein_g: scaled.protein_g,
      carbs_g: scaled.carbs_g,
      fat_g: scaled.fat_g,
      fiber_g: scaled.fiber_g,
      micros: scaled.micros,
      cookingModifier: cookingModifier || null,
      matchType: matchType || 'exact',
      matchedInput: matchedInput || food.name,
      alternatives: findAlternatives(food.id, candidatePhrase || food.name, aliasIndex)
    };
  }

  /**
   * Parses Tanglish + English meal text and returns { items, unrecognized }.
   */
  function parseMealTextWithDetails(promptText) {
    const raw = String(promptText || '').trim();
    if (!raw) return { items: [], unrecognized: [] };

    const clauses = splitMealClauses(raw);
    const savedRecipes = (window.FiddyStore && window.FiddyStore.getState().recipes) || [];
    const aliasIndex = buildAliasIndex();
    const parsedItems = [];
    const unrecognized = [];

    clauses.forEach((rawClause) => {
      const normClause = normalizeText(rawClause);
      if (!normClause) return;

      // 1. Saved Recipe Lab custom mixes check
      for (let r = 0; r < savedRecipes.length; r++) {
        const rec = savedRecipes[r];
        const recNorm = normalizeText(rec.name || '');
        if (recNorm && normClause.includes(recNorm)) {
          const idx = normClause.indexOf(recNorm);
          const prefixQty = extractQtyFromPrefix(normClause.slice(0, idx));
          const suffixQty = extractQtyFromSuffix(normClause.slice(idx + recNorm.length));
          const qty = prefixQty.hasQty ? prefixQty : (suffixQty || prefixQty);
          const mult = qty.grams !== null && rec.servingGrams > 0
            ? qty.grams / rec.servingGrams
            : (qty.count || 1);
          parsedItems.push({
            foodId: null,
            recipeId: rec.id,
            name: rec.name,
            servingLabel: qty.grams !== null ? `${qty.grams}g` : (mult === 1 ? rec.servingLabel : `${Math.round(mult * 100) / 100}× ${rec.servingLabel}`),
            weightGrams: Math.round(rec.servingGrams * mult),
            calories: Math.round(rec.perServing.calories * mult),
            protein_g: Math.round(rec.perServing.protein_g * mult * 10) / 10,
            carbs_g: Math.round(rec.perServing.carbs_g * mult * 10) / 10,
            fat_g: Math.round(rec.perServing.fat_g * mult * 10) / 10,
            fiber_g: Math.round(rec.perServing.fiber_g * mult * 10) / 10,
            micros: window.emptyMicros ? window.emptyMicros() : {},
            cookingModifier: null,
            matchType: 'exact',
            matchedInput: rawClause,
            alternatives: []
          });
          return;
        }
      }

      // 2. Greedy non-overlapping exact span extraction (handles compound phrases like "kaaramani kulambu rice")
      const spans = findNonOverlappingExactSpans(normClause, aliasIndex);

      if (spans.length > 0) {
        let prevEnd = 0;
        const clauseEntries = [];

        spans.forEach((span, idx) => {
          const gapBefore = normClause.slice(prevEnd, span.start).trim();
          const qty = extractQtyFromPrefix(gapBefore);
          const cookingBefore = detectCookingStyle(qty.residualText || gapBefore);

          // Check if there was a fuzzy-matchable dish in the residual gap BEFORE this exact span
          const residualFoodText = (qty.residualText || '')
            .replace(/\b(avicha|boiled|poricha|fried|varutha|roasted)\b/g, ' ')
            .trim();
          if (residualFoodText.length >= 4) {
            const gapQty = extractQtyFromPrefix(gapBefore.replace(residualFoodText, '').trim());
            const fuzzyGap = strictFuzzyMatch(residualFoodText, cookingBefore, aliasIndex);
            if (fuzzyGap) {
              clauseEntries.push(
                buildStagedEntry(
                  fuzzyGap.food,
                  gapQty.hasQty ? gapQty : { count: 1, grams: null, unit: null, unitRaw: null },
                  fuzzyGap.cookingModifier,
                  'fuzzy',
                  residualFoodText,
                  residualFoodText,
                  aliasIndex
                )
              );
            }
          }

          // Check trailing suffix quantity ONLY on the final span if prefix had no explicit qty
          let finalQty = qty;
          let consumedTrailing = false;
          if (idx === spans.length - 1) {
            const trailingGap = normClause.slice(span.end).trim();
            if (trailingGap) {
              const suffixQty = extractQtyFromSuffix(trailingGap);
              if (suffixQty) {
                finalQty = suffixQty;
                consumedTrailing = true;
              }
            }
          }

          // Cooking modifier resolution if a cooking keyword sat directly before the matched food
          let resolvedFood = span.food;
          let cookingModifier = null;
          if (!span.text.includes('avicha') && !span.text.includes('poricha') && !span.text.includes('varutha')) {
            if (cookingBefore.hasAvicha && resolvedFood.id === 'roasted_peanuts') {
              resolvedFood = getFoodById('boiled_peanuts') || resolvedFood;
            } else if (cookingBefore.hasPoricha && resolvedFood.id === 'boiled_egg') {
              resolvedFood = getFoodById('omelette') || resolvedFood;
            } else if (cookingBefore.hasPoricha && resolvedFood.id === 'meen_kulambu') {
              resolvedFood = getFoodById('fish_fry') || resolvedFood;
            } else if (cookingBefore.hasPoricha && !ALREADY_FRIED_IDS.has(resolvedFood.id)) {
              cookingModifier = 'fried';
            }
          }

          clauseEntries.push(
            buildStagedEntry(
              resolvedFood,
              finalQty,
              cookingModifier,
              'exact',
              span.text,
              span.text,
              aliasIndex
            )
          );

          prevEnd = consumedTrailing ? normClause.length : span.end;
        });

        // Check leftover trailing gap after last span for a second dish with a typo
        const leftoverAfter = normClause.slice(prevEnd).trim();
        if (leftoverAfter.length >= 4) {
          const trailQty = extractQtyFromPrefix(leftoverAfter);
          const trailCooking = detectCookingStyle(leftoverAfter);
          const fuzzyTrail = strictFuzzyMatch(trailQty.residualText || leftoverAfter, trailCooking, aliasIndex);
          if (fuzzyTrail) {
            clauseEntries.push(
              buildStagedEntry(
                fuzzyTrail.food,
                trailQty,
                fuzzyTrail.cookingModifier,
                'fuzzy',
                leftoverAfter,
                leftoverAfter,
                aliasIndex
              )
            );
          }
        }

        clauseEntries.forEach((entry) => parsedItems.push(entry));
        return;
      }

      // 3. No exact span in this clause -> try strict fuzzy match on whole clause
      const prefixQty = extractQtyFromPrefix(normClause);
      // Extract leading quantity if clause starts with qty + food (e.g. "rendu idlyy" or "50g verkadala")
      const tokens = normClause.split(/\s+/).filter(Boolean);
      let leadQty = { count: 1, grams: null, unit: null, unitRaw: null, hasQty: false };
      let foodCandidate = normClause;

      // Try leading inline weight or number+unit
      const w0 = parseInlineWeight(tokens[0]);
      if (w0 && tokens.length > 1) {
        leadQty = { count: null, grams: w0.grams, unit: w0.unit, unitRaw: w0.unitRaw, hasQty: true };
        foodCandidate = tokens.slice(1).join(' ');
      } else if (tokens.length >= 3 && /^\d+(?:\.\d+)?$/.test(tokens[0]) && WEIGHT_UNIT_SET.has(tokens[1])) {
        const val = Math.round(parseFloat(tokens[0]));
        const u = tokens[1].startsWith('m') ? 'ml' : 'g';
        leadQty = { count: null, grams: val, unit: u, unitRaw: `${val}${u}`, hasQty: true };
        foodCandidate = tokens.slice(2).join(' ');
      } else {
        const n0 = parseNumToken(tokens[0]);
        if (n0 !== null && tokens.length > 1) {
          let i = 1;
          let count = n0;
          if (i < tokens.length - 1 && FRACTION_WORDS[tokens[i]] !== undefined) {
            count += FRACTION_WORDS[tokens[i]];
            i++;
          }
          let unit = null;
          let unitRaw = null;
          if (i < tokens.length - 1 && UNIT_CANONICAL[tokens[i]]) {
            unit = UNIT_CANONICAL[tokens[i]];
            unitRaw = tokens[i];
            i++;
          }
          leadQty = { count, grams: null, unit, unitRaw, hasQty: true };
          foodCandidate = tokens.slice(i).join(' ');
        } else if (UNIT_CANONICAL[tokens[0]] && tokens.length > 1) {
          leadQty = { count: 1, grams: null, unit: UNIT_CANONICAL[tokens[0]], unitRaw: tokens[0], hasQty: true };
          foodCandidate = tokens.slice(1).join(' ');
        } else if (prefixQty.hasQty && prefixQty.residualText) {
          leadQty = prefixQty;
          foodCandidate = prefixQty.residualText;
        }
      }

      // Check trailing weight on foodCandidate e.g. "verkadala 50g"
      const cTokens = foodCandidate.split(/\s+/).filter(Boolean);
      if (cTokens.length >= 2) {
        const wLast = parseInlineWeight(cTokens[cTokens.length - 1]);
        if (wLast) {
          leadQty = { count: null, grams: wLast.grams, unit: wLast.unit, unitRaw: wLast.unitRaw, hasQty: true };
          foodCandidate = cTokens.slice(0, -1).join(' ');
        }
      }

      const cooking = detectCookingStyle(foodCandidate);
      const fuzzy = strictFuzzyMatch(foodCandidate, cooking, aliasIndex);
      if (fuzzy) {
        parsedItems.push(
          buildStagedEntry(
            fuzzy.food,
            leadQty,
            fuzzy.cookingModifier,
            'fuzzy',
            rawClause,
            foodCandidate,
            aliasIndex
          )
        );
      } else {
        // Strictly rejected — do NOT silently map to an unrelated food
        unrecognized.push(rawClause);
      }
    });

    return { items: parsedItems, unrecognized };
  }

  function parseMealText(promptText) {
    return parseMealTextWithDetails(promptText).items;
  }

  /**
   * Matches freeform study text ("45m physics", "2h coding", "1.5h calculus") to a configured Subject.
   */
  function matchConfiguredSubject(lowerText) {
    const subjects = (window.FiddyStore && window.FiddyStore.getState().subjects) || [];

    const sorted = [...subjects].sort((a, b) => b.name.length - a.name.length);
    for (let i = 0; i < sorted.length; i++) {
      const s = sorted[i];
      const rx = new RegExp(`\\b${escapeRegex(s.name.toLowerCase())}\\b`, 'i');
      if (rx.test(lowerText)) return { subject: s, matchedBy: s.name };
    }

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

    // 1. Bodyweight intent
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

    // 2. Hydration intent
    if (/\b(water|hydrate|hydration|thanni|thanneer)\b/i.test(lower)) {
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

    // 3. Subject-Aware Study / Deep Work intent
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

    // 4. Workout intent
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

      const durationMin = parsedDur > 0 ? parsedDur : (distanceKm > 0 ? Math.round(distanceKm * 5.5) : 30);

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

    // 4.5 Direct manual calorie & macro command (e.g., "450 kcal", "500 kcal 30p 50c 15f", "protein bar 220 kcal 20p")
    const directCalMatch = text.match(/\b(\d+(?:\.\d+)?)\s*(?:kcal|cals?|calories)\b/i);
    if (directCalMatch) {
      const calories = Math.round(parseFloat(directCalMatch[1]));
      if (calories > 0 && calories <= 10000) {
        let remainder = text.replace(directCalMatch[0], ' ');
        const extractMacro = (rx) => {
          const m = remainder.match(rx);
          if (!m) return 0;
          remainder = remainder.replace(m[0], ' ');
          return Math.round(parseFloat(m[1]) * 10) / 10;
        };

        const protein_g = extractMacro(/\b(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:p|pro|protein)\b/i);
        const carbs_g = extractMacro(/\b(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:c|carb|carbs)\b/i);
        const fat_g = extractMacro(/\b(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:f|fat|fats)\b/i);
        const fiber_g = extractMacro(/\b(\d+(?:\.\d+)?)\s*(?:g\s*)?(?:fib|fiber|fibre)\b/i);

        const cleanName = remainder
          .replace(/[,;:|]+/g, ' ')
          .replace(/\b(?:quick|log|add|meal|entry)\b/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const entryName = cleanName
          ? cleanName.replace(/\b\w/g, (ch) => ch.toUpperCase())
          : 'Quick Entry';

        const macroBits = [
          protein_g > 0 ? `${protein_g}g P` : '',
          carbs_g > 0 ? `${carbs_g}g C` : '',
          fat_g > 0 ? `${fat_g}g F` : '',
          fiber_g > 0 ? `${fiber_g}g Fib` : ''
        ].filter(Boolean).join(' · ');

        return {
          type: 'meal',
          label: `Log ${entryName} · ${calories} kcal${macroBits ? ` (${macroBits})` : ''}`,
          badge: 'Manual Macros',
          payload: {
            items: [{
              foodId: null,
              name: entryName,
              servingLabel: '1 serving',
              weightGrams: 100,
              calories,
              protein_g,
              carbs_g,
              fat_g,
              fiber_g,
              micros: window.emptyMicros ? window.emptyMicros() : null
            }]
          }
        };
      }
    }

    // 5. Tanglish + English + Custom Foods Meal intent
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
    parseMealTextWithDetails,
    detectCommandIntent,
    normalizeText,
    levenshtein
  };
})();
