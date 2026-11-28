/**
 * FIDDY Comprehensive Indian & Tamil Nadu Nutrition Database (106 Dishes — ICMR-NIN / IFCT Calibrated)
 * - 100% offline, zero external APIs
 * - Every item includes: id, name, category, aliases (English + Tanglish), defaultServingGrams,
 *   servingLabel, and per100g Macros (calories, protein, carbs, fats, fiber) + 10 Micronutrients
 * - Always scaled deterministically via value = (per100gValue * totalGrams) / 100
 */
(function () {
  const MICRO_KEYS = [
    'calcium_mg',
    'iron_mg',
    'potassium_mg',
    'magnesium_mg',
    'zinc_mg',
    'sodium_mg',
    'vitaminC_mg',
    'vitaminB12_mcg',
    'vitaminD_mcg',
    'folate_mcg'
  ];

  // Adult daily reference targets (ICMR-NIN 2020)
  const FIDDY_MICRO_META = [
    { key: 'calcium_mg', label: 'Calcium', short: 'Ca', unit: 'mg', rda: 1000, decimals: 0 },
    { key: 'iron_mg', label: 'Iron', short: 'Fe', unit: 'mg', rda: 19, decimals: 1 },
    { key: 'potassium_mg', label: 'Potassium', short: 'K', unit: 'mg', rda: 3500, decimals: 0 },
    { key: 'magnesium_mg', label: 'Magnesium', short: 'Mg', unit: 'mg', rda: 400, decimals: 0 },
    { key: 'zinc_mg', label: 'Zinc', short: 'Zn', unit: 'mg', rda: 15, decimals: 1 },
    { key: 'sodium_mg', label: 'Sodium', short: 'Na', unit: 'mg', rda: 2000, decimals: 0 },
    { key: 'vitaminC_mg', label: 'Vitamin C', short: 'Vit C', unit: 'mg', rda: 80, decimals: 1 },
    { key: 'vitaminB12_mcg', label: 'Vitamin B12', short: 'B12', unit: 'mcg', rda: 2.2, decimals: 2 },
    { key: 'vitaminD_mcg', label: 'Vitamin D', short: 'Vit D', unit: 'mcg', rda: 15, decimals: 2 },
    { key: 'folate_mcg', label: 'Folate', short: 'Folate', unit: 'mcg', rda: 300, decimals: 0 }
  ];

  function createFood(cfg) {
    const grams = Number(cfg.defaultServingGrams) || 100;
    const p = cfg.per100g || {};
    const protein = Number(p.protein ?? p.protein_g ?? 0);
    const carbs = Number(p.carbs ?? p.carbs_g ?? 0);
    const fats = Number(p.fats ?? p.fat_g ?? 0);
    const fiber = Number(p.fiber ?? p.fiber_g ?? 0);

    return {
      id: cfg.id,
      name: cfg.name,
      category: cfg.category,
      aliases: cfg.aliases || [],
      defaultServingGrams: grams,
      servingGrams: grams, // Backwards-compatible alias
      servingLabel: cfg.servingLabel,
      unitGrams: cfg.unitGrams || null,
      per100g: {
        calories: Number(p.calories) || 0,
        protein,
        carbs,
        fats,
        fiber,
        // Mirrored legacy keys for RecipeLab & backwards compatibility
        protein_g: protein,
        carbs_g: carbs,
        fat_g: fats,
        fiber_g: fiber,
        calcium_mg: Number(p.calcium_mg) || 0,
        iron_mg: Number(p.iron_mg) || 0,
        potassium_mg: Number(p.potassium_mg) || 0,
        magnesium_mg: Number(p.magnesium_mg) || 0,
        zinc_mg: Number(p.zinc_mg) || 0,
        sodium_mg: Number(p.sodium_mg) || 0,
        vitaminC_mg: Number(p.vitaminC_mg) || 0,
        vitaminB12_mcg: Number(p.vitaminB12_mcg) || 0,
        vitaminD_mcg: Number(p.vitaminD_mcg) || 0,
        folate_mcg: Number(p.folate_mcg) || 0
      }
    };
  }

  function addFood(id, name, category, grams, servingLabel, unitGrams, aliases, m) {
    return createFood({
      id,
      name,
      category,
      defaultServingGrams: grams,
      servingLabel,
      unitGrams,
      aliases,
      per100g: {
        calories: m[0], protein: m[1], carbs: m[2], fats: m[3], fiber: m[4],
        calcium_mg: m[5], iron_mg: m[6], potassium_mg: m[7], magnesium_mg: m[8], zinc_mg: m[9],
        sodium_mg: m[10], vitaminC_mg: m[11], vitaminB12_mcg: m[12], vitaminD_mcg: m[13], folate_mcg: m[14]
      }
    });
  }

  window.FIDDY_MICRO_META = FIDDY_MICRO_META;
  window.FIDDY_MICRO_KEYS = MICRO_KEYS;

  window.FIDDY_FOOD_CATEGORIES = [
    'All',
    'Breakfast & Tiffin',
    'Rice Dishes',
    'Kulambu & Curries',
    'Poriyal & Sides',
    'Flatbreads',
    'Eggs, Meat & Protein',
    'Fruits & Veggies',
    'Nuts, Oils & Pantry',
    'Biscuits, Snacks & Sweets',
    'Millets, Snacks & Drinks',
    'Global & Cafe'
  ];

  window.FIDDY_INDIAN_FOODS = [
    // =========================================================================
    // 1. SOUTH INDIAN BREAKFAST & TIFFIN (20 + 1 bonus)
    // =========================================================================
    createFood({
      id: 'idli',
      name: 'Idli',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 40,
      servingLabel: 'piece',
      unitGrams: { piece: 40, pcs: 40, plate: 120 },
      aliases: ['idli', 'idly', 'idlis', 'idlies', 'steamed idli', 'mallipoo idli', 'mini idli', 'kushboo idli'],
      per100g: {
        calories: 146, protein: 4.5, carbs: 30.2, fats: 0.5, fiber: 1.4,
        calcium_mg: 24, iron_mg: 1.1, potassium_mg: 112, magnesium_mg: 28, zinc_mg: 0.7,
        sodium_mg: 245, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 22
      }
    }),
    createFood({
      id: 'plain_dosa',
      name: 'Plain Dosa',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 90,
      servingLabel: 'piece',
      unitGrams: { piece: 90, pcs: 90, plate: 180 },
      aliases: ['plain dosa', 'dosa', 'dosai', 'thosai', 'dosas', 'plain dosai', 'plain thosai', 'sada dosa', 'saadha dosa'],
      per100g: {
        calories: 168, protein: 4.2, carbs: 29.0, fats: 3.7, fiber: 1.3,
        calcium_mg: 22, iron_mg: 1.2, potassium_mg: 108, magnesium_mg: 26, zinc_mg: 0.6,
        sodium_mg: 290, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 19
      }
    }),
    createFood({
      id: 'kal_dosa',
      name: 'Kal Dosa',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 110,
      servingLabel: 'piece',
      unitGrams: { piece: 110, pcs: 110, plate: 220 },
      aliases: ['kal dosa', 'kal thosai', 'kal dosai', 'kallu dosa', 'kallu thosai', 'set dosa', 'soft dosa'],
      per100g: {
        calories: 174, protein: 4.4, carbs: 30.5, fats: 3.9, fiber: 1.4,
        calcium_mg: 24, iron_mg: 1.2, potassium_mg: 115, magnesium_mg: 27, zinc_mg: 0.65,
        sodium_mg: 280, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 20
      }
    }),
    createFood({
      id: 'ghee_roast',
      name: 'Ghee Roast',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 115,
      servingLabel: 'piece',
      unitGrams: { piece: 115, pcs: 115 },
      aliases: ['ghee roast', 'nei roast', 'ney roast', 'ghee dosa', 'ghee thosai', 'nei dosa', 'nei thosai', 'roast dosa', 'paper roast'],
      per100g: {
        calories: 254, protein: 4.0, carbs: 30.0, fats: 13.0, fiber: 1.2,
        calcium_mg: 22, iron_mg: 1.1, potassium_mg: 102, magnesium_mg: 24, zinc_mg: 0.6,
        sodium_mg: 305, vitaminC_mg: 0, vitaminB12_mcg: 0.05, vitaminD_mcg: 0.15, folate_mcg: 17
      }
    }),
    createFood({
      id: 'masala_dosa',
      name: 'Masala Dosa',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 175,
      servingLabel: 'piece',
      unitGrams: { piece: 175, pcs: 175 },
      aliases: ['masala dosa', 'masala dosai', 'masala thosai', 'masala roast', 'potato masala dosa'],
      per100g: {
        calories: 192, protein: 4.1, carbs: 28.4, fats: 6.8, fiber: 2.1,
        calcium_mg: 24, iron_mg: 1.2, potassium_mg: 210, magnesium_mg: 28, zinc_mg: 0.65,
        sodium_mg: 365, vitaminC_mg: 5.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 22
      }
    }),
    createFood({
      id: 'podi_dosa',
      name: 'Podi Dosa',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 110,
      servingLabel: 'piece',
      unitGrams: { piece: 110, pcs: 110 },
      aliases: ['podi dosa', 'podi thosai', 'podi dosai', 'podi roast', 'milagai podi dosa', 'idli podi dosa'],
      per100g: {
        calories: 224, protein: 5.8, carbs: 31.5, fats: 8.2, fiber: 2.3,
        calcium_mg: 38, iron_mg: 1.8, potassium_mg: 165, magnesium_mg: 36, zinc_mg: 0.85,
        sodium_mg: 390, vitaminC_mg: 0.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 26
      }
    }),
    createFood({
      id: 'ragi_dosa',
      name: 'Ragi Dosa',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 95,
      servingLabel: 'piece',
      unitGrams: { piece: 95, pcs: 95 },
      aliases: ['ragi dosa', 'ragi thosai', 'ragi dosai', 'kelvaragu dosa', 'kelvaragu thosai', 'finger millet dosa'],
      per100g: {
        calories: 164, protein: 4.3, carbs: 27.8, fats: 3.8, fiber: 3.4,
        calcium_mg: 118, iron_mg: 1.9, potassium_mg: 182, magnesium_mg: 54, zinc_mg: 0.95,
        sodium_mg: 265, vitaminC_mg: 0.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 18
      }
    }),
    createFood({
      id: 'adai_dosa',
      name: 'Adai Dosa',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 110,
      servingLabel: 'piece',
      unitGrams: { piece: 110, pcs: 110 },
      aliases: ['adai dosa', 'adai', 'adai thosai', 'paruppu adai', 'lentil dosa', 'multidal dosa'],
      per100g: {
        calories: 198, protein: 8.2, carbs: 26.8, fats: 6.2, fiber: 4.2,
        calcium_mg: 42, iron_mg: 2.2, potassium_mg: 268, magnesium_mg: 48, zinc_mg: 1.1,
        sodium_mg: 315, vitaminC_mg: 1.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 56
      }
    }),
    createFood({
      id: 'uttapam',
      name: 'Onion Uttapam',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 130,
      servingLabel: 'piece',
      unitGrams: { piece: 130, pcs: 130 },
      aliases: ['onion uttapam', 'uttapam', 'uthappam', 'oothappam', 'onion uthappam', 'vengaya uthappam', 'vengaya uttapam', 'plain uttapam'],
      per100g: {
        calories: 162, protein: 4.3, carbs: 27.6, fats: 3.6, fiber: 1.8,
        calcium_mg: 26, iron_mg: 1.1, potassium_mg: 145, magnesium_mg: 26, zinc_mg: 0.65,
        sodium_mg: 285, vitaminC_mg: 3.2, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 23
      }
    }),
    createFood({
      id: 'ven_pongal',
      name: 'Ven Pongal',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 180,
      servingLabel: 'bowl',
      unitGrams: { bowl: 180, kinnam: 180, cup: 160, plate: 240, karandi: 50 },
      aliases: ['ven pongal', 'pongal', 'ghee pongal', 'khara pongal', 'venpongal', 'milagu pongal'],
      per100g: {
        calories: 165, protein: 4.8, carbs: 23.5, fats: 5.8, fiber: 1.6,
        calcium_mg: 22, iron_mg: 1.0, potassium_mg: 138, magnesium_mg: 29, zinc_mg: 0.7,
        sodium_mg: 310, vitaminC_mg: 0.4, vitaminB12_mcg: 0.03, vitaminD_mcg: 0.08, folate_mcg: 34
      }
    }),
    createFood({
      id: 'sakkarai_pongal',
      name: 'Sakkarai Pongal',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 150,
      servingLabel: 'bowl',
      unitGrams: { bowl: 150, kinnam: 140, cup: 150, karandi: 50 },
      aliases: ['sakkarai pongal', 'sarkkarai pongal', 'chakkara pongal', 'sweet pongal', 'vellam pongal'],
      per100g: {
        calories: 218, protein: 3.8, carbs: 36.4, fats: 6.4, fiber: 1.3,
        calcium_mg: 38, iron_mg: 1.9, potassium_mg: 176, magnesium_mg: 32, zinc_mg: 0.65,
        sodium_mg: 42, vitaminC_mg: 0, vitaminB12_mcg: 0.06, vitaminD_mcg: 0.1, folate_mcg: 24
      }
    }),
    createFood({
      id: 'rava_upma',
      name: 'Rava Upma',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 160,
      servingLabel: 'bowl',
      unitGrams: { bowl: 160, kinnam: 160, cup: 150, plate: 220, karandi: 50 },
      aliases: ['rava upma', 'upma', 'uppuma', 'semolina upma', 'sooji upma', 'rava uppuma'],
      per100g: {
        calories: 142, protein: 3.8, carbs: 22.8, fats: 3.9, fiber: 2.0,
        calcium_mg: 19, iron_mg: 1.0, potassium_mg: 112, magnesium_mg: 24, zinc_mg: 0.55,
        sodium_mg: 295, vitaminC_mg: 2.8, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 24
      }
    }),
    createFood({
      id: 'semiya_upma',
      name: 'Semiya Upma',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 160,
      servingLabel: 'bowl',
      unitGrams: { bowl: 160, kinnam: 160, cup: 150, plate: 210, karandi: 50 },
      aliases: ['semiya upma', 'semiya', 'vermicelli upma', 'semiya uppuma', 'semiya kichadi'],
      per100g: {
        calories: 148, protein: 3.6, carbs: 24.4, fats: 4.0, fiber: 1.6,
        calcium_mg: 18, iron_mg: 0.9, potassium_mg: 96, magnesium_mg: 20, zinc_mg: 0.5,
        sodium_mg: 285, vitaminC_mg: 2.4, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 20
      }
    }),
    createFood({
      id: 'rava_kichadi',
      name: 'Rava Kichadi',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 180,
      servingLabel: 'bowl',
      unitGrams: { bowl: 180, kinnam: 180, cup: 160, plate: 230, karandi: 50 },
      aliases: ['rava kichadi', 'kichadi', 'rava khichdi', 'khichdi', 'kitchadi', 'veg kichadi', 'vegetable kichadi'],
      per100g: {
        calories: 156, protein: 3.9, carbs: 23.2, fats: 5.2, fiber: 2.4,
        calcium_mg: 23, iron_mg: 1.1, potassium_mg: 142, magnesium_mg: 25, zinc_mg: 0.6,
        sodium_mg: 320, vitaminC_mg: 6.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 26
      }
    }),
    createFood({
      id: 'poori',
      name: 'Poori',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 38,
      servingLabel: 'piece',
      unitGrams: { piece: 38, pcs: 38, plate: 114 },
      aliases: ['poori', 'puri', 'pooris', 'puris', 'wheat poori', 'poori set'],
      per100g: {
        calories: 325, protein: 7.4, carbs: 46.5, fats: 12.2, fiber: 3.8,
        calcium_mg: 30, iron_mg: 2.6, potassium_mg: 188, magnesium_mg: 62, zinc_mg: 1.4,
        sodium_mg: 265, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 22
      }
    }),
    createFood({
      id: 'idiyappam',
      name: 'Idiyappam',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 55,
      servingLabel: 'piece',
      unitGrams: { piece: 55, pcs: 55, plate: 165 },
      aliases: ['idiyappam', 'idiappam', 'string hoppers', 'nool puttu', 'noolappam', 'santhagai'],
      per100g: {
        calories: 142, protein: 2.8, carbs: 31.2, fats: 0.6, fiber: 0.8,
        calcium_mg: 14, iron_mg: 0.6, potassium_mg: 48, magnesium_mg: 15, zinc_mg: 0.55,
        sodium_mg: 185, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 6
      }
    }),
    createFood({
      id: 'appam',
      name: 'Appam',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 65,
      servingLabel: 'piece',
      unitGrams: { piece: 65, pcs: 65, plate: 130 },
      aliases: ['appam', 'aappam', 'palappam', 'vellayappam', 'hopper', 'hoppers'],
      per100g: {
        calories: 162, protein: 3.1, carbs: 31.6, fats: 2.5, fiber: 1.1,
        calcium_mg: 18, iron_mg: 0.7, potassium_mg: 78, magnesium_mg: 19, zinc_mg: 0.55,
        sodium_mg: 210, vitaminC_mg: 0.4, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 12
      }
    }),
    createFood({
      id: 'puttu',
      name: 'Puttu',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 120,
      servingLabel: 'piece',
      unitGrams: { piece: 120, pcs: 120, cup: 120, bowl: 150, plate: 200 },
      aliases: ['puttu', 'pittu', 'rice puttu', 'arisi puttu', 'ragi puttu', 'chiratta puttu', 'kuzhal puttu'],
      per100g: {
        calories: 186, protein: 3.4, carbs: 35.8, fats: 3.2, fiber: 2.1,
        calcium_mg: 16, iron_mg: 0.9, potassium_mg: 112, magnesium_mg: 24, zinc_mg: 0.65,
        sodium_mg: 145, vitaminC_mg: 0.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 10
      }
    }),
    createFood({
      id: 'kuzhi_paniyaram',
      name: 'Kuzhi Paniyaram',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 30,
      servingLabel: 'piece',
      unitGrams: { piece: 30, pcs: 30, plate: 150 },
      aliases: ['kuzhi paniyaram', 'paniyaram', 'kara paniyaram', 'sweet paniyaram', 'paddu', 'appe', 'gunta ponganalu'],
      per100g: {
        calories: 196, protein: 4.6, carbs: 31.4, fats: 5.8, fiber: 1.6,
        calcium_mg: 26, iron_mg: 1.2, potassium_mg: 128, magnesium_mg: 28, zinc_mg: 0.65,
        sodium_mg: 295, vitaminC_mg: 1.8, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 22
      }
    }),
    createFood({
      id: 'medhu_vadai',
      name: 'Medhu Vadai',
      category: 'Breakfast & Tiffin',
      defaultServingGrams: 45,
      servingLabel: 'piece',
      unitGrams: { piece: 45, pcs: 45, plate: 90 },
      aliases: ['medhu vadai', 'medu vada', 'medhu vada', 'ulundhu vadai', 'ulundu vada', 'vadai', 'vada', 'urad dal vada'],
      per100g: {
        calories: 288, protein: 9.6, carbs: 31.8, fats: 13.6, fiber: 4.5,
        calcium_mg: 64, iron_mg: 2.4, potassium_mg: 345, magnesium_mg: 68, zinc_mg: 1.4,
        sodium_mg: 340, vitaminC_mg: 1.2, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 65
      }
    }),

    // =========================================================================
    // 2. RICE DISHES & STAPLES (14)
    // =========================================================================
    createFood({
      id: 'steamed_rice',
      name: 'Steamed White Rice (Soru)',
      category: 'Rice Dishes',
      defaultServingGrams: 180,
      servingLabel: 'bowl',
      unitGrams: { bowl: 180, kinnam: 180, cup: 150, plate: 250, karandi: 50 },
      aliases: ['steamed white rice', 'white rice', 'steamed rice', 'cooked rice', 'ponni rice', 'plain rice', 'rice', 'soru', 'sadam', 'satham', 'saadham', 'chawal'],
      per100g: {
        calories: 130, protein: 2.7, carbs: 28.2, fats: 0.3, fiber: 0.4,
        calcium_mg: 10, iron_mg: 0.4, potassium_mg: 35, magnesium_mg: 12, zinc_mg: 0.5,
        sodium_mg: 5, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 4
      }
    }),
    createFood({
      id: 'brown_rice',
      name: 'Cooked Brown Rice',
      category: 'Rice Dishes',
      defaultServingGrams: 180,
      servingLabel: 'bowl',
      unitGrams: { bowl: 180, kinnam: 180, cup: 150, plate: 240, karandi: 50 },
      aliases: ['cooked brown rice', 'brown rice', 'hand pounded rice', 'kaikuthal arisi', 'matta rice', 'red rice', 'mappillai samba'],
      per100g: {
        calories: 123, protein: 2.8, carbs: 25.6, fats: 1.0, fiber: 1.8,
        calcium_mg: 12, iron_mg: 0.6, potassium_mg: 86, magnesium_mg: 44, zinc_mg: 0.7,
        sodium_mg: 4, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 9
      }
    }),
    createFood({
      id: 'millet_rice',
      name: 'Millet Rice (Thinai/Samai)',
      category: 'Rice Dishes',
      defaultServingGrams: 170,
      servingLabel: 'bowl',
      unitGrams: { bowl: 170, kinnam: 170, cup: 150, plate: 220, karandi: 50 },
      aliases: ['millet rice', 'thinai rice', 'thinai sadam', 'samai rice', 'samai sadam', 'varagu rice', 'varagu sadam', 'kuthiraivali', 'foxtail millet', 'little millet', 'sirudhaniyam'],
      per100g: {
        calories: 119, protein: 3.5, carbs: 23.4, fats: 1.2, fiber: 2.8,
        calcium_mg: 16, iron_mg: 1.4, potassium_mg: 94, magnesium_mg: 42, zinc_mg: 0.9,
        sodium_mg: 6, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 14
      }
    }),
    createFood({
      id: 'sambar_sadam',
      name: 'Sambar Sadam',
      category: 'Rice Dishes',
      defaultServingGrams: 250,
      servingLabel: 'bowl',
      unitGrams: { bowl: 250, kinnam: 220, cup: 200, plate: 300, karandi: 50 },
      aliases: ['sambar sadam', 'sambar rice', 'sambar satham', 'sambhar sadam'],
      per100g: {
        calories: 122, protein: 3.9, carbs: 21.8, fats: 2.1, fiber: 2.4,
        calcium_mg: 28, iron_mg: 1.1, potassium_mg: 172, magnesium_mg: 27, zinc_mg: 0.65,
        sodium_mg: 315, vitaminC_mg: 4.2, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 32
      }
    }),
    createFood({
      id: 'curd_rice',
      name: 'Thayir Sadam (Curd Rice)',
      category: 'Rice Dishes',
      defaultServingGrams: 240,
      servingLabel: 'bowl',
      unitGrams: { bowl: 240, kinnam: 220, cup: 200, plate: 280, karandi: 50 },
      aliases: ['thayir sadam', 'curd rice', 'thayir satham', 'thayir soru', 'dahi chawal', 'yogurt rice', 'bagala bath'],
      per100g: {
        calories: 118, protein: 3.4, carbs: 19.6, fats: 2.8, fiber: 0.6,
        calcium_mg: 76, iron_mg: 0.4, potassium_mg: 120, magnesium_mg: 18, zinc_mg: 0.55,
        sodium_mg: 240, vitaminC_mg: 1.2, vitaminB12_mcg: 0.25, vitaminD_mcg: 0.05, folate_mcg: 10
      }
    }),
    createFood({
      id: 'puli_sadam',
      name: 'Puli Sadam (Tamarind Rice)',
      category: 'Rice Dishes',
      defaultServingGrams: 220,
      servingLabel: 'bowl',
      unitGrams: { bowl: 220, kinnam: 200, cup: 180, plate: 260, karandi: 50 },
      aliases: ['puli sadam', 'puli satham', 'puli soru', 'puliyodharai', 'puliyogare', 'tamarind rice', 'pulihora'],
      per100g: {
        calories: 178, protein: 3.6, carbs: 28.5, fats: 5.6, fiber: 1.7,
        calcium_mg: 34, iron_mg: 1.4, potassium_mg: 162, magnesium_mg: 32, zinc_mg: 0.7,
        sodium_mg: 340, vitaminC_mg: 1.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 18
      }
    }),
    createFood({
      id: 'lemon_rice',
      name: 'Lemon Rice (Elumichai Sadam)',
      category: 'Rice Dishes',
      defaultServingGrams: 220,
      servingLabel: 'bowl',
      unitGrams: { bowl: 220, kinnam: 200, cup: 180, plate: 260, karandi: 50 },
      aliases: ['lemon rice', 'elumichai sadam', 'elumicha sadam', 'lemon sadam', 'chitranna', 'elumichai soru'],
      per100g: {
        calories: 164, protein: 3.5, carbs: 27.6, fats: 4.5, fiber: 1.3,
        calcium_mg: 22, iron_mg: 1.0, potassium_mg: 122, magnesium_mg: 25, zinc_mg: 0.65,
        sodium_mg: 310, vitaminC_mg: 6.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 16
      }
    }),
    createFood({
      id: 'tomato_rice',
      name: 'Tomato Rice (Thakkali Sadam)',
      category: 'Rice Dishes',
      defaultServingGrams: 240,
      servingLabel: 'bowl',
      unitGrams: { bowl: 240, kinnam: 220, cup: 200, plate: 280, karandi: 50 },
      aliases: ['tomato rice', 'thakkali sadam', 'thakali sadam', 'tomato sadam', 'thakkali soru', 'thakkali biriyani'],
      per100g: {
        calories: 152, protein: 3.1, carbs: 25.4, fats: 4.2, fiber: 1.5,
        calcium_mg: 18, iron_mg: 0.9, potassium_mg: 165, magnesium_mg: 21, zinc_mg: 0.55,
        sodium_mg: 335, vitaminC_mg: 8.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 14
      }
    }),
    createFood({
      id: 'rasam_sadam',
      name: 'Rasam Sadam',
      category: 'Rice Dishes',
      defaultServingGrams: 250,
      servingLabel: 'bowl',
      unitGrams: { bowl: 250, kinnam: 220, cup: 200, plate: 280, karandi: 50 },
      aliases: ['rasam sadam', 'rasam rice', 'rasam satham', 'rasam soru'],
      per100g: {
        calories: 98, protein: 2.4, carbs: 19.8, fats: 0.9, fiber: 0.9,
        calcium_mg: 18, iron_mg: 0.8, potassium_mg: 118, magnesium_mg: 16, zinc_mg: 0.45,
        sodium_mg: 290, vitaminC_mg: 4.8, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 11
      }
    }),
    createFood({
      id: 'coconut_rice',
      name: 'Coconut Rice (Thengai Sadam)',
      category: 'Rice Dishes',
      defaultServingGrams: 220,
      servingLabel: 'bowl',
      unitGrams: { bowl: 220, kinnam: 200, cup: 180, plate: 260, karandi: 50 },
      aliases: ['coconut rice', 'thengai sadam', 'thenga sadam', 'thengai soru', 'thengai satham'],
      per100g: {
        calories: 192, protein: 3.3, carbs: 26.2, fats: 8.2, fiber: 2.2,
        calcium_mg: 20, iron_mg: 1.1, potassium_mg: 158, magnesium_mg: 28, zinc_mg: 0.65,
        sodium_mg: 285, vitaminC_mg: 1.2, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 14
      }
    }),
    createFood({
      id: 'veg_biryani',
      name: 'Veg Biryani',
      category: 'Rice Dishes',
      defaultServingGrams: 280,
      servingLabel: 'plate',
      unitGrams: { plate: 280, bowl: 240, kinnam: 220, cup: 200 },
      aliases: ['veg biryani', 'veg biriyani', 'vegetable biryani', 'vegetable biriyani', 'veg pulao', 'vegetable pulao', 'pulao'],
      per100g: {
        calories: 154, protein: 3.8, carbs: 24.6, fats: 4.5, fiber: 2.2,
        calcium_mg: 26, iron_mg: 1.1, potassium_mg: 155, magnesium_mg: 24, zinc_mg: 0.65,
        sodium_mg: 360, vitaminC_mg: 6.2, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 20
      }
    }),
    createFood({
      id: 'chicken_biryani',
      name: 'Chicken Biryani',
      category: 'Rice Dishes',
      defaultServingGrams: 300,
      servingLabel: 'plate',
      unitGrams: { plate: 300, bowl: 250, kinnam: 220, cup: 200 },
      aliases: ['chicken biryani', 'chicken biriyani', 'chicken briyani', 'biryani', 'biriyani', 'briyani', 'ambur biryani', 'dindigul biryani'],
      per100g: {
        calories: 178, protein: 9.8, carbs: 21.4, fats: 5.9, fiber: 1.0,
        calcium_mg: 24, iron_mg: 1.1, potassium_mg: 175, magnesium_mg: 22, zinc_mg: 1.0,
        sodium_mg: 410, vitaminC_mg: 2.4, vitaminB12_mcg: 0.25, vitaminD_mcg: 0.1, folate_mcg: 12
      }
    }),
    createFood({
      id: 'kuska',
      name: 'Kuska',
      category: 'Rice Dishes',
      defaultServingGrams: 260,
      servingLabel: 'plate',
      unitGrams: { plate: 260, bowl: 220, kinnam: 200, cup: 180 },
      aliases: ['kuska', 'khuska', 'plain biryani', 'plain biriyani', 'empty biryani', 'empty biriyani'],
      per100g: {
        calories: 168, protein: 3.4, carbs: 26.8, fats: 5.2, fiber: 1.1,
        calcium_mg: 20, iron_mg: 0.8, potassium_mg: 98, magnesium_mg: 16, zinc_mg: 0.55,
        sodium_mg: 380, vitaminC_mg: 2.0, vitaminB12_mcg: 0.05, vitaminD_mcg: 0.05, folate_mcg: 10
      }
    }),
    createFood({
      id: 'egg_fried_rice',
      name: 'Egg Fried Rice',
      category: 'Rice Dishes',
      defaultServingGrams: 280,
      servingLabel: 'plate',
      unitGrams: { plate: 280, bowl: 240, kinnam: 220, cup: 200 },
      aliases: ['egg fried rice', 'muttai fried rice', 'egg rice', 'muttai sadam', 'fried rice'],
      per100g: {
        calories: 174, protein: 5.8, carbs: 23.8, fats: 6.2, fiber: 1.2,
        calcium_mg: 22, iron_mg: 0.9, potassium_mg: 112, magnesium_mg: 18, zinc_mg: 0.7,
        sodium_mg: 445, vitaminC_mg: 3.5, vitaminB12_mcg: 0.28, vitaminD_mcg: 0.55, folate_mcg: 18
      }
    }),

    // =========================================================================
    // 3. TAMIL KULAMBU, DALS & CURRIES (16)
    // =========================================================================
    createFood({
      id: 'sambar',
      name: 'Sambar',
      category: 'Kulambu & Curries',
      defaultServingGrams: 120,
      servingLabel: 'bowl',
      unitGrams: { bowl: 120, kinnam: 120, cup: 120, karandi: 50, spoon: 15 },
      aliases: ['sambar', 'sambhar', 'tiffin sambar', 'drumstick sambar', 'murungakkai sambar', 'arachuvitta sambar', 'lentil stew'],
      per100g: {
        calories: 64, protein: 3.1, carbs: 9.2, fats: 1.6, fiber: 2.4,
        calcium_mg: 29, iron_mg: 1.1, potassium_mg: 195, magnesium_mg: 24, zinc_mg: 0.5,
        sodium_mg: 295, vitaminC_mg: 6.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 36
      }
    }),
    createFood({
      id: 'vatha_kulambu',
      name: 'Vatha Kulambu',
      category: 'Kulambu & Curries',
      defaultServingGrams: 100,
      servingLabel: 'bowl',
      unitGrams: { bowl: 100, kinnam: 100, cup: 100, karandi: 50, spoon: 15 },
      aliases: ['vatha kulambu', 'vathal kulambu', 'vatha kuzhambu', 'vathal kuzhambu', 'sundakkai kulambu', 'manathakkali kulambu', 'pulikulambu', 'puli kulambu'],
      per100g: {
        calories: 112, protein: 2.1, carbs: 10.4, fats: 6.8, fiber: 2.3,
        calcium_mg: 46, iron_mg: 1.8, potassium_mg: 225, magnesium_mg: 26, zinc_mg: 0.45,
        sodium_mg: 425, vitaminC_mg: 5.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 16
      }
    }),
    createFood({
      id: 'kara_kulambu',
      name: 'Kara Kulambu',
      category: 'Kulambu & Curries',
      defaultServingGrams: 120,
      servingLabel: 'bowl',
      unitGrams: { bowl: 120, kinnam: 120, cup: 120, karandi: 50, spoon: 15 },
      aliases: ['kara kulambu', 'kaara kulambu', 'kara kuzhambu', 'kaara kuzhambu', 'vengaya kulambu'],
      per100g: {
        calories: 104, protein: 2.0, carbs: 9.8, fats: 6.2, fiber: 2.2,
        calcium_mg: 38, iron_mg: 1.5, potassium_mg: 215, magnesium_mg: 24, zinc_mg: 0.4,
        sodium_mg: 395, vitaminC_mg: 6.8, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 18
      }
    }),
    createFood({
      id: 'kaaramani_kulambu',
      name: 'Kaaramani Kulambu (Cowpea)',
      category: 'Kulambu & Curries',
      defaultServingGrams: 140,
      servingLabel: 'bowl',
      unitGrams: { bowl: 140, kinnam: 130, cup: 130, karandi: 50 },
      aliases: ['kaaramani kulambu', 'karamani kulambu', 'karamani kuzhambu', 'kaaramani kuzhambu', 'thatta payaru kulambu', 'thattapayaru kulambu', 'cowpea gravy', 'cowpea curry', 'lobia curry', 'kaaramani'],
      per100g: {
        calories: 98, protein: 4.8, carbs: 13.4, fats: 2.8, fiber: 3.6,
        calcium_mg: 34, iron_mg: 1.9, potassium_mg: 258, magnesium_mg: 42, zinc_mg: 0.9,
        sodium_mg: 335, vitaminC_mg: 4.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 82
      }
    }),
    createFood({
      id: 'mochai_kulambu',
      name: 'Mochai Kulambu',
      category: 'Kulambu & Curries',
      defaultServingGrams: 140,
      servingLabel: 'bowl',
      unitGrams: { bowl: 140, kinnam: 130, cup: 130, karandi: 50 },
      aliases: ['mochai kulambu', 'mochai kuzhambu', 'mochai kottai kulambu', 'mochai', 'field beans curry', 'hyacinth beans gravy', 'pachai mochai kulambu'],
      per100g: {
        calories: 102, protein: 5.1, carbs: 13.8, fats: 3.0, fiber: 3.8,
        calcium_mg: 38, iron_mg: 2.0, potassium_mg: 265, magnesium_mg: 44, zinc_mg: 0.85,
        sodium_mg: 340, vitaminC_mg: 4.8, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 74
      }
    }),
    createFood({
      id: 'moru_kulambu',
      name: 'Moru Kulambu',
      category: 'Kulambu & Curries',
      defaultServingGrams: 130,
      servingLabel: 'bowl',
      unitGrams: { bowl: 130, kinnam: 120, cup: 120, karandi: 50 },
      aliases: ['moru kulambu', 'mor kulambu', 'mor kuzhambu', 'moru kuzhambu', 'buttermilk curry', 'kadhi', 'morkuzhambu'],
      per100g: {
        calories: 78, protein: 2.9, carbs: 6.4, fats: 4.5, fiber: 1.2,
        calcium_mg: 88, iron_mg: 0.6, potassium_mg: 148, magnesium_mg: 18, zinc_mg: 0.45,
        sodium_mg: 275, vitaminC_mg: 2.8, vitaminB12_mcg: 0.2, vitaminD_mcg: 0.05, folate_mcg: 14
      }
    }),
    createFood({
      id: 'rasam',
      name: 'Rasam',
      category: 'Kulambu & Curries',
      defaultServingGrams: 130,
      servingLabel: 'bowl',
      unitGrams: { bowl: 130, kinnam: 120, cup: 130, tumbler: 150, glass: 150, karandi: 50 },
      aliases: ['rasam', 'milagu rasam', 'thakkali rasam', 'tomato rasam', 'pepper rasam', 'paruppu rasam', 'poondu rasam'],
      per100g: {
        calories: 28, protein: 0.9, carbs: 4.4, fats: 0.7, fiber: 0.8,
        calcium_mg: 16, iron_mg: 0.7, potassium_mg: 112, magnesium_mg: 12, zinc_mg: 0.2,
        sodium_mg: 280, vitaminC_mg: 7.2, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 11
      }
    }),
    createFood({
      id: 'dal_tadka',
      name: 'Paruppu (Cooked Toor Dal)',
      category: 'Kulambu & Curries',
      defaultServingGrams: 140,
      servingLabel: 'bowl',
      unitGrams: { bowl: 140, kinnam: 130, cup: 140, karandi: 50 },
      aliases: ['paruppu', 'cooked toor dal', 'toor dal', 'dal tadka', 'paruppu kadaiyal', 'pappu', 'thuvaram paruppu', 'yellow dal', 'dal', 'dhal'],
      per100g: {
        calories: 106, protein: 5.8, carbs: 14.5, fats: 2.8, fiber: 3.4,
        calcium_mg: 26, iron_mg: 1.7, potassium_mg: 245, magnesium_mg: 34, zinc_mg: 0.85,
        sodium_mg: 265, vitaminC_mg: 2.2, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 64
      }
    }),
    createFood({
      id: 'moong_dal_tadka',
      name: 'Yellow Moong Dal Tadka',
      category: 'Kulambu & Curries',
      defaultServingGrams: 140,
      servingLabel: 'bowl',
      unitGrams: { bowl: 140, kinnam: 130, cup: 140, karandi: 50 },
      aliases: ['yellow moong dal tadka', 'moong dal tadka', 'moong dal', 'paasi paruppu', 'pasi paruppu', 'paasi paruppu kadaiyal', 'moong dal fry'],
      per100g: {
        calories: 104, protein: 6.2, carbs: 14.2, fats: 2.5, fiber: 2.9,
        calcium_mg: 24, iron_mg: 1.5, potassium_mg: 232, magnesium_mg: 36, zinc_mg: 0.8,
        sodium_mg: 255, vitaminC_mg: 2.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 78
      }
    }),
    createFood({
      id: 'chana_masala',
      name: 'Chana Masala',
      category: 'Kulambu & Curries',
      defaultServingGrams: 160,
      servingLabel: 'bowl',
      unitGrams: { bowl: 160, kinnam: 150, cup: 150, karandi: 50 },
      aliases: ['chana masala', 'channa masala', 'chole', 'chole masala', 'kabuli chana', 'chickpea curry', 'kondakadalai masala'],
      per100g: {
        calories: 136, protein: 6.1, carbs: 18.2, fats: 4.4, fiber: 4.8,
        calcium_mg: 44, iron_mg: 2.2, potassium_mg: 262, magnesium_mg: 40, zinc_mg: 1.1,
        sodium_mg: 365, vitaminC_mg: 5.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 94
      }
    }),
    createFood({
      id: 'rajma_masala',
      name: 'Rajma Masala',
      category: 'Kulambu & Curries',
      defaultServingGrams: 160,
      servingLabel: 'bowl',
      unitGrams: { bowl: 160, kinnam: 150, cup: 150, karandi: 50 },
      aliases: ['rajma masala', 'rajma', 'rajma curry', 'kidney beans curry', 'red kidney beans'],
      per100g: {
        calories: 128, protein: 6.4, carbs: 17.6, fats: 3.6, fiber: 5.2,
        calcium_mg: 38, iron_mg: 2.3, potassium_mg: 295, magnesium_mg: 42, zinc_mg: 0.95,
        sodium_mg: 345, vitaminC_mg: 4.8, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 88
      }
    }),
    createFood({
      id: 'veg_kurma',
      name: 'Vegetable Kurma',
      category: 'Kulambu & Curries',
      defaultServingGrams: 150,
      servingLabel: 'bowl',
      unitGrams: { bowl: 150, kinnam: 140, cup: 140, karandi: 50 },
      aliases: ['vegetable kurma', 'veg kurma', 'veg korma', 'kurma', 'kuruma', 'white kurma', 'hotel kurma', 'mixed veg kurma'],
      per100g: {
        calories: 118, protein: 2.9, carbs: 9.8, fats: 7.5, fiber: 2.6,
        calcium_mg: 34, iron_mg: 1.1, potassium_mg: 215, magnesium_mg: 26, zinc_mg: 0.55,
        sodium_mg: 330, vitaminC_mg: 9.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 22
      }
    }),
    createFood({
      id: 'salna',
      name: 'Salna',
      category: 'Kulambu & Curries',
      defaultServingGrams: 100,
      servingLabel: 'bowl',
      unitGrams: { bowl: 100, kinnam: 100, cup: 100, karandi: 50, spoon: 15 },
      aliases: ['salna', 'chalna', 'empty salna', 'parotta salna', 'veg salna', 'chicken salna', 'madurai salna'],
      per100g: {
        calories: 146, protein: 2.8, carbs: 7.8, fats: 11.6, fiber: 1.9,
        calcium_mg: 26, iron_mg: 1.1, potassium_mg: 170, magnesium_mg: 22, zinc_mg: 0.45,
        sodium_mg: 365, vitaminC_mg: 4.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 14
      }
    }),
    createFood({
      id: 'palak_paneer',
      name: 'Palak Paneer',
      category: 'Kulambu & Curries',
      defaultServingGrams: 160,
      servingLabel: 'bowl',
      unitGrams: { bowl: 160, kinnam: 150, cup: 150, karandi: 50 },
      aliases: ['palak paneer', 'spinach paneer', 'keerai paneer'],
      per100g: {
        calories: 148, protein: 7.6, carbs: 5.8, fats: 10.6, fiber: 2.4,
        calcium_mg: 195, iron_mg: 2.6, potassium_mg: 315, magnesium_mg: 48, zinc_mg: 1.2,
        sodium_mg: 345, vitaminC_mg: 14.5, vitaminB12_mcg: 0.3, vitaminD_mcg: 0.12, folate_mcg: 92
      }
    }),
    createFood({
      id: 'paneer_butter_masala',
      name: 'Paneer Butter Masala',
      category: 'Kulambu & Curries',
      defaultServingGrams: 160,
      servingLabel: 'bowl',
      unitGrams: { bowl: 160, kinnam: 150, cup: 150, karandi: 50 },
      aliases: ['paneer butter masala', 'paneer makhani', 'butter paneer', 'paneer masala', 'paneer gravy'],
      per100g: {
        calories: 196, protein: 7.4, carbs: 8.6, fats: 14.8, fiber: 1.6,
        calcium_mg: 176, iron_mg: 0.9, potassium_mg: 195, magnesium_mg: 24, zinc_mg: 1.1,
        sodium_mg: 390, vitaminC_mg: 6.5, vitaminB12_mcg: 0.32, vitaminD_mcg: 0.18, folate_mcg: 18
      }
    }),
    createFood({
      id: 'aloo_gobi',
      name: 'Aloo Gobi',
      category: 'Kulambu & Curries',
      defaultServingGrams: 150,
      servingLabel: 'bowl',
      unitGrams: { bowl: 150, kinnam: 140, cup: 140, karandi: 50 },
      aliases: ['aloo gobi', 'alu gobi', 'potato cauliflower', 'cauliflower potato fry', 'gobi masala'],
      per100g: {
        calories: 108, protein: 2.6, carbs: 14.2, fats: 4.6, fiber: 2.8,
        calcium_mg: 26, iron_mg: 0.9, potassium_mg: 312, magnesium_mg: 22, zinc_mg: 0.4,
        sodium_mg: 310, vitaminC_mg: 24.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 34
      }
    }),

    // =========================================================================
    // 4. PORIYAL, KOOTU, SIDES & CRISPS (14)
    // =========================================================================
    createFood({
      id: 'beans_carrot_poriyal',
      name: 'Beans/Carrot Poriyal',
      category: 'Poriyal & Sides',
      defaultServingGrams: 100,
      servingLabel: 'bowl',
      unitGrams: { bowl: 100, kinnam: 100, cup: 100, karandi: 50, spoon: 15 },
      aliases: ['beans carrot poriyal', 'beans poriyal', 'carrot poriyal', 'carrot beans poriyal', 'poriyal', 'veg poriyal', 'vegetable poriyal'],
      per100g: {
        calories: 86, protein: 2.3, carbs: 9.8, fats: 4.2, fiber: 3.4,
        calcium_mg: 38, iron_mg: 1.0, potassium_mg: 235, magnesium_mg: 24, zinc_mg: 0.35,
        sodium_mg: 245, vitaminC_mg: 10.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 28
      }
    }),
    createFood({
      id: 'cabbage_poriyal',
      name: 'Cabbage Poriyal',
      category: 'Poriyal & Sides',
      defaultServingGrams: 100,
      servingLabel: 'bowl',
      unitGrams: { bowl: 100, kinnam: 100, cup: 100, karandi: 50, spoon: 15 },
      aliases: ['cabbage poriyal', 'muttaikose poriyal', 'muttakose poriyal', 'cabbage thoran', 'cabbage fry'],
      per100g: {
        calories: 74, protein: 2.1, carbs: 7.8, fats: 3.8, fiber: 2.9,
        calcium_mg: 44, iron_mg: 0.8, potassium_mg: 198, magnesium_mg: 18, zinc_mg: 0.3,
        sodium_mg: 235, vitaminC_mg: 22.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 38
      }
    }),
    createFood({
      id: 'potato_fry',
      name: 'Potato Fry (Urulaikizhangu Varuval)',
      category: 'Poriyal & Sides',
      defaultServingGrams: 100,
      servingLabel: 'bowl',
      unitGrams: { bowl: 100, kinnam: 100, cup: 100, karandi: 50 },
      aliases: ['potato fry', 'urulaikizhangu varuval', 'urulaikizhangu fry', 'urulai varuval', 'urulai fry', 'potato roast', 'potato poriyal', 'aloo fry'],
      per100g: {
        calories: 152, protein: 2.3, carbs: 21.6, fats: 6.4, fiber: 2.2,
        calcium_mg: 14, iron_mg: 0.9, potassium_mg: 395, magnesium_mg: 24, zinc_mg: 0.35,
        sodium_mg: 325, vitaminC_mg: 12.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 16
      }
    }),
    createFood({
      id: 'vendakkai_poriyal',
      name: 'Vendakkai Poriyal (Ladies Finger)',
      category: 'Poriyal & Sides',
      defaultServingGrams: 100,
      servingLabel: 'bowl',
      unitGrams: { bowl: 100, kinnam: 100, cup: 100, karandi: 50 },
      aliases: ['vendakkai poriyal', 'vendakkai fry', 'vendakkai varuval', 'ladies finger poriyal', 'ladies finger fry', 'bhindi fry', 'bhindi sabzi', 'okra fry', 'vendakkai'],
      per100g: {
        calories: 92, protein: 2.2, carbs: 9.2, fats: 5.2, fiber: 3.6,
        calcium_mg: 74, iron_mg: 0.9, potassium_mg: 268, magnesium_mg: 48, zinc_mg: 0.55,
        sodium_mg: 260, vitaminC_mg: 14.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 52
      }
    }),
    createFood({
      id: 'kathirikkai_fry',
      name: 'Kathirikkai Fry (Brinjal)',
      category: 'Poriyal & Sides',
      defaultServingGrams: 100,
      servingLabel: 'bowl',
      unitGrams: { bowl: 100, kinnam: 100, cup: 100, karandi: 50 },
      aliases: ['kathirikkai fry', 'kathirikkai varuval', 'kathirikkai poriyal', 'brinjal fry', 'brinjal roast', 'eggplant fry', 'baingan fry', 'kathirikai fry'],
      per100g: {
        calories: 114, protein: 1.8, carbs: 9.6, fats: 7.6, fiber: 3.2,
        calcium_mg: 22, iron_mg: 0.7, potassium_mg: 215, magnesium_mg: 18, zinc_mg: 0.3,
        sodium_mg: 285, vitaminC_mg: 4.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 22
      }
    }),
    createFood({
      id: 'keerai_masiyal',
      name: 'Keerai Masiyal (Greens)',
      category: 'Poriyal & Sides',
      defaultServingGrams: 120,
      servingLabel: 'bowl',
      unitGrams: { bowl: 120, kinnam: 120, cup: 120, karandi: 50 },
      aliases: ['keerai masiyal', 'keerai kadaiyal', 'keerai poriyal', 'keerai kootu', 'keerai', 'arai keerai', 'siru keerai', 'palak masiyal', 'greens'],
      per100g: {
        calories: 66, protein: 3.6, carbs: 6.8, fats: 2.6, fiber: 3.4,
        calcium_mg: 142, iron_mg: 3.4, potassium_mg: 365, magnesium_mg: 62, zinc_mg: 0.65,
        sodium_mg: 245, vitaminC_mg: 24.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 112
      }
    }),
    createFood({
      id: 'veg_kootu',
      name: 'Vegetable Kootu',
      category: 'Poriyal & Sides',
      defaultServingGrams: 130,
      servingLabel: 'bowl',
      unitGrams: { bowl: 130, kinnam: 120, cup: 120, karandi: 50 },
      aliases: ['vegetable kootu', 'veg kootu', 'kootu', 'chow chow kootu', 'cabbage kootu', 'poosanikai kootu', 'pudalangai kootu', 'sorakkai kootu'],
      per100g: {
        calories: 82, protein: 3.4, carbs: 10.6, fats: 2.9, fiber: 2.8,
        calcium_mg: 32, iron_mg: 1.1, potassium_mg: 210, magnesium_mg: 28, zinc_mg: 0.55,
        sodium_mg: 255, vitaminC_mg: 8.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 42
      }
    }),
    createFood({
      id: 'vaththal',
      name: 'Vaththal (Fried Vathal/Fryums)',
      category: 'Poriyal & Sides',
      defaultServingGrams: 20,
      servingLabel: 'handful',
      unitGrams: { handful: 20, piece: 8, pcs: 8, bowl: 30, kinnam: 25, plate: 30 },
      aliases: ['vaththal', 'vathal', 'vadagam', 'vadam', 'kool vadam', 'javvarisi vadam', 'arisi vadam', 'fryums', 'fried vathal', 'mor milagai', 'kizhangu vathal'],
      per100g: {
        calories: 468, protein: 4.8, carbs: 64.5, fats: 21.4, fiber: 2.2,
        calcium_mg: 32, iron_mg: 1.5, potassium_mg: 145, magnesium_mg: 28, zinc_mg: 0.65,
        sodium_mg: 860, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 14
      }
    }),
    createFood({
      id: 'fried_appalam',
      name: 'Fried Appalam (Papad)',
      category: 'Poriyal & Sides',
      defaultServingGrams: 15,
      servingLabel: 'piece',
      unitGrams: { piece: 15, pcs: 15 },
      aliases: ['fried appalam', 'appalam', 'fried papad', 'poricha appalam', 'pappadam', 'papadam', 'papad'],
      per100g: {
        calories: 428, protein: 18.4, carbs: 49.2, fats: 17.6, fiber: 5.8,
        calcium_mg: 86, iron_mg: 4.2, potassium_mg: 620, magnesium_mg: 124, zinc_mg: 2.1,
        sodium_mg: 1240, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 95
      }
    }),
    createFood({
      id: 'roasted_papad',
      name: 'Roasted Papad',
      category: 'Poriyal & Sides',
      defaultServingGrams: 12,
      servingLabel: 'piece',
      unitGrams: { piece: 12, pcs: 12 },
      aliases: ['roasted papad', 'roasted appalam', 'sutta appalam', 'dry roasted papad', 'sutta papad'],
      per100g: {
        calories: 326, protein: 22.4, carbs: 54.8, fats: 2.4, fiber: 7.2,
        calcium_mg: 102, iron_mg: 5.0, potassium_mg: 740, magnesium_mg: 148, zinc_mg: 2.5,
        sodium_mg: 1380, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 112
      }
    }),
    createFood({
      id: 'coconut_chutney',
      name: 'Coconut Chutney (Thengai Chutney)',
      category: 'Poriyal & Sides',
      defaultServingGrams: 45,
      servingLabel: 'ladle',
      unitGrams: { karandi: 50, spoon: 15, kinnam: 60, bowl: 60, cup: 80 },
      aliases: ['coconut chutney', 'thengai chutney', 'thenga chutney', 'white chutney', 'getty chutney', 'pottukadalai chutney', 'chutney'],
      per100g: {
        calories: 175, protein: 3.8, carbs: 8.6, fats: 14.2, fiber: 4.1,
        calcium_mg: 24, iron_mg: 1.4, potassium_mg: 225, magnesium_mg: 32, zinc_mg: 0.6,
        sodium_mg: 270, vitaminC_mg: 2.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 22
      }
    }),
    createFood({
      id: 'kara_chutney',
      name: 'Kara Chutney',
      category: 'Poriyal & Sides',
      defaultServingGrams: 40,
      servingLabel: 'ladle',
      unitGrams: { karandi: 50, spoon: 15, kinnam: 50, bowl: 50 },
      aliases: ['kara chutney', 'kaara chutney', 'red chutney', 'tomato chutney', 'thakkali chutney', 'onion chutney', 'vengaya chutney', 'poondu chutney'],
      per100g: {
        calories: 124, protein: 2.1, carbs: 10.8, fats: 8.2, fiber: 2.2,
        calcium_mg: 22, iron_mg: 0.9, potassium_mg: 215, magnesium_mg: 16, zinc_mg: 0.35,
        sodium_mg: 325, vitaminC_mg: 9.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 16
      }
    }),
    createFood({
      id: 'mint_chutney',
      name: 'Mint/Coriander Chutney',
      category: 'Poriyal & Sides',
      defaultServingGrams: 35,
      servingLabel: 'ladle',
      unitGrams: { karandi: 45, spoon: 15, kinnam: 45, bowl: 45 },
      aliases: ['mint chutney', 'coriander chutney', 'mint coriander chutney', 'pudina chutney', 'kothamalli chutney', 'green chutney', 'pudina thogayal'],
      per100g: {
        calories: 92, protein: 2.8, carbs: 9.4, fats: 4.8, fiber: 3.4,
        calcium_mg: 82, iron_mg: 3.2, potassium_mg: 285, magnesium_mg: 34, zinc_mg: 0.5,
        sodium_mg: 295, vitaminC_mg: 18.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 56
      }
    }),
    createFood({
      id: 'pickle_oorugai',
      name: 'Pickle (Oorugai)',
      category: 'Poriyal & Sides',
      defaultServingGrams: 15,
      servingLabel: 'spoon',
      unitGrams: { spoon: 15, tsp: 8, piece: 15 },
      aliases: ['pickle', 'oorugai', 'urugai', 'mango pickle', 'mangai oorugai', 'lemon pickle', 'elumichai oorugai', 'avakai', 'achaar', 'achar'],
      per100g: {
        calories: 188, protein: 1.6, carbs: 11.4, fats: 15.2, fiber: 2.4,
        calcium_mg: 36, iron_mg: 2.1, potassium_mg: 155, magnesium_mg: 22, zinc_mg: 0.35,
        sodium_mg: 2450, vitaminC_mg: 8.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 10
      }
    }),

    // =========================================================================
    // 5. FLATBREADS (8)
    // =========================================================================
    createFood({
      id: 'chapati',
      name: 'Whole Wheat Chapati (Phulka)',
      category: 'Flatbreads',
      defaultServingGrams: 40,
      servingLabel: 'piece',
      unitGrams: { piece: 40, pcs: 40, plate: 80 },
      aliases: ['whole wheat chapati', 'chapati', 'chapathi', 'chappathi', 'chappati', 'phulka', 'phulkas', 'roti', 'rotis', 'wheat roti', 'chapatis'],
      per100g: {
        calories: 242, protein: 8.6, carbs: 46.2, fats: 2.4, fiber: 6.5,
        calcium_mg: 36, iron_mg: 3.2, potassium_mg: 230, magnesium_mg: 78, zinc_mg: 1.7,
        sodium_mg: 215, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 26
      }
    }),
    createFood({
      id: 'parotta',
      name: 'Maida Parotta',
      category: 'Flatbreads',
      defaultServingGrams: 85,
      servingLabel: 'piece',
      unitGrams: { piece: 85, pcs: 85, plate: 170 },
      aliases: ['maida parotta', 'parotta', 'porotta', 'parota', 'porota', 'barotta', 'malabar parotta', 'madurai parotta', 'bun parotta', 'coin parotta'],
      per100g: {
        calories: 318, protein: 7.0, carbs: 47.0, fats: 11.4, fiber: 1.8,
        calcium_mg: 20, iron_mg: 1.4, potassium_mg: 105, magnesium_mg: 22, zinc_mg: 0.7,
        sodium_mg: 380, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 15
      }
    }),
    createFood({
      id: 'kothu_parotta',
      name: 'Kothu Parotta',
      category: 'Flatbreads',
      defaultServingGrams: 280,
      servingLabel: 'plate',
      unitGrams: { plate: 280, bowl: 220, kinnam: 200 },
      aliases: ['kothu parotta', 'kotthu parotta', 'veg kothu parotta', 'kothu porotta', 'kothu'],
      per100g: {
        calories: 242, protein: 6.4, carbs: 32.8, fats: 9.6, fiber: 2.2,
        calcium_mg: 28, iron_mg: 1.4, potassium_mg: 162, magnesium_mg: 25, zinc_mg: 0.75,
        sodium_mg: 465, vitaminC_mg: 5.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 20
      }
    }),
    createFood({
      id: 'egg_kothu_parotta',
      name: 'Egg Kothu Parotta',
      category: 'Flatbreads',
      defaultServingGrams: 300,
      servingLabel: 'plate',
      unitGrams: { plate: 300, bowl: 240, kinnam: 220 },
      aliases: ['egg kothu parotta', 'muttai kothu parotta', 'muttai kothu', 'egg kothu', 'egg kotthu parotta', 'chicken kothu parotta'],
      per100g: {
        calories: 254, protein: 9.4, carbs: 29.2, fats: 11.0, fiber: 1.9,
        calcium_mg: 36, iron_mg: 1.7, potassium_mg: 172, magnesium_mg: 26, zinc_mg: 1.05,
        sodium_mg: 495, vitaminC_mg: 4.2, vitaminB12_mcg: 0.42, vitaminD_mcg: 0.55, folate_mcg: 26
      }
    }),
    createFood({
      id: 'wheat_parotta',
      name: 'Wheat Parotta',
      category: 'Flatbreads',
      defaultServingGrams: 80,
      servingLabel: 'piece',
      unitGrams: { piece: 80, pcs: 80, plate: 160 },
      aliases: ['wheat parotta', 'godhumai parotta', 'gothumai parotta', 'atta parotta', 'whole wheat parotta', 'lachha paratha'],
      per100g: {
        calories: 286, protein: 8.2, carbs: 44.2, fats: 8.6, fiber: 5.4,
        calcium_mg: 34, iron_mg: 2.8, potassium_mg: 210, magnesium_mg: 66, zinc_mg: 1.5,
        sodium_mg: 325, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 24
      }
    }),
    createFood({
      id: 'aloo_paratha',
      name: 'Aloo Paratha',
      category: 'Flatbreads',
      defaultServingGrams: 110,
      servingLabel: 'piece',
      unitGrams: { piece: 110, pcs: 110 },
      aliases: ['aloo paratha', 'alu paratha', 'potato paratha', 'paratha', 'stuffed paratha'],
      per100g: {
        calories: 238, protein: 5.6, carbs: 35.4, fats: 8.2, fiber: 4.2,
        calcium_mg: 28, iron_mg: 2.1, potassium_mg: 285, magnesium_mg: 46, zinc_mg: 1.0,
        sodium_mg: 340, vitaminC_mg: 6.5, vitaminB12_mcg: 0.04, vitaminD_mcg: 0.08, folate_mcg: 22
      }
    }),
    createFood({
      id: 'jowar_bajra_roti',
      name: 'Jowar/Bajra Roti',
      category: 'Flatbreads',
      defaultServingGrams: 50,
      servingLabel: 'piece',
      unitGrams: { piece: 50, pcs: 50 },
      aliases: ['jowar roti', 'bajra roti', 'jowar bajra roti', 'cholam roti', 'kambu roti', 'millet roti', 'bhakri', 'ragi roti'],
      per100g: {
        calories: 236, protein: 7.4, carbs: 46.8, fats: 2.6, fiber: 6.8,
        calcium_mg: 28, iron_mg: 4.2, potassium_mg: 248, magnesium_mg: 86, zinc_mg: 1.9,
        sodium_mg: 185, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 28
      }
    }),
    createFood({
      id: 'butter_naan',
      name: 'Butter Naan',
      category: 'Flatbreads',
      defaultServingGrams: 90,
      servingLabel: 'piece',
      unitGrams: { piece: 90, pcs: 90 },
      aliases: ['butter naan', 'naan', 'garlic naan', 'plain naan', 'tandoori roti', 'kulcha'],
      per100g: {
        calories: 312, protein: 8.2, carbs: 48.6, fats: 9.4, fiber: 2.0,
        calcium_mg: 62, iron_mg: 1.8, potassium_mg: 122, magnesium_mg: 24, zinc_mg: 0.8,
        sodium_mg: 445, vitaminC_mg: 0, vitaminB12_mcg: 0.1, vitaminD_mcg: 0.15, folate_mcg: 18
      }
    }),

    // =========================================================================
    // 6. EGGS, MEAT, FISH & HIGH-PROTEIN (14)
    // =========================================================================
    createFood({
      id: 'boiled_egg',
      name: 'Boiled Egg (Avicha Muttai)',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 50,
      servingLabel: 'piece',
      unitGrams: { piece: 50, pcs: 50 },
      aliases: ['boiled egg', 'boiled eggs', 'avicha muttai', 'avicha mutta', 'whole egg', 'egg', 'eggs', 'muttai', 'mutta', 'mottai', 'hard boiled egg'],
      per100g: {
        calories: 155, protein: 12.6, carbs: 1.1, fats: 10.6, fiber: 0,
        calcium_mg: 50, iron_mg: 1.8, potassium_mg: 126, magnesium_mg: 10, zinc_mg: 1.1,
        sodium_mg: 124, vitaminC_mg: 0, vitaminB12_mcg: 1.1, vitaminD_mcg: 2.2, folate_mcg: 44
      }
    }),
    createFood({
      id: 'egg_white',
      name: 'Egg White',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 33,
      servingLabel: 'piece',
      unitGrams: { piece: 33, pcs: 33 },
      aliases: ['egg white', 'egg whites', 'boiled egg white', 'boiled egg whites', 'muttai vellai', 'vellai karu'],
      per100g: {
        calories: 52, protein: 10.9, carbs: 0.7, fats: 0.2, fiber: 0,
        calcium_mg: 7, iron_mg: 0.1, potassium_mg: 163, magnesium_mg: 11, zinc_mg: 0.03,
        sodium_mg: 166, vitaminC_mg: 0, vitaminB12_mcg: 0.09, vitaminD_mcg: 0, folate_mcg: 4
      }
    }),
    createFood({
      id: 'omelette',
      name: 'Egg Omelette',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 65,
      servingLabel: 'piece',
      unitGrams: { piece: 65, pcs: 65, plate: 130 },
      aliases: ['egg omelette', 'omelette', 'omlette', 'omlet', 'omelet', 'poricha muttai', 'poricha mutta', 'masala omelette', 'onion omelette', 'double omelette'],
      per100g: {
        calories: 196, protein: 10.8, carbs: 2.1, fats: 16.0, fiber: 0.3,
        calcium_mg: 44, iron_mg: 1.6, potassium_mg: 132, magnesium_mg: 11, zinc_mg: 1.0,
        sodium_mg: 310, vitaminC_mg: 2.5, vitaminB12_mcg: 0.9, vitaminD_mcg: 1.8, folate_mcg: 38
      }
    }),
    createFood({
      id: 'kalakki',
      name: 'Kalakki',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 85,
      servingLabel: 'piece',
      unitGrams: { piece: 85, pcs: 85, plate: 85 },
      aliases: ['kalakki', 'kalaki', 'egg kalakki', 'muttai kalakki', 'salna kalakki'],
      per100g: {
        calories: 212, protein: 9.8, carbs: 3.4, fats: 17.6, fiber: 0.4,
        calcium_mg: 40, iron_mg: 1.5, potassium_mg: 145, magnesium_mg: 13, zinc_mg: 0.95,
        sodium_mg: 385, vitaminC_mg: 1.8, vitaminB12_mcg: 0.8, vitaminD_mcg: 1.5, folate_mcg: 32
      }
    }),
    createFood({
      id: 'half_boil',
      name: 'Half Boil',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 55,
      servingLabel: 'piece',
      unitGrams: { piece: 55, pcs: 55 },
      aliases: ['half boil', 'halfboil', 'half boiled egg', 'half boil egg', 'half boil muttai', 'sunny side up', 'bulls eye'],
      per100g: {
        calories: 192, protein: 11.6, carbs: 1.0, fats: 15.6, fiber: 0,
        calcium_mg: 46, iron_mg: 1.7, potassium_mg: 118, magnesium_mg: 10, zinc_mg: 1.0,
        sodium_mg: 245, vitaminC_mg: 0, vitaminB12_mcg: 1.0, vitaminD_mcg: 2.0, folate_mcg: 40
      }
    }),
    createFood({
      id: 'egg_bhurji',
      name: 'Egg Bhurji',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 120,
      servingLabel: 'bowl',
      unitGrams: { bowl: 120, kinnam: 120, plate: 150, karandi: 50 },
      aliases: ['egg bhurji', 'muttai podimas', 'muttai poriyal', 'egg podimas', 'egg scramble', 'scrambled eggs'],
      per100g: {
        calories: 184, protein: 10.6, carbs: 3.4, fats: 14.2, fiber: 0.6,
        calcium_mg: 44, iron_mg: 1.6, potassium_mg: 156, magnesium_mg: 12, zinc_mg: 0.95,
        sodium_mg: 320, vitaminC_mg: 5.5, vitaminB12_mcg: 0.85, vitaminD_mcg: 1.65, folate_mcg: 36
      }
    }),
    createFood({
      id: 'chicken_breast',
      name: 'Grilled/Boiled Chicken Breast',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 100,
      servingLabel: '100g',
      unitGrams: { piece: 100, pcs: 100, bowl: 120, plate: 150 },
      aliases: ['grilled chicken breast', 'boiled chicken breast', 'chicken breast', 'grilled chicken', 'boiled chicken', 'tandoori chicken', 'avicha chicken', 'chicken'],
      per100g: {
        calories: 165, protein: 31.0, carbs: 0, fats: 3.6, fiber: 0,
        calcium_mg: 15, iron_mg: 1.0, potassium_mg: 256, magnesium_mg: 29, zinc_mg: 1.0,
        sodium_mg: 74, vitaminC_mg: 0, vitaminB12_mcg: 0.34, vitaminD_mcg: 0.1, folate_mcg: 4
      }
    }),
    createFood({
      id: 'chicken_gravy',
      name: 'Chicken Kulambu/Gravy',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 160,
      servingLabel: 'bowl',
      unitGrams: { bowl: 160, kinnam: 150, cup: 150, karandi: 50, plate: 200 },
      aliases: ['chicken kulambu', 'chicken kuzhambu', 'chicken gravy', 'chicken curry', 'kozhi kulambu', 'kozhi kuzhambu', 'naatu kozhi kulambu', 'chettinad chicken', 'chicken masala'],
      per100g: {
        calories: 148, protein: 13.8, carbs: 4.6, fats: 8.2, fiber: 1.1,
        calcium_mg: 24, iron_mg: 1.3, potassium_mg: 225, magnesium_mg: 24, zinc_mg: 1.3,
        sodium_mg: 415, vitaminC_mg: 3.5, vitaminB12_mcg: 0.28, vitaminD_mcg: 0.1, folate_mcg: 9
      }
    }),
    createFood({
      id: 'chicken_65',
      name: 'Chicken 65',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 100,
      servingLabel: 'plate',
      unitGrams: { plate: 150, piece: 25, pcs: 25, bowl: 100 },
      aliases: ['chicken 65', 'chicken65', 'poricha chicken', 'fried chicken', 'chicken fry', 'chicken pakoda', 'kozhi varuval'],
      per100g: {
        calories: 258, protein: 20.4, carbs: 8.8, fats: 15.6, fiber: 0.6,
        calcium_mg: 26, iron_mg: 1.3, potassium_mg: 232, magnesium_mg: 24, zinc_mg: 1.1,
        sodium_mg: 540, vitaminC_mg: 2.0, vitaminB12_mcg: 0.3, vitaminD_mcg: 0.12, folate_mcg: 8
      }
    }),
    createFood({
      id: 'meen_kulambu',
      name: 'Meen Kulambu (Fish Curry)',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 160,
      servingLabel: 'bowl',
      unitGrams: { bowl: 160, kinnam: 150, cup: 150, karandi: 50 },
      aliases: ['meen kulambu', 'meen kuzhambu', 'fish curry', 'fish kulambu', 'fish gravy', 'meen gravy'],
      per100g: {
        calories: 126, protein: 12.2, carbs: 4.5, fats: 6.4, fiber: 0.9,
        calcium_mg: 48, iron_mg: 1.1, potassium_mg: 240, magnesium_mg: 28, zinc_mg: 0.7,
        sodium_mg: 395, vitaminC_mg: 3.0, vitaminB12_mcg: 2.1, vitaminD_mcg: 3.2, folate_mcg: 12
      }
    }),
    createFood({
      id: 'fish_fry',
      name: 'Fish Fry',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 90,
      servingLabel: 'piece',
      unitGrams: { piece: 90, pcs: 90, plate: 180 },
      aliases: ['fish fry', 'poricha meen', 'meen varuval', 'meen fry', 'vanjaram fry', 'seer fish fry', 'fried fish', 'nethili fry'],
      per100g: {
        calories: 232, protein: 21.5, carbs: 4.2, fats: 14.2, fiber: 0.5,
        calcium_mg: 36, iron_mg: 1.2, potassium_mg: 310, magnesium_mg: 32, zinc_mg: 0.85,
        sodium_mg: 430, vitaminC_mg: 1.5, vitaminB12_mcg: 2.8, vitaminD_mcg: 4.5, folate_mcg: 10
      }
    }),
    createFood({
      id: 'mutton_kulambu',
      name: 'Mutton Kulambu',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 160,
      servingLabel: 'bowl',
      unitGrams: { bowl: 160, kinnam: 150, cup: 150, karandi: 50, plate: 200 },
      aliases: ['mutton kulambu', 'mutton kuzhambu', 'mutton gravy', 'mutton curry', 'aatu kari kulambu', 'kari kulambu', 'mutton chukka'],
      per100g: {
        calories: 176, protein: 14.8, carbs: 4.4, fats: 11.0, fiber: 0.9,
        calcium_mg: 22, iron_mg: 2.2, potassium_mg: 245, magnesium_mg: 22, zinc_mg: 2.8,
        sodium_mg: 425, vitaminC_mg: 2.8, vitaminB12_mcg: 1.9, vitaminD_mcg: 0.15, folate_mcg: 12
      }
    }),
    createFood({
      id: 'paneer',
      name: 'Fresh Paneer (Raw)',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 100,
      servingLabel: '100g',
      unitGrams: { bowl: 100, kinnam: 100, piece: 25, pcs: 25 },
      aliases: ['fresh paneer', 'raw paneer', 'paneer', 'cottage cheese', 'paneer tikka', 'grilled paneer', 'paneer bhurji', 'malai paneer'],
      per100g: {
        calories: 265, protein: 18.3, carbs: 3.4, fats: 20.8, fiber: 0,
        calcium_mg: 480, iron_mg: 0.4, potassium_mg: 110, magnesium_mg: 24, zinc_mg: 2.6,
        sodium_mg: 28, vitaminC_mg: 0, vitaminB12_mcg: 0.8, vitaminD_mcg: 0.3, folate_mcg: 18
      }
    }),
    createFood({
      id: 'soya_chunks',
      name: 'Boiled Soya Chunks',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 100,
      servingLabel: 'bowl',
      unitGrams: { bowl: 100, kinnam: 100, cup: 100 },
      aliases: ['boiled soya chunks', 'soya chunks', 'meal maker', 'mealmaker', 'soya', 'soya beans', 'nutrela', 'soya curry', 'soya fry'],
      per100g: {
        calories: 116, protein: 17.4, carbs: 11.0, fats: 0.3, fiber: 4.4,
        calcium_mg: 116, iron_mg: 5.8, potassium_mg: 540, magnesium_mg: 94, zinc_mg: 1.6,
        sodium_mg: 24, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 98
      }
    }),

    // =========================================================================
    // 7. MILLETS, SNACKS, DRINKS & FITNESS STAPLES (16 + 3 bonus)
    // =========================================================================
    createFood({
      id: 'sathu_maavu',
      name: 'Sathu Maavu (Multi-grain Kanji)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 250,
      servingLabel: 'tumbler',
      unitGrams: { tumbler: 250, glass: 250, cup: 220, bowl: 250 },
      aliases: ['sathu maavu', 'sathu maavu kanji', 'sathumaavu', 'sathumaavu kanji', 'sattu maavu', 'health mix', 'health mix kanji', 'multigrain kanji', 'kanji'],
      per100g: {
        calories: 92, protein: 3.8, carbs: 15.6, fats: 1.8, fiber: 2.1,
        calcium_mg: 64, iron_mg: 1.5, potassium_mg: 145, magnesium_mg: 38, zinc_mg: 0.75,
        sodium_mg: 35, vitaminC_mg: 0, vitaminB12_mcg: 0.12, vitaminD_mcg: 0.03, folate_mcg: 22
      }
    }),
    createFood({
      id: 'ragi_koozh',
      name: 'Ragi Koozh',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 250,
      servingLabel: 'tumbler',
      unitGrams: { tumbler: 250, glass: 250, bowl: 250, cup: 220 },
      aliases: ['ragi koozh', 'kelvaragu koozh', 'ragi kanji', 'ragi porridge', 'ragi malt', 'kelvaragu kanji', 'koozh', 'ragi'],
      per100g: {
        calories: 74, protein: 2.2, carbs: 14.8, fats: 0.6, fiber: 2.4,
        calcium_mg: 78, iron_mg: 1.1, potassium_mg: 108, magnesium_mg: 34, zinc_mg: 0.55,
        sodium_mg: 165, vitaminC_mg: 0.5, vitaminB12_mcg: 0.08, vitaminD_mcg: 0.02, folate_mcg: 10
      }
    }),
    createFood({
      id: 'kambu_koozh',
      name: 'Kambu Koozh',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 250,
      servingLabel: 'tumbler',
      unitGrams: { tumbler: 250, glass: 250, bowl: 250, cup: 220 },
      aliases: ['kambu koozh', 'kambu kanji', 'bajra koozh', 'pearl millet koozh', 'kambu', 'bajra'],
      per100g: {
        calories: 82, protein: 2.8, carbs: 15.2, fats: 1.1, fiber: 2.2,
        calcium_mg: 24, iron_mg: 1.9, potassium_mg: 112, magnesium_mg: 36, zinc_mg: 0.8,
        sodium_mg: 160, vitaminC_mg: 0.5, vitaminB12_mcg: 0.08, vitaminD_mcg: 0.02, folate_mcg: 14
      }
    }),
    createFood({
      id: 'roasted_peanuts',
      name: 'Roasted Peanuts (Varutha Verkadalai)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 30,
      servingLabel: 'handful',
      unitGrams: { handful: 30, cup: 120, kinnam: 50, bowl: 60, spoon: 15 },
      aliases: ['roasted peanuts', 'varutha verkadalai', 'varutha kadalai', 'verkadalai', 'peanuts', 'peanut', 'groundnuts', 'groundnut', 'kadalai'],
      per100g: {
        calories: 585, protein: 25.8, carbs: 16.1, fats: 49.7, fiber: 8.5,
        calcium_mg: 54, iron_mg: 2.3, potassium_mg: 658, magnesium_mg: 176, zinc_mg: 3.3,
        sodium_mg: 18, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 145
      }
    }),
    createFood({
      id: 'boiled_peanuts',
      name: 'Boiled Peanuts (Avicha Verkadalai)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 60,
      servingLabel: 'bowl',
      unitGrams: { handful: 40, kinnam: 60, bowl: 60, cup: 100 },
      aliases: ['boiled peanuts', 'boiled peanut', 'avicha verkadalai', 'avicha nilakadalai', 'boiled groundnuts', 'boiled groundnut', 'pachai verkadalai'],
      per100g: {
        calories: 318, protein: 13.5, carbs: 21.3, fats: 22.0, fiber: 8.8,
        calcium_mg: 55, iron_mg: 1.0, potassium_mg: 180, magnesium_mg: 102, zinc_mg: 1.8,
        sodium_mg: 310, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 75
      }
    }),
    createFood({
      id: 'kondakadalai',
      name: 'Kondakadalai Sundal (Chickpeas)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 100,
      servingLabel: 'bowl',
      unitGrams: { bowl: 100, kinnam: 100, cup: 120, karandi: 50 },
      aliases: ['kondakadalai sundal', 'kondakadalai', 'kadalai sundal', 'chana sundal', 'kala chana', 'boiled chana', 'chickpeas', 'chickpea', 'chana', 'channa', 'avicha kadalai', 'avicha kondakadalai'],
      per100g: {
        calories: 164, protein: 8.9, carbs: 27.4, fats: 2.6, fiber: 7.6,
        calcium_mg: 49, iron_mg: 2.9, potassium_mg: 291, magnesium_mg: 48, zinc_mg: 1.5,
        sodium_mg: 185, vitaminC_mg: 1.3, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 172
      }
    }),
    createFood({
      id: 'moong_sundal',
      name: 'Paasi Payiru Sundal (Green Gram)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 100,
      servingLabel: 'bowl',
      unitGrams: { bowl: 100, kinnam: 100, cup: 120, karandi: 50 },
      aliases: ['paasi payiru sundal', 'paasi payiru', 'pasi payaru', 'pachai payaru', 'pachai payiru', 'payaru', 'payiru', 'moong sundal', 'green gram sundal', 'green moong', 'sprouts', 'sundal'],
      per100g: {
        calories: 115, protein: 7.6, carbs: 19.2, fats: 1.1, fiber: 6.4,
        calcium_mg: 32, iron_mg: 1.8, potassium_mg: 266, magnesium_mg: 48, zinc_mg: 0.9,
        sodium_mg: 165, vitaminC_mg: 2.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 159
      }
    }),
    createFood({
      id: 'poha_aval',
      name: 'Poha (Aval)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 160,
      servingLabel: 'bowl',
      unitGrams: { bowl: 160, kinnam: 150, cup: 150, plate: 200 },
      aliases: ['poha', 'aval', 'aval upma', 'aval uppuma', 'kanda poha', 'flattened rice', 'red aval', 'atukulu'],
      per100g: {
        calories: 138, protein: 3.1, carbs: 24.4, fats: 3.2, fiber: 1.8,
        calcium_mg: 18, iron_mg: 2.2, potassium_mg: 128, magnesium_mg: 26, zinc_mg: 0.6,
        sodium_mg: 275, vitaminC_mg: 4.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 16
      }
    }),
    createFood({
      id: 'paruppu_vadai',
      name: 'Paruppu Vadai',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 40,
      servingLabel: 'piece',
      unitGrams: { piece: 40, pcs: 40, plate: 80 },
      aliases: ['paruppu vadai', 'paruppu vada', 'masala vadai', 'masala vada', 'aamai vadai', 'chana dal vada'],
      per100g: {
        calories: 304, protein: 10.4, carbs: 32.5, fats: 14.8, fiber: 5.8,
        calcium_mg: 42, iron_mg: 2.8, potassium_mg: 320, magnesium_mg: 58, zinc_mg: 1.5,
        sodium_mg: 355, vitaminC_mg: 2.0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 72
      }
    }),
    createFood({
      id: 'bajji_bonda',
      name: 'Bajji / Bonda',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 45,
      servingLabel: 'piece',
      unitGrams: { piece: 45, pcs: 45, plate: 135 },
      aliases: ['bajji', 'bonda', 'vazhakkai bajji', 'milagai bajji', 'onion bajji', 'vengaya bajji', 'urulai bonda', 'mysore bonda', 'aloo bonda', 'pakoda'],
      per100g: {
        calories: 294, protein: 6.4, carbs: 33.8, fats: 15.2, fiber: 3.4,
        calcium_mg: 36, iron_mg: 2.1, potassium_mg: 265, magnesium_mg: 42, zinc_mg: 0.9,
        sodium_mg: 390, vitaminC_mg: 4.5, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 46
      }
    }),
    createFood({
      id: 'milk_toned',
      name: 'Cow Milk (Paal)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 200,
      servingLabel: 'tumbler',
      unitGrams: { tumbler: 200, glass: 200, cup: 180 },
      aliases: ['cow milk', 'pasum paal', 'fresh cow milk', 'warm milk'],
      per100g: {
        calories: 62, protein: 3.2, carbs: 4.8, fats: 3.3, fiber: 0,
        calcium_mg: 120, iron_mg: 0.1, potassium_mg: 150, magnesium_mg: 11, zinc_mg: 0.4,
        sodium_mg: 44, vitaminC_mg: 0.5, vitaminB12_mcg: 0.45, vitaminD_mcg: 0.1, folate_mcg: 5
      }
    }),
    createFood({
      id: 'curd_plain',
      name: 'Curd (Thayir)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 150,
      servingLabel: 'bowl',
      unitGrams: { bowl: 150, kinnam: 150, cup: 150, karandi: 50, spoon: 15 },
      aliases: ['curd', 'thayir', 'thair', 'dahi', 'yogurt', 'yoghurt', 'plain curd', 'home curd'],
      per100g: {
        calories: 62, protein: 3.5, carbs: 4.5, fats: 3.3, fiber: 0,
        calcium_mg: 149, iron_mg: 0.1, potassium_mg: 155, magnesium_mg: 12, zinc_mg: 0.6,
        sodium_mg: 46, vitaminC_mg: 0.8, vitaminB12_mcg: 0.4, vitaminD_mcg: 0.1, folate_mcg: 7
      }
    }),
    createFood({
      id: 'buttermilk_mor',
      name: 'Buttermilk (Mor)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 250,
      servingLabel: 'tumbler',
      unitGrams: { tumbler: 250, glass: 250, cup: 200 },
      aliases: ['buttermilk', 'mor', 'moru', 'neer mor', 'neermor', 'chaas', 'spiced buttermilk', 'sambaram'],
      per100g: {
        calories: 22, protein: 1.2, carbs: 1.8, fats: 1.1, fiber: 0,
        calcium_mg: 48, iron_mg: 0.05, potassium_mg: 62, magnesium_mg: 5, zinc_mg: 0.2,
        sodium_mg: 145, vitaminC_mg: 0.6, vitaminB12_mcg: 0.14, vitaminD_mcg: 0.03, folate_mcg: 3
      }
    }),
    createFood({
      id: 'filter_coffee',
      name: 'Filter Coffee',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 150,
      servingLabel: 'tumbler',
      unitGrams: { tumbler: 150, glass: 150, cup: 150 },
      aliases: ['filter coffee', 'degree coffee', 'kaapi', 'kapi', 'coffee', 'madras coffee', 'kumbakonam coffee', 'milk coffee'],
      per100g: {
        calories: 68, protein: 2.2, carbs: 9.2, fats: 2.3, fiber: 0,
        calcium_mg: 86, iron_mg: 0.1, potassium_mg: 148, magnesium_mg: 11, zinc_mg: 0.25,
        sodium_mg: 32, vitaminC_mg: 0, vitaminB12_mcg: 0.3, vitaminD_mcg: 0.08, folate_mcg: 3
      }
    }),
    createFood({
      id: 'tea',
      name: 'Tea',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 150,
      servingLabel: 'tumbler',
      unitGrams: { tumbler: 150, glass: 150, cup: 150 },
      aliases: ['tea', 'chai', 'milk tea', 'masala tea', 'ginger tea', 'inji tea', 'cutting chai', 'normal tea'],
      per100g: {
        calories: 56, protein: 1.6, carbs: 8.6, fats: 1.6, fiber: 0,
        calcium_mg: 62, iron_mg: 0.1, potassium_mg: 98, magnesium_mg: 8, zinc_mg: 0.2,
        sodium_mg: 24, vitaminC_mg: 0, vitaminB12_mcg: 0.22, vitaminD_mcg: 0.05, folate_mcg: 3
      }
    }),
    createFood({
      id: 'banana',
      name: 'Banana (Vazhaipazham)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 100,
      servingLabel: 'piece',
      unitGrams: { piece: 100, pcs: 100 },
      aliases: ['banana', 'bananas', 'vazhaipazham', 'valaipazham', 'pazham', 'yelakki banana', 'robusta banana', 'poovan pazham', 'rasthali', 'nendran'],
      per100g: {
        calories: 89, protein: 1.1, carbs: 22.8, fats: 0.3, fiber: 2.6,
        calcium_mg: 5, iron_mg: 0.3, potassium_mg: 358, magnesium_mg: 27, zinc_mg: 0.15,
        sodium_mg: 1, vitaminC_mg: 8.7, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 20
      }
    }),

    // Bonus Fitness & Recipe Lab Staples (preserved for backwards compatibility)
    createFood({
      id: 'sathu_maavu_dry',
      name: 'Sathu Maavu (Dry Powder)',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 40,
      servingLabel: 'scoop',
      unitGrams: { spoon: 15, scoop: 40, cup: 100 },
      aliases: ['sathu maavu dry', 'sathu maavu powder', 'dry sathu maavu', 'health mix powder', 'sathumaavu powder'],
      per100g: {
        calories: 378, protein: 14.5, carbs: 66.0, fats: 6.2, fiber: 8.5,
        calcium_mg: 185, iron_mg: 5.8, potassium_mg: 490, magnesium_mg: 142, zinc_mg: 2.6,
        sodium_mg: 28, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 82
      }
    }),
    createFood({
      id: 'ragi_mudde',
      name: 'Ragi Kali / Mudde',
      category: 'Millets, Snacks & Drinks',
      defaultServingGrams: 180,
      servingLabel: 'piece',
      unitGrams: { piece: 180, pcs: 180, bowl: 180 },
      aliases: ['ragi kali', 'ragi mudde', 'kelvaragu kali', 'ragi ball', 'kali', 'mudde'],
      per100g: {
        calories: 122, protein: 2.8, carbs: 25.5, fats: 0.6, fiber: 3.6,
        calcium_mg: 128, iron_mg: 1.6, potassium_mg: 145, magnesium_mg: 52, zinc_mg: 0.85,
        sodium_mg: 12, vitaminC_mg: 0, vitaminB12_mcg: 0, vitaminD_mcg: 0, folate_mcg: 12
      }
    }),
    createFood({
      id: 'whey_protein',
      name: 'Whey Protein Concentrate',
      category: 'Eggs, Meat & Protein',
      defaultServingGrams: 30,
      servingLabel: '1 scoop',
      unitGrams: { scoop: 30, spoon: 15, tbsp: 15 },
      aliases: ['whey', 'whey protein', 'whey protein concentrate', 'whey concentrate', 'protein shake', 'protein scoop', 'protein powder'],
      per100g: {
        calories: 392, protein: 78.0, carbs: 8.5, fats: 5.2, fiber: 1.2,
        calcium_mg: 440, iron_mg: 1.2, potassium_mg: 490, magnesium_mg: 68, zinc_mg: 0.9,
        sodium_mg: 220, vitaminC_mg: 0, vitaminB12_mcg: 2.1, vitaminD_mcg: 0, folate_mcg: 16
      }
    }),

    // =========================================================================
    // A. EVERYDAY ENGLISH, GLOBAL & FITNESS STAPLES (50)
    // =========================================================================
    // --- A1. Fruits (12) ---
    addFood('apple', 'Apple', 'Fruits & Veggies', 180, 'piece', { piece: 180, pcs: 180, cup: 125 },
      ['apple', 'apples', 'red apple', 'green apple', 'shimla apple'],
      [52, 0.3, 13.8, 0.2, 2.4, 6, 0.1, 107, 5, 0.04, 1, 4.6, 0, 0, 3]),
    addFood('orange', 'Orange', 'Fruits & Veggies', 130, 'piece', { piece: 130, pcs: 130, cup: 180 },
      ['orange', 'oranges', 'sathukudi', 'kamala orange', 'mosambi'],
      [47, 0.9, 11.8, 0.1, 2.4, 40, 0.1, 181, 10, 0.07, 0, 53.2, 0, 0, 30]),
    addFood('mango', 'Mango', 'Fruits & Veggies', 150, 'cup', { cup: 150, piece: 200, pcs: 200, bowl: 150 },
      ['mango', 'mangoes', 'mambazham', 'maambazham', 'alphonso mango', 'banganapalli'],
      [60, 0.8, 15.0, 0.4, 1.6, 11, 0.2, 168, 10, 0.09, 1, 36.4, 0, 0, 43]),
    addFood('guava', 'Guava', 'Fruits & Veggies', 100, 'piece', { piece: 100, pcs: 100, cup: 165 },
      ['guava', 'guavas', 'koyya', 'koyyapazham', 'koyya pazham', 'amrood'],
      [68, 2.6, 14.3, 1.0, 5.4, 18, 0.3, 417, 22, 0.23, 2, 228.3, 0, 0, 49]),
    addFood('watermelon', 'Watermelon', 'Fruits & Veggies', 150, 'cup', { cup: 150, bowl: 150, slice: 200, piece: 200 },
      ['watermelon', 'watermelons', 'tharpoosani', 'dharboosani', 'tarbooz'],
      [30, 0.6, 7.6, 0.2, 0.4, 7, 0.2, 112, 10, 0.1, 1, 8.1, 0, 0, 3]),
    addFood('papaya', 'Papaya', 'Fruits & Veggies', 145, 'cup', { cup: 145, bowl: 150, piece: 150 },
      ['papaya', 'papayas', 'pappali', 'pappali pazham', 'papita'],
      [43, 0.5, 10.8, 0.3, 1.7, 20, 0.3, 182, 21, 0.08, 8, 60.9, 0, 0, 37]),
    addFood('pomegranate', 'Pomegranate', 'Fruits & Veggies', 100, 'bowl', { bowl: 100, kinnam: 100, cup: 150, piece: 150 },
      ['pomegranate', 'pomegranates', 'madhulai', 'maadhulai', 'anar'],
      [83, 1.7, 18.7, 1.2, 4.0, 10, 0.3, 236, 12, 0.35, 3, 10.2, 0, 0, 38]),
    addFood('grapes', 'Grapes', 'Fruits & Veggies', 100, 'cup', { cup: 100, bowl: 100, handful: 50 },
      ['grapes', 'grape', 'drakshai', 'thiratchai', 'green grapes', 'black grapes', 'paneer drakshai'],
      [69, 0.7, 18.1, 0.2, 0.9, 10, 0.4, 191, 7, 0.07, 2, 3.2, 0, 0, 2]),
    addFood('pineapple', 'Pineapple', 'Fruits & Veggies', 150, 'cup', { cup: 150, bowl: 150, slice: 85, piece: 85 },
      ['pineapple', 'pineapples', 'annasi', 'annasi pazham'],
      [50, 0.5, 13.1, 0.1, 1.4, 13, 0.3, 109, 12, 0.12, 1, 47.8, 0, 0, 18]),
    addFood('dates', 'Dates', 'Fruits & Veggies', 24, '3 pcs', { piece: 8, pcs: 8, handful: 32 },
      ['dates', 'date', 'perichampazham', 'pericham pazham', 'khajoor', 'khajur', 'medjool dates'],
      [282, 2.5, 75.0, 0.4, 8.0, 39, 1.0, 656, 43, 0.29, 2, 0.4, 0, 0, 19]),
    addFood('raisins', 'Raisins', 'Fruits & Veggies', 30, 'handful', { handful: 30, spoon: 15, tbsp: 15, cup: 145 },
      ['raisins', 'raisin', 'kishmish', 'dry grapes', 'ular thiratchai', 'black raisins'],
      [299, 3.1, 79.2, 0.5, 3.7, 50, 1.9, 749, 32, 0.22, 11, 2.3, 0, 0, 5]),
    addFood('lemon', 'Lemon', 'Fruits & Veggies', 30, 'piece', { piece: 30, pcs: 30, spoon: 15, tbsp: 15 },
      ['lemon', 'lemons', 'lime', 'elumichai', 'elumichampazham', 'nimbu'],
      [29, 1.1, 9.3, 0.3, 2.8, 26, 0.6, 138, 8, 0.06, 2, 53.0, 0, 0, 11]),

    // --- A2. Nuts, Seeds & Spreads (10) ---
    addFood('raw_peanuts', 'Raw Peanuts', 'Nuts, Oils & Pantry', 30, 'handful', { handful: 30, cup: 145, spoon: 15, tbsp: 15 },
      ['raw peanuts', 'raw peanut', 'pachai kadalai', 'raw groundnut', 'raw groundnuts', 'moongfali'],
      [567, 25.8, 16.1, 49.2, 8.5, 92, 4.6, 705, 168, 3.3, 18, 0, 0, 0, 240]),
    addFood('peanut_butter', 'Peanut Butter', 'Nuts, Oils & Pantry', 16, 'tbsp', { tbsp: 16, spoon: 16, tsp: 6 },
      ['peanut butter', 'pb', 'unsweetened peanut butter', 'crunchy peanut butter', 'creamy peanut butter'],
      [588, 25.1, 20.0, 50.4, 6.0, 49, 1.7, 558, 168, 2.5, 17, 0, 0, 0, 87]),
    addFood('almonds', 'Almonds (Badam)', 'Nuts, Oils & Pantry', 28, 'handful', { handful: 28, piece: 1.2, pcs: 1.2, spoon: 14 },
      ['almonds', 'almond', 'badam', 'badams', 'soaked almonds', 'soaked badam'],
      [579, 21.2, 21.6, 49.9, 12.5, 269, 3.7, 733, 270, 3.1, 1, 0, 0, 0, 44]),
    addFood('cashews', 'Cashews (Munthiri)', 'Nuts, Oils & Pantry', 28, 'handful', { handful: 28, piece: 1.8, pcs: 1.8, spoon: 14 },
      ['cashews', 'cashew', 'munthiri', 'mundhiri', 'kaju', 'cashew nuts'],
      [553, 18.2, 30.2, 43.9, 3.3, 37, 6.7, 660, 292, 5.8, 12, 0.5, 0, 0, 25]),
    addFood('walnuts', 'Walnuts', 'Nuts, Oils & Pantry', 28, 'handful', { handful: 28, piece: 4, pcs: 4 },
      ['walnuts', 'walnut', 'akhrot', 'akroot'],
      [654, 15.2, 13.7, 65.2, 6.7, 98, 2.9, 441, 158, 3.1, 2, 1.3, 0, 0, 98]),
    addFood('pistachios', 'Pistachios', 'Nuts, Oils & Pantry', 28, 'handful', { handful: 28, spoon: 14 },
      ['pistachios', 'pistachio', 'pista', 'pistas'],
      [560, 20.2, 27.2, 45.3, 10.6, 105, 3.9, 1025, 121, 2.2, 1, 5.6, 0, 0, 51]),
    addFood('chia_seeds', 'Chia Seeds', 'Nuts, Oils & Pantry', 15, 'tbsp', { tbsp: 15, spoon: 15, tsp: 5 },
      ['chia seeds', 'chia seed', 'chia', 'sabja seeds', 'sabja'],
      [486, 16.5, 42.1, 30.7, 34.4, 631, 7.7, 407, 335, 4.6, 16, 1.6, 0, 0, 49]),
    addFood('flax_seeds', 'Flax Seeds', 'Nuts, Oils & Pantry', 15, 'tbsp', { tbsp: 15, spoon: 15, tsp: 5 },
      ['flax seeds', 'flax seed', 'flaxseed', 'ali vidhai', 'alsi'],
      [534, 18.3, 28.9, 42.2, 27.3, 255, 5.7, 813, 392, 4.3, 30, 0.6, 0, 0, 87]),
    addFood('pumpkin_seeds', 'Pumpkin Seeds', 'Nuts, Oils & Pantry', 30, 'handful', { handful: 30, tbsp: 15, spoon: 15 },
      ['pumpkin seeds', 'pumpkin seed', 'poosani vidhai', 'pepitas'],
      [559, 30.2, 10.7, 49.1, 6.0, 46, 8.8, 809, 592, 7.8, 7, 1.9, 0, 0, 58]),
    addFood('sunflower_seeds', 'Sunflower Seeds', 'Nuts, Oils & Pantry', 30, 'handful', { handful: 30, tbsp: 15, spoon: 15 },
      ['sunflower seeds', 'sunflower seed', 'sooriyakanthi vidhai'],
      [584, 20.8, 20.0, 51.5, 8.6, 78, 5.3, 645, 325, 5.0, 9, 1.4, 0, 0, 227]),

    // --- A3. Sweeteners, Oils & Dairy Basics (11) ---
    addFood('white_sugar', 'White Sugar', 'Nuts, Oils & Pantry', 5, 'tsp', { tsp: 5, tbsp: 15, spoon: 12 },
      ['white sugar', 'sugar', 'sugars', 'cheeni', 'sarkkarai', 'sakkarai', 'table sugar'],
      [387, 0, 100.0, 0, 0, 1, 0.05, 2, 0, 0.01, 1, 0, 0, 0, 0]),
    addFood('brown_sugar', 'Brown Sugar', 'Nuts, Oils & Pantry', 5, 'tsp', { tsp: 5, tbsp: 15, spoon: 12 },
      ['brown sugar', 'nattu sakkarai', 'naatu sakkarai', 'cane sugar', 'karumbu sakkarai'],
      [380, 0.1, 98.1, 0, 0, 83, 0.7, 133, 9, 0.03, 28, 0, 0, 0, 1]),
    addFood('jaggery', 'Jaggery (Vellam)', 'Nuts, Oils & Pantry', 15, 'tbsp', { tbsp: 15, spoon: 15, tsp: 5 },
      ['jaggery', 'vellam', 'karupatti', 'palm jaggery', 'gud', 'gur', 'pana vellam'],
      [383, 0.4, 95.0, 0.1, 0, 80, 2.6, 1050, 70, 0.3, 30, 0, 0, 0, 0]),
    addFood('honey', 'Honey', 'Nuts, Oils & Pantry', 21, 'tbsp', { tbsp: 21, spoon: 21, tsp: 7 },
      ['honey', 'then', 'thaen', 'raw honey', 'shahad'],
      [304, 0.3, 82.4, 0, 0.2, 6, 0.4, 52, 2, 0.22, 4, 0.5, 0, 0, 2]),
    addFood('ghee', 'Ghee', 'Nuts, Oils & Pantry', 5, 'tsp', { tsp: 5, tbsp: 15, spoon: 14 },
      ['ghee', 'cow ghee', 'desi ghee', 'clarified butter', 'nei', 'ney'],
      [900, 0, 0, 99.5, 0, 4, 0, 5, 0, 0.01, 2, 0, 0.01, 1.5, 0]),
    addFood('butter', 'Butter', 'Nuts, Oils & Pantry', 14, 'tbsp', { tbsp: 14, spoon: 14, tsp: 5 },
      ['butter', 'amul butter', 'salted butter', 'unsalted butter', 'vennai', 'makkhan'],
      [717, 0.9, 0.1, 81.1, 0, 24, 0.02, 24, 2, 0.09, 643, 0, 0.17, 1.5, 3]),
    addFood('cooking_oil', 'Cooking Oil / Sunflower Oil', 'Nuts, Oils & Pantry', 14, 'tbsp', { tbsp: 14, spoon: 14, tsp: 5 },
      ['cooking oil', 'sunflower oil', 'vegetable oil', 'refined oil', 'groundnut oil', 'gingelly oil', 'nallennai', 'kadalai ennai', 'oil'],
      [884, 0, 0, 100.0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    addFood('olive_oil', 'Olive Oil', 'Nuts, Oils & Pantry', 14, 'tbsp', { tbsp: 14, spoon: 14, tsp: 5 },
      ['olive oil', 'extra virgin olive oil', 'evoo'],
      [884, 0, 0, 100.0, 0, 1, 0.6, 1, 0, 0, 2, 0, 0, 0, 0]),
    addFood('coconut_oil', 'Coconut Oil', 'Nuts, Oils & Pantry', 14, 'tbsp', { tbsp: 14, spoon: 14, tsp: 5 },
      ['coconut oil', 'thengai ennai', 'thenga ennai', 'virgin coconut oil'],
      [892, 0, 0, 99.1, 0, 1, 0.05, 0, 0, 0.02, 0, 0, 0, 0, 0]),
    addFood('cheddar_cheese', 'Cheddar / Processed Cheese', 'Nuts, Oils & Pantry', 20, 'slice', { slice: 20, piece: 20, pcs: 20, cube: 25 },
      ['cheddar cheese', 'processed cheese', 'cheese slice', 'cheese cube', 'amul cheese', 'cheese', 'mozzarella'],
      [330, 20.5, 2.2, 26.5, 0, 680, 0.4, 95, 26, 2.9, 1080, 0, 0.85, 0.5, 16]),
    addFood('greek_yogurt', 'Greek Yogurt', 'Millets, Snacks & Drinks', 100, 'cup', { cup: 100, bowl: 150, spoon: 15 },
      ['greek yogurt', 'greek yoghurt', 'hung curd', 'epigamia', 'protein yogurt'],
      [73, 10.0, 3.9, 1.9, 0, 115, 0.1, 141, 11, 0.55, 36, 0.8, 0.52, 0.1, 12]),

    // --- A4. Grains, Breads, Veggies & Drinks (17) ---
    addFood('rolled_oats', 'Rolled Oats', 'Global & Cafe', 40, 'cup', { cup: 40, bowl: 50, spoon: 10 },
      ['rolled oats', 'oats', 'oatmeal', 'quaker oats', 'masala oats', 'steel cut oats'],
      [389, 16.9, 66.3, 6.9, 10.6, 54, 4.7, 429, 177, 4.0, 2, 0, 0, 0, 56]),
    addFood('white_bread', 'White Bread', 'Global & Cafe', 30, 'slice', { slice: 30, piece: 30, pcs: 30 },
      ['white bread', 'milk bread', 'bread slice', 'bread', 'bread toast', 'butter toast', 'pav'],
      [265, 8.2, 49.4, 3.2, 2.7, 120, 2.8, 115, 25, 0.75, 490, 0, 0, 0, 42]),
    addFood('brown_bread', 'Brown / Whole Wheat Bread', 'Global & Cafe', 30, 'slice', { slice: 30, piece: 30, pcs: 30 },
      ['brown bread', 'whole wheat bread', 'wheat bread', 'multigrain bread', 'atta bread'],
      [247, 10.6, 43.2, 3.4, 6.8, 107, 2.5, 254, 76, 1.7, 450, 0, 0, 0, 44]),
    addFood('cornflakes', 'Cornflakes', 'Global & Cafe', 30, 'cup', { cup: 30, bowl: 40 },
      ['cornflakes', 'corn flakes', 'kelloggs cornflakes', 'cereal'],
      [357, 7.5, 84.1, 0.4, 3.3, 3, 18.0, 168, 12, 0.3, 729, 15.0, 1.5, 2.0, 220]),
    addFood('pasta_cooked', 'Pasta (Cooked)', 'Global & Cafe', 140, 'cup', { cup: 140, bowl: 180, plate: 220 },
      ['pasta cooked', 'cooked pasta', 'pasta', 'macaroni', 'penne', 'spaghetti', 'white sauce pasta', 'red sauce pasta'],
      [158, 5.8, 30.9, 0.9, 1.8, 7, 1.3, 44, 18, 0.5, 6, 0, 0, 0, 7]),
    addFood('sweet_potato_boiled', 'Sweet Potato (Boiled)', 'Fruits & Veggies', 130, 'piece', { piece: 130, pcs: 130, cup: 150, bowl: 150 },
      ['sweet potato boiled', 'boiled sweet potato', 'sweet potato', 'sweet potatoes', 'sakkaravalli kizhangu', 'sarkkaraivalli', 'shakarkandi'],
      [76, 1.4, 17.7, 0.1, 2.5, 27, 0.7, 230, 18, 0.2, 27, 12.8, 0, 0, 6]),
    addFood('boiled_potato', 'Boiled Potato', 'Fruits & Veggies', 150, 'piece', { piece: 150, pcs: 150, bowl: 150 },
      ['boiled potato', 'potato boiled', 'avicha urulaikizhangu', 'potato', 'potatoes', 'urulaikizhangu', 'aloo'],
      [87, 1.9, 20.1, 0.1, 1.8, 5, 0.3, 379, 22, 0.3, 4, 13.0, 0, 0, 10]),
    addFood('cucumber', 'Cucumber', 'Fruits & Veggies', 100, 'piece', { piece: 100, pcs: 100, cup: 100, bowl: 100 },
      ['cucumber', 'cucumbers', 'vellarikkai', 'vellarikai', 'kheera'],
      [15, 0.7, 3.6, 0.1, 0.5, 16, 0.3, 147, 13, 0.2, 2, 2.8, 0, 0, 7]),
    addFood('carrot', 'Carrot', 'Fruits & Veggies', 60, 'piece', { piece: 60, pcs: 60, cup: 110 },
      ['carrot', 'carrots', 'raw carrot', 'gajar'],
      [41, 0.9, 9.6, 0.2, 2.8, 33, 0.3, 320, 12, 0.24, 69, 5.9, 0, 0, 19]),
    addFood('tomato', 'Tomato', 'Fruits & Veggies', 100, 'piece', { piece: 100, pcs: 100, cup: 150 },
      ['tomato', 'tomatoes', 'raw tomato', 'thakkali', 'tamatar'],
      [18, 0.9, 3.9, 0.2, 1.2, 10, 0.3, 237, 11, 0.17, 5, 13.7, 0, 0, 15]),
    addFood('onion', 'Onion', 'Fruits & Veggies', 100, 'piece', { piece: 100, pcs: 100, cup: 120 },
      ['onion', 'onions', 'vengayam', 'chinna vengayam', 'pyaz'],
      [40, 1.1, 9.3, 0.1, 1.7, 23, 0.2, 146, 10, 0.17, 4, 7.4, 0, 0, 19]),
    addFood('broccoli', 'Broccoli', 'Fruits & Veggies', 100, 'cup', { cup: 100, bowl: 100 },
      ['broccoli', 'steamed broccoli', 'boiled broccoli'],
      [34, 2.8, 6.6, 0.4, 2.6, 47, 0.7, 316, 21, 0.41, 33, 89.2, 0, 0, 63]),
    addFood('dark_chocolate_70', 'Dark Chocolate 70%', 'Biscuits, Snacks & Sweets', 20, '2 squares', { square: 10, piece: 10, pcs: 10 },
      ['dark chocolate', 'dark chocolate 70', 'amul dark chocolate', 'chocolate'],
      [598, 7.8, 45.9, 42.6, 10.9, 73, 11.9, 715, 228, 3.3, 20, 0, 0.28, 0, 11]),
    addFood('black_coffee', 'Black Coffee', 'Global & Cafe', 240, 'cup', { cup: 240, tumbler: 200, glass: 240 },
      ['black coffee', 'americano', 'espresso', 'instant black coffee', 'bru black coffee'],
      [2, 0.1, 0.3, 0, 0, 2, 0.02, 49, 3, 0.02, 2, 0, 0, 0, 2]),
    addFood('green_tea', 'Green Tea', 'Global & Cafe', 240, 'cup', { cup: 240, tumbler: 200, glass: 240 },
      ['green tea', 'lemon green tea', 'herbal tea', 'black tea'],
      [1, 0, 0.2, 0, 0, 0, 0.02, 8, 1, 0.01, 1, 0.3, 0, 0, 0]),
    addFood('tender_coconut_water', 'Tender Coconut Water', 'Millets, Snacks & Drinks', 250, 'glass', { glass: 250, tumbler: 250, cup: 240, piece: 300 },
      ['tender coconut water', 'coconut water', 'elaneer', 'ilaneer', 'nariyal pani', 'tender coconut'],
      [19, 0.7, 3.7, 0.2, 1.1, 24, 0.3, 250, 25, 0.1, 105, 2.4, 0, 0, 3]),
    addFood('soya_milk', 'Soya Milk', 'Millets, Snacks & Drinks', 250, 'glass', { glass: 250, tumbler: 250, cup: 240 },
      ['soya milk', 'soy milk', 'sofit soy milk', 'unsweetened soy milk'],
      [43, 3.3, 3.5, 1.8, 0.6, 123, 0.6, 118, 25, 0.12, 51, 0, 0.85, 1.1, 18]),

    // =========================================================================
    // B. POPULAR INDIAN BISCUITS, MILK VARIETIES & WHEY PROTEIN (16)
    // =========================================================================
    // --- B1. Popular Indian Biscuits (10) ---
    addFood('milk_bikis', 'Milk Bikis (Britannia)', 'Biscuits, Snacks & Sweets', 15, '3 biscuits', { biscuit: 5, piece: 5, pcs: 5, pack: 60 },
      ['milk bikis', 'milk biscuit', 'milkbikis', 'britannia milk bikis', 'milk biscuits'],
      [464, 7.8, 74.5, 15.0, 1.8, 180, 2.5, 145, 24, 0.7, 320, 0, 0.25, 0.8, 16]),
    addFood('nutrichoice', 'NutriChoice Digestive / Oats Biscuit', 'Biscuits, Snacks & Sweets', 20, '2 biscuits', { biscuit: 10, piece: 10, pcs: 10, pack: 100 },
      ['nutrichoice', 'nutri choice', 'digestive biscuit', 'digestive biscuits', 'oats biscuit', 'britannia nutrichoice'],
      [482, 7.5, 67.2, 20.5, 6.2, 42, 2.4, 210, 48, 1.1, 415, 0, 0, 0, 24]),
    addFood('marie_gold', 'Marie Gold Biscuit', 'Biscuits, Snacks & Sweets', 15, '3 biscuits', { biscuit: 5, piece: 5, pcs: 5, pack: 75 },
      ['marie', 'marie gold', 'marie biscuit', 'marie biscuits', 'tea biscuit', 'britannia marie'],
      [442, 7.6, 77.5, 11.4, 2.2, 34, 1.8, 130, 22, 0.6, 360, 0, 0, 0, 14]),
    addFood('parle_g', 'Parle-G Biscuit', 'Biscuits, Snacks & Sweets', 18, '4 biscuits', { biscuit: 4.5, piece: 4.5, pcs: 4.5, pack: 55 },
      ['parle g', 'parleg', 'parle-g', 'glucose biscuit', 'glucose biscuits'],
      [451, 6.7, 78.2, 12.5, 1.5, 28, 1.5, 118, 19, 0.5, 290, 0, 0, 0, 12]),
    addFood('good_day', 'Good Day Butter / Cashew Biscuit', 'Biscuits, Snacks & Sweets', 18, '2 biscuits', { biscuit: 9, piece: 9, pcs: 9, pack: 72 },
      ['good day', 'goodday', 'good day biscuit', 'butter biscuit', 'cashew biscuit', 'good day cashew'],
      [505, 6.8, 66.5, 23.6, 2.0, 32, 1.7, 155, 28, 0.75, 340, 0, 0.05, 0.1, 14]),
    addFood('bourbon', 'Bourbon Cream Biscuit', 'Biscuits, Snacks & Sweets', 20, '2 biscuits', { biscuit: 10, piece: 10, pcs: 10, pack: 60 },
      ['bourbon', 'bourbon biscuit', 'bourbon cream', 'chocolate cream biscuit', 'cream biscuit'],
      [492, 5.4, 71.5, 20.5, 2.4, 30, 2.1, 165, 34, 0.7, 240, 0, 0, 0, 12]),
    addFood('oreo', 'Oreo Biscuit', 'Biscuits, Snacks & Sweets', 20, '2 biscuits', { biscuit: 10, piece: 10, pcs: 10, pack: 50 },
      ['oreo', 'oreos', 'oreo biscuit', 'oreo cookie'],
      [483, 4.9, 71.4, 19.8, 2.6, 26, 3.2, 175, 38, 0.7, 380, 0, 0, 0, 10]),
    addFood('hide_and_seek', 'Hide & Seek Chocolate Chip Biscuit', 'Biscuits, Snacks & Sweets', 16, '3 biscuits', { biscuit: 5.3, piece: 5.3, pcs: 5.3, pack: 100 },
      ['hide and seek', 'hide n seek', 'choco chip biscuit', 'chocolate chip biscuit', 'parle hide and seek'],
      [496, 6.4, 68.5, 22.0, 2.5, 34, 2.2, 172, 36, 0.75, 265, 0, 0.05, 0, 12]),
    addFood('monaco_50_50', '50-50 / Monaco Salted Biscuit', 'Biscuits, Snacks & Sweets', 15, '4 biscuits', { biscuit: 3.8, piece: 3.8, pcs: 3.8, pack: 60 },
      ['monaco 50 50', '50 50 monaco', '50 50', '50-50', 'monaco', 'monaco biscuit', 'salt biscuit', 'salted biscuit', 'maska chaska', 'krackjack'],
      [486, 7.4, 66.2, 21.4, 2.0, 28, 1.6, 125, 22, 0.6, 690, 0, 0, 0, 14]),
    addFood('milk_rusk', 'Rusk / Milk Rusk', 'Biscuits, Snacks & Sweets', 15, '1 piece', { piece: 15, pcs: 15, slice: 15, biscuit: 15 },
      ['rusk', 'milk rusk', 'tea rusk', 'toast rusk', 'suji rusk', 'britannia rusk', 'rusks'],
      [432, 8.6, 74.8, 10.8, 2.8, 46, 1.9, 142, 26, 0.7, 295, 0, 0.05, 0, 18]),

    // --- B2. Milk Varieties & Whey Isolate (5 new + whey_protein & cow_milk intact) ---
    addFood('toned_milk', 'Toned Milk (Aavin Blue / Standard)', 'Millets, Snacks & Drinks', 250, '1 glass', { glass: 250, tumbler: 250, cup: 200 },
      ['toned milk', 'aavin milk', 'aavin blue', 'aavin paal', 'paal', 'milk', 'standard milk'],
      [58, 3.1, 4.7, 3.0, 0, 120, 0.1, 150, 11, 0.4, 44, 0.5, 0.45, 0.15, 5]),
    addFood('full_cream_milk', 'Full Cream Milk (Aavin Orange / Rich)', 'Millets, Snacks & Drinks', 250, '1 glass', { glass: 250, tumbler: 250, cup: 200 },
      ['full cream milk', 'whole milk', 'thick milk', 'aavin orange', 'amul gold', 'full fat milk'],
      [87, 3.2, 4.8, 6.0, 0, 124, 0.1, 148, 11, 0.42, 44, 0.5, 0.45, 0.2, 5]),
    addFood('skim_milk', 'Double Toned / Skim Milk', 'Millets, Snacks & Drinks', 250, '1 glass', { glass: 250, tumbler: 250, cup: 200 },
      ['skim milk', 'skimmed milk', 'double toned milk', 'low fat milk', 'slim milk', 'aavin pink'],
      [44, 3.2, 4.9, 1.5, 0, 122, 0.1, 156, 11, 0.4, 45, 0.5, 0.48, 0.1, 5]),
    addFood('buffalo_milk', 'Buffalo Milk', 'Millets, Snacks & Drinks', 250, '1 glass', { glass: 250, tumbler: 250, cup: 200 },
      ['buffalo milk', 'erumai paal', 'eruma paal'],
      [97, 3.8, 5.2, 6.9, 0, 169, 0.12, 178, 31, 0.45, 52, 2.3, 0.36, 0.25, 6]),
    addFood('whey_isolate', 'Whey Protein Isolate', 'Eggs, Meat & Protein', 30, '1 scoop', { scoop: 30, spoon: 15, tbsp: 15 },
      ['whey isolate', 'iso whey', 'whey protein isolate', 'isolate protein'],
      [372, 86.0, 3.5, 1.4, 0.5, 390, 0.8, 440, 58, 0.7, 195, 0, 2.2, 0, 12]),

    // =========================================================================
    // C. MORE TAMIL NADU & SOUTH INDIAN DISHES (45)
    // =========================================================================
    // --- C1. More Kulambu, Gravies & Side Dishes (14) ---
    addFood('poondu_kulambu', 'Poondu Kulambu (Garlic Gravy)', 'Kulambu & Curries', 120, 'bowl', { bowl: 120, kinnam: 110, cup: 110, karandi: 50 },
      ['poondu kulambu', 'poondu kuzhambu', 'garlic kulambu', 'garlic gravy', 'milagu poondu kulambu'],
      [118, 2.4, 11.2, 7.2, 1.9, 44, 1.4, 245, 24, 0.5, 410, 8.5, 0, 0, 14]),
    addFood('vendakkai_pulikulambu', 'Vendakkai Pulikulambu', 'Kulambu & Curries', 130, 'bowl', { bowl: 130, kinnam: 120, cup: 120, karandi: 50 },
      ['vendakkai pulikulambu', 'vendakkai puli kulambu', 'vendakkai kulambu', 'vendakkai kuzhambu', 'ladies finger kulambu', 'okra tamarind curry'],
      [88, 2.0, 9.2, 4.9, 2.6, 58, 1.2, 228, 34, 0.45, 365, 9.2, 0, 0, 32]),
    addFood('kathirikkai_ennai_kulambu', 'Kathirikkai Ennai Kulambu', 'Kulambu & Curries', 130, 'bowl', { bowl: 130, kinnam: 120, cup: 120, karandi: 50 },
      ['kathirikkai ennai kulambu', 'ennai kathirikkai kulambu', 'ennai kathirikkai', 'ennai kathirikai', 'brinjal kulambu', 'brinjal gravy'],
      [124, 2.1, 9.6, 8.8, 2.8, 34, 1.1, 224, 22, 0.4, 385, 5.2, 0, 0, 20]),
    addFood('pacha_payiru_kulambu', 'Pacha Payiru Kulambu (Green Gram Gravy)', 'Kulambu & Curries', 140, 'bowl', { bowl: 140, kinnam: 130, cup: 130, karandi: 50 },
      ['pacha payiru kulambu', 'pachai payaru kulambu', 'pachai payiru kulambu', 'pacha payaru kuzhambu', 'green gram gravy', 'green gram kulambu', 'moong kulambu'],
      [94, 5.2, 12.8, 2.4, 3.8, 32, 1.7, 255, 42, 0.85, 315, 3.8, 0, 0, 92]),
    addFood('kollu_rasam', 'Kollu Rasam (Horse Gram Rasam)', 'Kulambu & Curries', 130, 'bowl', { bowl: 130, kinnam: 120, cup: 130, tumbler: 150, karandi: 50 },
      ['kollu rasam', 'horse gram rasam', 'horsegram rasam', 'kollu soup', 'ulavacharu'],
      [44, 2.4, 6.4, 0.9, 1.4, 38, 1.3, 145, 22, 0.45, 290, 4.5, 0, 0, 22]),
    addFood('paruppu_urundai_kulambu', 'Paruppu Urundai Kulambu', 'Kulambu & Curries', 150, 'bowl', { bowl: 150, kinnam: 140, cup: 140, karandi: 50 },
      ['paruppu urundai kulambu', 'paruppu urundai kuzhambu', 'paruppu urundai', 'lentil dumpling curry'],
      [126, 6.2, 14.8, 4.6, 3.2, 36, 1.8, 252, 36, 0.9, 365, 4.2, 0, 0, 58]),
    addFood('muttai_kulambu', 'Muttai Kulambu (Egg Curry)', 'Kulambu & Curries', 160, 'bowl', { bowl: 160, kinnam: 150, cup: 150, karandi: 50 },
      ['muttai kulambu', 'muttai kuzhambu', 'egg curry', 'egg gravy', 'muttai gravy', 'egg masala'],
      [142, 7.6, 5.6, 9.8, 1.1, 38, 1.4, 178, 16, 0.75, 375, 4.2, 0.55, 1.1, 28]),
    addFood('prawn_masala', 'Prawn Masala / Eral Thokku', 'Eggs, Meat & Protein', 120, 'bowl', { bowl: 120, kinnam: 110, plate: 150, karandi: 50 },
      ['prawn masala', 'eral thokku', 'eral masala', 'eral varuval', 'prawn fry', 'prawn gravy', 'shrimp masala', 'eral'],
      [144, 16.8, 5.2, 6.2, 0.9, 58, 1.4, 235, 34, 1.3, 445, 4.8, 1.2, 0.2, 18]),
    addFood('crab_gravy', 'Crab Gravy / Nandu Kulambu', 'Eggs, Meat & Protein', 150, 'bowl', { bowl: 150, kinnam: 140, karandi: 50 },
      ['crab gravy', 'nandu kulambu', 'nandu kuzhambu', 'nandu masala', 'nandu rasam', 'crab curry', 'nandu', 'crab'],
      [122, 13.4, 4.8, 5.4, 0.8, 72, 1.1, 248, 36, 2.8, 460, 4.0, 3.6, 0.15, 26]),
    addFood('karuvadu_kulambu', 'Dry Fish Gravy / Karuvadu Kulambu', 'Eggs, Meat & Protein', 120, 'bowl', { bowl: 120, kinnam: 110, karandi: 50 },
      ['karuvadu kulambu', 'karuvadu kuzhambu', 'dry fish gravy', 'dry fish curry', 'karuvadu thokku', 'karuvadu'],
      [158, 17.6, 5.4, 7.2, 1.0, 148, 2.1, 285, 38, 1.5, 920, 3.5, 3.2, 4.2, 14]),
    addFood('vazhaipoo_poriyal', 'Vazhaipoo Vadai / Poriyal (Banana Flower)', 'Poriyal & Sides', 100, 'bowl', { bowl: 100, kinnam: 100, piece: 40, pcs: 40 },
      ['vazhaipoo poriyal', 'vazhaipoo vadai', 'vazhaipoo', 'banana flower poriyal', 'banana flower vadai', 'banana flower'],
      [96, 3.4, 10.8, 4.4, 4.6, 48, 2.2, 340, 38, 0.65, 255, 6.5, 0, 0, 34]),
    addFood('vazhaithandu_kootu', 'Vazhaithandu Kootu (Banana Stem)', 'Poriyal & Sides', 120, 'bowl', { bowl: 120, kinnam: 120, cup: 120, karandi: 50 },
      ['vazhaithandu kootu', 'vazhaithandu poriyal', 'vazhaithandu', 'banana stem kootu', 'banana stem', 'valathandu'],
      [64, 2.8, 8.6, 2.1, 3.2, 34, 1.0, 265, 28, 0.45, 235, 4.2, 0, 0, 28]),
    addFood('beetroot_poriyal', 'Beetroot Poriyal', 'Poriyal & Sides', 100, 'bowl', { bowl: 100, kinnam: 100, cup: 100, karandi: 50 },
      ['beetroot poriyal', 'beetroot fry', 'beetroot thoran', 'beetroot'],
      [84, 2.0, 11.4, 3.6, 3.1, 22, 1.1, 295, 26, 0.4, 245, 5.2, 0, 0, 82]),
    addFood('pavakkai_fry', 'Pavakkai Fry (Bitter Gourd / Pakarkai)', 'Poriyal & Sides', 90, 'bowl', { bowl: 90, kinnam: 90, cup: 90, karandi: 45 },
      ['pavakkai fry', 'pavakkai varuval', 'pavakkai poriyal', 'pakarkai fry', 'pakarkai', 'pavakkai', 'bitter gourd fry', 'karela fry'],
      [118, 2.1, 8.8, 8.4, 3.4, 28, 1.0, 285, 24, 0.65, 290, 42.0, 0, 0, 48]),

    // --- C2. More Tiffin, Rice & Millet Dishes (9 new + ragi_mudde intact) ---
    addFood('kambu_dosa', 'Kambu Dosa', 'Breakfast & Tiffin', 95, 'piece', { piece: 95, pcs: 95 },
      ['kambu dosa', 'kambu thosai', 'kambu dosai', 'bajra dosa', 'pearl millet dosa'],
      [172, 4.9, 28.4, 4.2, 2.9, 28, 2.6, 152, 48, 1.1, 270, 0, 0, 0, 22]),
    addFood('cholam_dosa', 'Cholam Dosa (Jowar)', 'Breakfast & Tiffin', 95, 'piece', { piece: 95, pcs: 95 },
      ['cholam dosa', 'cholam thosai', 'jowar dosa', 'jowar thosai', 'sorghum dosa'],
      [168, 4.6, 28.8, 3.8, 3.0, 24, 1.8, 148, 46, 0.95, 265, 0, 0, 0, 18]),
    addFood('wheat_dosa', 'Wheat Dosa (Godhumai Dosa)', 'Breakfast & Tiffin', 90, 'piece', { piece: 90, pcs: 90 },
      ['wheat dosa', 'wheat thosai', 'godhumai dosa', 'godhumai thosai', 'atta dosa', 'gothumai dosa'],
      [176, 5.2, 29.6, 4.0, 3.6, 26, 1.8, 142, 44, 0.95, 275, 0, 0, 0, 18]),
    addFood('rava_dosa', 'Rava Dosa', 'Breakfast & Tiffin', 105, 'piece', { piece: 105, pcs: 105 },
      ['rava dosa', 'rava thosai', 'rava roast', 'onion rava dosa', 'sooji dosa'],
      [212, 4.4, 30.8, 7.8, 1.5, 22, 1.1, 118, 24, 0.6, 320, 1.5, 0, 0, 18]),
    addFood('egg_dosa', 'Egg Dosa (Muttai Dosa)', 'Breakfast & Tiffin', 140, 'piece', { piece: 140, pcs: 140 },
      ['egg dosa', 'egg thosai', 'muttai dosa', 'muttai thosai', 'mutta dosa', 'egg roast dosa'],
      [194, 7.6, 20.4, 8.8, 1.0, 34, 1.4, 128, 22, 0.85, 315, 0.5, 0.42, 0.8, 28]),
    addFood('kozhukattai', 'Kozhukattai (Steamed Modak)', 'Breakfast & Tiffin', 45, 'piece', { piece: 45, pcs: 45, plate: 135 },
      ['kozhukattai', 'kolukattai', 'pidi kozhukattai', 'poorana kozhukattai', 'modak', 'steamed modak', 'kara kozhukattai'],
      [178, 3.1, 33.4, 3.6, 2.0, 26, 1.2, 145, 22, 0.55, 135, 0, 0, 0, 12]),
    addFood('lemon_sevai', 'Sevai / Lemon Sevai', 'Breakfast & Tiffin', 180, 'bowl', { bowl: 180, kinnam: 160, plate: 220, cup: 160 },
      ['lemon sevai', 'sevai', 'tamarind sevai', 'coconut sevai', 'rice sevai', 'idiyappam sevai'],
      [158, 3.0, 27.6, 3.9, 1.1, 18, 0.8, 92, 18, 0.55, 285, 5.5, 0, 0, 10]),
    addFood('bisibelebath', 'Bisibelebath', 'Rice Dishes', 250, 'bowl', { bowl: 250, kinnam: 220, plate: 300, cup: 200 },
      ['bisibelebath', 'bisibele bath', 'bisi bele bath', 'bisibele', 'bisi bele'],
      [138, 4.3, 21.2, 3.8, 2.6, 32, 1.3, 188, 30, 0.72, 345, 4.8, 0.04, 0.06, 34]),
    addFood('curd_semiya', 'Curd Semiya', 'Breakfast & Tiffin', 200, 'bowl', { bowl: 200, kinnam: 180, cup: 180 },
      ['curd semiya', 'thayir semiya', 'bagala semiya', 'yogurt vermicelli'],
      [124, 3.8, 18.8, 3.6, 1.0, 82, 0.6, 124, 18, 0.55, 245, 1.4, 0.24, 0.05, 12]),

    // --- C3. Tamil Snacks, Bakery & Street Food (12) ---
    addFood('murukku', 'Murukku', 'Biscuits, Snacks & Sweets', 30, 'piece', { piece: 30, pcs: 30, handful: 30 },
      ['murukku', 'muruku', 'thenkuzhal', 'kai murukku', 'butter murukku', 'chakli'],
      [496, 8.6, 58.2, 25.4, 3.4, 42, 2.1, 215, 44, 1.1, 560, 0, 0, 0, 26]),
    addFood('madras_mixture', 'Mixture (Madras Mixture)', 'Biscuits, Snacks & Sweets', 35, 'handful', { handful: 35, bowl: 50, cup: 60 },
      ['madras mixture', 'mixture', 'south indian mixture', 'kara mixture', 'namkeen', 'bombay mixture'],
      [518, 12.2, 48.5, 30.8, 5.2, 48, 3.1, 360, 68, 1.6, 640, 0.5, 0, 0, 62]),
    addFood('ribbon_pakoda', 'Ribbon Pakoda', 'Biscuits, Snacks & Sweets', 35, 'handful', { handful: 35, bowl: 50 },
      ['ribbon pakoda', 'nada pakoda', 'ola pakoda', 'pakoda'],
      [508, 10.4, 53.2, 28.2, 4.6, 38, 2.6, 295, 52, 1.3, 590, 0, 0, 0, 48]),
    addFood('omapodi', 'Omapodi', 'Biscuits, Snacks & Sweets', 30, 'handful', { handful: 30, bowl: 45 },
      ['omapodi', 'sev', 'kara sev', 'plain sev', 'besan sev'],
      [512, 11.2, 52.4, 28.8, 4.8, 40, 2.8, 310, 56, 1.4, 580, 0, 0, 0, 54]),
    addFood('thattai', 'Thattai', 'Biscuits, Snacks & Sweets', 30, '2 pcs', { piece: 15, pcs: 15, handful: 30 },
      ['thattai', 'thattu vadai', 'nippattu', 'chekkalu'],
      [488, 7.8, 58.6, 24.8, 3.2, 36, 1.9, 198, 42, 1.0, 545, 0, 0, 0, 24]),
    addFood('athirasam', 'Athirasam', 'Biscuits, Snacks & Sweets', 45, 'piece', { piece: 45, pcs: 45 },
      ['athirasam', 'adhirasam', 'ariselu', 'kajjaya'],
      [386, 3.2, 62.4, 13.8, 1.2, 34, 1.4, 185, 24, 0.55, 28, 0, 0, 0, 8]),
    addFood('chana_sundal_mix', 'Sundal (White/Black Chana)', 'Biscuits, Snacks & Sweets', 100, 'bowl', { bowl: 100, kinnam: 100, cup: 120 },
      ['white chana sundal', 'black chana sundal', 'kabuli chana sundal', 'beach sundal', 'sundal chana'],
      [168, 8.6, 26.8, 3.1, 7.2, 52, 2.8, 286, 46, 1.45, 210, 1.6, 0, 0, 165]),
    addFood('pani_puri', 'Pani Puri', 'Biscuits, Snacks & Sweets', 150, 'plate', { plate: 150, piece: 25, pcs: 25 },
      ['pani puri', 'panipuri', 'golgappa', 'golgappe', 'puchka'],
      [182, 4.2, 28.6, 5.8, 2.4, 24, 1.4, 188, 26, 0.55, 465, 6.5, 0, 0, 28]),
    addFood('masala_puri', 'Masala Puri', 'Biscuits, Snacks & Sweets', 200, 'plate', { plate: 200, bowl: 200 },
      ['masala puri', 'masala poori', 'chennai masala puri', 'chaat', 'bhel puri'],
      [168, 5.4, 24.2, 5.6, 3.6, 28, 1.6, 235, 32, 0.75, 495, 7.2, 0, 0, 44]),
    addFood('veg_puff', 'Veg Puff', 'Biscuits, Snacks & Sweets', 75, 'piece', { piece: 75, pcs: 75 },
      ['veg puff', 'vegetable puff', 'bakery puff', 'puff', 'puffs', 'veg puffs'],
      [318, 5.8, 34.2, 17.6, 2.2, 24, 1.4, 162, 22, 0.55, 440, 4.2, 0, 0, 18]),
    addFood('egg_puff', 'Egg Puff', 'Biscuits, Snacks & Sweets', 90, 'piece', { piece: 90, pcs: 90 },
      ['egg puff', 'egg puffs', 'muttai puff', 'muttai puffs'],
      [304, 8.4, 28.4, 17.4, 1.6, 34, 1.5, 148, 19, 0.75, 425, 2.0, 0.38, 0.72, 26]),
    addFood('samosa', 'Samosa', 'Biscuits, Snacks & Sweets', 60, 'piece', { piece: 60, pcs: 60, plate: 120 },
      ['samosa', 'samosas', 'onion samosa', 'aloo samosa', 'veg samosa', 'tea shop samosa'],
      [288, 5.4, 34.8, 14.2, 2.6, 22, 1.4, 218, 24, 0.55, 415, 5.5, 0, 0, 22]),

    // --- C4. Tamil Sweets & Traditional Drinks (9) ---
    addFood('payasam', 'Payasam (Semiya/Paruppu)', 'Biscuits, Snacks & Sweets', 150, 'bowl', { bowl: 150, kinnam: 140, cup: 150, glass: 180 },
      ['payasam', 'semiya payasam', 'paruppu payasam', 'pal payasam', 'paal payasam', 'kheer'],
      [158, 3.8, 24.6, 4.9, 0.6, 86, 0.6, 152, 18, 0.45, 48, 0.2, 0.24, 0.08, 10]),
    addFood('kesari', 'Kesari', 'Biscuits, Snacks & Sweets', 100, 'bowl', { bowl: 100, kinnam: 100, scoop: 80, piece: 80 },
      ['kesari', 'rava kesari', 'pineapple kesari', 'sheera', 'sooji halwa'],
      [272, 3.2, 42.8, 9.8, 0.9, 14, 0.7, 72, 14, 0.4, 24, 0.5, 0.02, 0.12, 12]),
    addFood('mysore_pak', 'Mysore Pak', 'Biscuits, Snacks & Sweets', 40, 'piece', { piece: 40, pcs: 40 },
      ['mysore pak', 'mysorepak', 'ghee mysore pak', 'soft mysore pak'],
      [482, 5.8, 54.2, 26.8, 2.4, 22, 1.5, 195, 34, 0.85, 22, 0, 0.02, 0.28, 38]),
    addFood('jangiri', 'Jangiri', 'Biscuits, Snacks & Sweets', 45, 'piece', { piece: 45, pcs: 45 },
      ['jangiri', 'jalebi', 'imarti', 'jilebi'],
      [392, 4.6, 62.5, 13.8, 1.4, 24, 1.2, 128, 24, 0.6, 36, 0, 0, 0, 22]),
    addFood('laddu', 'Laddu', 'Biscuits, Snacks & Sweets', 45, 'piece', { piece: 45, pcs: 45 },
      ['laddu', 'ladoo', 'boondi laddu', 'motichoor laddu', 'rava laddu', 'besan laddu', 'tirupati laddu'],
      [412, 6.2, 58.4, 17.2, 2.2, 28, 1.6, 188, 36, 0.85, 32, 0, 0.02, 0.14, 34]),
    addFood('halwa', 'Halwa (Tirunelveli/Wheat)', 'Biscuits, Snacks & Sweets', 50, 'piece', { piece: 50, pcs: 50, bowl: 100 },
      ['halwa', 'tirunelveli halwa', 'wheat halwa', 'iruttu kadai halwa', 'bombay halwa', 'carrot halwa'],
      [428, 2.4, 58.6, 20.4, 0.8, 18, 0.8, 92, 16, 0.45, 26, 0, 0.02, 0.22, 8]),
    addFood('badam_milk', 'Badam Milk', 'Millets, Snacks & Drinks', 200, 'glass', { glass: 200, tumbler: 200, cup: 200 },
      ['badam milk', 'badam paal', 'almond milk shake', 'chilled badam milk'],
      [96, 3.6, 11.8, 3.9, 0.4, 122, 0.3, 175, 22, 0.5, 44, 0.4, 0.38, 0.1, 8]),
    addFood('rose_milk', 'Rose Milk', 'Millets, Snacks & Drinks', 220, 'glass', { glass: 220, tumbler: 220, cup: 200 },
      ['rose milk', 'rosemilk', 'rose paal'],
      [84, 2.8, 12.2, 2.6, 0, 108, 0.1, 136, 10, 0.35, 42, 0.4, 0.38, 0.08, 4]),
    addFood('nannari_sarbath', 'Nannari Sarbath', 'Millets, Snacks & Drinks', 250, 'glass', { glass: 250, tumbler: 250, cup: 240 },
      ['nannari sarbath', 'nannari', 'sarbath', 'lemon sarbath', 'jigarthanda', 'sharbat'],
      [54, 0.1, 13.4, 0, 0.1, 6, 0.1, 22, 3, 0.04, 14, 4.5, 0, 0, 2]),

    // =========================================================================
    // D. MORE PROTEINS, WESTERN & PANTRY FOODS (34)
    // =========================================================================
    // --- D1. Proteins, Meat & Seafood (9) ---
    addFood('chicken_thigh', 'Chicken Thigh (Cooked)', 'Eggs, Meat & Protein', 100, '100g', { piece: 100, pcs: 100 },
      ['chicken thigh', 'chicken thigh cooked', 'cooked chicken thigh', 'chicken thighs'],
      [209, 26.0, 0, 10.9, 0, 12, 1.3, 242, 24, 2.1, 88, 0, 0.44, 0.2, 7]),
    addFood('chicken_drumstick', 'Chicken Drumstick', 'Eggs, Meat & Protein', 100, 'piece', { piece: 100, pcs: 100 },
      ['chicken drumstick', 'chicken drumsticks', 'chicken leg', 'chicken leg piece', 'tangdi'],
      [192, 27.4, 0, 8.6, 0, 13, 1.2, 248, 24, 2.5, 92, 0, 0.48, 0.18, 8]),
    addFood('tuna_canned', 'Tuna (Canned in Water)', 'Eggs, Meat & Protein', 100, '100g', { cup: 150, bowl: 100 },
      ['tuna', 'canned tuna', 'tuna canned in water', 'tuna fish', 'choora'],
      [116, 25.5, 0, 0.8, 0, 11, 1.5, 237, 27, 0.77, 247, 0, 2.99, 1.7, 4]),
    addFood('salmon_cooked', 'Salmon (Cooked)', 'Eggs, Meat & Protein', 100, '100g', { piece: 120, pcs: 120 },
      ['salmon', 'salmon cooked', 'cooked salmon', 'grilled salmon', 'rawas'],
      [206, 22.1, 0, 12.4, 0, 15, 0.3, 384, 30, 0.43, 61, 3.7, 2.8, 13.1, 34]),
    addFood('prawns_boiled', 'Prawns / Shrimp (Boiled)', 'Eggs, Meat & Protein', 100, '100g', { bowl: 100, cup: 120 },
      ['prawns', 'prawn', 'shrimp', 'shrimps', 'boiled prawns', 'boiled shrimp', 'avicha eral', 'iral'],
      [99, 24.0, 0.2, 0.3, 0, 70, 0.5, 259, 39, 1.64, 111, 0, 1.66, 0.1, 24]),
    addFood('sardine_mathi', 'Sardine (Mathi Fish)', 'Eggs, Meat & Protein', 100, '100g', { piece: 45, pcs: 45 },
      ['sardine', 'sardines', 'mathi', 'mathi fish', 'mathi meen', 'chaala'],
      [208, 24.6, 0, 11.5, 0, 382, 2.9, 397, 39, 1.31, 307, 0, 8.94, 4.8, 10]),
    addFood('mackerel_ayila', 'Mackerel (Ayila Fish)', 'Eggs, Meat & Protein', 100, '100g', { piece: 90, pcs: 90 },
      ['mackerel', 'ayila', 'ayila fish', 'ayila meen', 'bangda', 'kanangkeluthi'],
      [205, 19.3, 0, 13.9, 0, 15, 1.6, 401, 97, 0.94, 83, 0.4, 19.0, 16.1, 2]),
    addFood('tofu', 'Tofu', 'Eggs, Meat & Protein', 100, '100g', { bowl: 100, cup: 125, piece: 50 },
      ['tofu', 'soya paneer', 'soy paneer', 'firm tofu', 'silken tofu'],
      [144, 17.3, 2.8, 8.7, 2.3, 350, 2.7, 237, 58, 1.57, 14, 0.2, 0, 0, 29]),
    addFood('egg_scrambled', 'Egg Scrambled', 'Eggs, Meat & Protein', 100, 'bowl', { bowl: 100, cup: 120 },
      ['egg scrambled', 'scrambled egg', 'scrambled eggs', 'soft scrambled eggs'],
      [149, 10.0, 1.6, 11.0, 0, 66, 1.3, 132, 11, 1.0, 145, 0, 0.76, 1.8, 36]),

    // --- D2. Fast Food, Bakery & Cafe Items (10) ---
    addFood('veg_sandwich', 'Veg Sandwich', 'Global & Cafe', 120, 'piece', { piece: 120, pcs: 120 },
      ['veg sandwich', 'vegetable sandwich', 'grilled veg sandwich', 'club sandwich', 'sandwich'],
      [196, 5.8, 28.4, 6.6, 3.2, 54, 1.6, 178, 28, 0.7, 385, 8.5, 0, 0.08, 34]),
    addFood('cheese_sandwich', 'Cheese Sandwich', 'Global & Cafe', 130, 'piece', { piece: 130, pcs: 130 },
      ['cheese sandwich', 'grilled cheese sandwich', 'veg cheese sandwich', 'cheese toast'],
      [268, 9.6, 26.8, 13.6, 2.2, 195, 1.5, 148, 24, 1.2, 545, 3.5, 0.22, 0.22, 28]),
    addFood('chicken_burger', 'Chicken Burger', 'Global & Cafe', 180, 'piece', { piece: 180, pcs: 180 },
      ['chicken burger', 'zinger burger', 'mcchicken', 'crispy chicken burger', 'burger'],
      [252, 13.6, 24.4, 11.2, 1.8, 68, 1.8, 212, 26, 1.3, 520, 2.5, 0.35, 0.12, 32]),
    addFood('veg_burger', 'Veg Burger', 'Global & Cafe', 150, 'piece', { piece: 150, pcs: 150 },
      ['veg burger', 'aloo tikki burger', 'mcaloo tikki', 'veggie burger'],
      [234, 6.2, 31.8, 9.2, 2.9, 64, 1.6, 205, 28, 0.75, 485, 4.0, 0.05, 0.06, 34]),
    addFood('cheese_pizza_slice', 'Cheese Pizza Slice', 'Global & Cafe', 110, 'slice', { slice: 110, piece: 110, pcs: 110 },
      ['cheese pizza slice', 'cheese pizza', 'pizza slice', 'pizza', 'margherita pizza', 'veg pizza'],
      [266, 11.4, 33.3, 9.7, 2.3, 188, 2.5, 172, 24, 1.34, 598, 1.4, 0.42, 0.2, 48]),
    addFood('french_fries', 'French Fries', 'Global & Cafe', 100, 'medium', { medium: 100, pack: 100, bowl: 100, cup: 80 },
      ['french fries', 'fries', 'potato fries', 'finger chips', 'peri peri fries'],
      [312, 3.4, 41.4, 14.7, 3.8, 18, 0.8, 579, 35, 0.5, 210, 4.7, 0, 0, 30]),
    addFood('maggi_noodles', 'Instant Noodles / Maggi (Cooked)', 'Global & Cafe', 150, 'pack', { pack: 150, bowl: 150, plate: 200 },
      ['maggi', 'maggi noodles', 'instant noodles', 'noodles', 'yippee', 'top ramen', 'veg noodles', 'hakka noodles'],
      [168, 3.9, 25.4, 5.8, 1.4, 18, 1.8, 72, 16, 0.45, 495, 0, 0, 0, 14]),
    addFood('white_cake', 'White Cake / Pastry', 'Global & Cafe', 80, 'slice', { slice: 80, piece: 80, pcs: 80 },
      ['white cake', 'cake', 'pastry', 'birthday cake', 'sponge cake', 'plum cake', 'black forest cake', 'chocolate cake'],
      [348, 4.8, 52.4, 13.6, 0.8, 62, 1.4, 98, 14, 0.45, 290, 0.2, 0.18, 0.35, 18]),
    addFood('vanilla_ice_cream', 'Vanilla Ice Cream', 'Global & Cafe', 65, 'scoop', { scoop: 65, cup: 85, bowl: 100 },
      ['vanilla ice cream', 'ice cream', 'icecream', 'chocolate ice cream', 'kulfi', 'cone ice cream'],
      [207, 3.5, 23.6, 11.0, 0.7, 128, 0.1, 199, 14, 0.69, 80, 0.6, 0.39, 0.2, 5]),
    addFood('donut', 'Donut', 'Global & Cafe', 60, 'piece', { piece: 60, pcs: 60 },
      ['donut', 'donuts', 'doughnut', 'glazed donut', 'chocolate donut'],
      [418, 5.4, 49.8, 22.0, 1.5, 44, 1.9, 118, 22, 0.55, 340, 0, 0.14, 0.2, 28]),

    // --- D3. More Fruits, Veggies & Pantry Basics (15) ---
    addFood('strawberries', 'Strawberries', 'Fruits & Veggies', 100, 'cup', { cup: 100, bowl: 100, piece: 12, pcs: 12 },
      ['strawberries', 'strawberry'],
      [32, 0.7, 7.7, 0.3, 2.0, 16, 0.4, 153, 13, 0.14, 1, 58.8, 0, 0, 24]),
    addFood('kiwi', 'Kiwi', 'Fruits & Veggies', 75, 'piece', { piece: 75, pcs: 75 },
      ['kiwi', 'kiwis', 'kiwi fruit'],
      [61, 1.1, 14.7, 0.5, 3.0, 34, 0.3, 312, 17, 0.14, 3, 92.7, 0, 0, 25]),
    addFood('sapota_chikoo', 'Sapota (Chikoo)', 'Fruits & Veggies', 100, 'piece', { piece: 100, pcs: 100 },
      ['sapota', 'sapotta', 'chikoo', 'chiku', 'sapodilla'],
      [83, 0.4, 20.0, 1.1, 5.3, 21, 0.8, 193, 12, 0.1, 12, 14.7, 0, 0, 14]),
    addFood('custard_apple', 'Custard Apple (Seethapazham)', 'Fruits & Veggies', 100, 'piece', { piece: 100, pcs: 100 },
      ['custard apple', 'seethapazham', 'sithapazham', 'sitaphal', 'sharifa'],
      [94, 2.1, 23.6, 0.3, 4.4, 24, 0.6, 247, 21, 0.1, 9, 36.3, 0, 0, 14]),
    addFood('jackfruit', 'Jackfruit (Palapazham)', 'Fruits & Veggies', 100, 'cup', { cup: 100, piece: 25, pcs: 25, bowl: 100 },
      ['jackfruit', 'palapazham', 'pala pazham', 'kathal'],
      [95, 1.7, 23.2, 0.6, 1.5, 24, 0.2, 448, 29, 0.13, 2, 13.7, 0, 0, 24]),
    addFood('amla_nellikai', 'Amla (Nellikai)', 'Fruits & Veggies', 30, 'piece', { piece: 30, pcs: 30 },
      ['amla', 'nellikai', 'nellikkai', 'indian gooseberry', 'gooseberry', 'periya nellikai'],
      [44, 0.9, 10.2, 0.6, 4.3, 25, 0.3, 198, 10, 0.12, 1, 252.0, 0, 0, 6]),
    addFood('spinach_palak', 'Spinach (Palak)', 'Fruits & Veggies', 100, 'bowl', { bowl: 100, cup: 100 },
      ['spinach', 'palak', 'palak keerai', 'pasalai keerai', 'baby spinach'],
      [23, 2.9, 3.6, 0.4, 2.2, 99, 2.7, 558, 79, 0.53, 79, 28.1, 0, 0, 194]),
    addFood('murungai_keerai', 'Drumstick Leaves (Murungai Keerai)', 'Fruits & Veggies', 100, 'bowl', { bowl: 100, cup: 100 },
      ['murungai keerai', 'drumstick leaves', 'moringa', 'moringa leaves', 'murungai', 'murungai keerai poriyal'],
      [64, 9.4, 8.3, 1.4, 2.0, 185, 4.0, 337, 147, 0.6, 9, 51.7, 0, 0, 40]),
    addFood('green_peas', 'Green Peas (Pattani)', 'Fruits & Veggies', 100, 'cup', { cup: 100, bowl: 100 },
      ['green peas', 'peas', 'pattani', 'pachai pattani', 'matar', 'boiled peas', 'pattani sundal'],
      [81, 5.4, 14.5, 0.4, 5.7, 25, 1.5, 244, 33, 1.24, 5, 40.0, 0, 0, 65]),
    addFood('sweet_corn', 'Sweet Corn (Boiled)', 'Fruits & Veggies', 100, 'cup', { cup: 100, bowl: 100, piece: 120 },
      ['sweet corn', 'sweet corn boiled', 'boiled corn', 'corn', 'makkacholam', 'bhutta', 'masala corn'],
      [96, 3.4, 21.0, 1.5, 2.4, 3, 0.5, 218, 26, 0.62, 1, 5.5, 0, 0, 23]),
    addFood('mushroom', 'Mushroom', 'Fruits & Veggies', 100, 'cup', { cup: 100, bowl: 100 },
      ['mushroom', 'mushrooms', 'kalan', 'kaalan', 'button mushroom', 'mushroom masala', 'mushroom fry'],
      [22, 3.1, 3.3, 0.3, 1.0, 3, 0.5, 318, 9, 0.52, 5, 2.1, 0.04, 0.2, 17]),
    addFood('capsicum', 'Capsicum (Bell Pepper)', 'Fruits & Veggies', 100, 'piece', { piece: 100, pcs: 100, cup: 100 },
      ['capsicum', 'bell pepper', 'kudaimilagai', 'shimla mirch', 'green capsicum', 'red capsicum'],
      [26, 1.0, 6.0, 0.3, 2.1, 7, 0.4, 211, 12, 0.25, 4, 127.7, 0, 0, 46]),
    addFood('soy_sauce', 'Soy Sauce', 'Nuts, Oils & Pantry', 15, 'tbsp', { tbsp: 15, spoon: 15, tsp: 5 },
      ['soy sauce', 'soya sauce', 'dark soy sauce'],
      [53, 8.1, 4.9, 0.6, 0.8, 33, 1.4, 435, 74, 0.87, 5493, 0, 0, 0, 14]),
    addFood('tomato_ketchup', 'Tomato Ketchup', 'Nuts, Oils & Pantry', 15, 'tbsp', { tbsp: 15, spoon: 15, tsp: 5, packet: 10 },
      ['tomato ketchup', 'ketchup', 'tomato sauce', 'sauce'],
      [112, 1.7, 25.8, 0.3, 0.3, 14, 0.4, 315, 13, 0.16, 907, 4.1, 0, 0, 9]),
    addFood('mayonnaise', 'Mayonnaise', 'Nuts, Oils & Pantry', 15, 'tbsp', { tbsp: 15, spoon: 15, tsp: 5 },
      ['mayonnaise', 'mayo', 'veg mayo', 'eggless mayo', 'garlic mayo'],
      [680, 1.0, 1.5, 74.8, 0, 8, 0.2, 20, 1, 0.16, 635, 0, 0.1, 0.3, 6])
  ];

  window.emptyMicros = function () {
    const out = {};
    MICRO_KEYS.forEach((k) => { out[k] = 0; });
    return out;
  };

  window.sumMicros = function (items) {
    const totals = window.emptyMicros();
    (items || []).forEach((item) => {
      const m = item && item.micros;
      if (!m) return;
      MICRO_KEYS.forEach((k) => {
        totals[k] += Number(m[k]) || 0;
      });
    });
    FIDDY_MICRO_META.forEach((meta) => {
      const factor = Math.pow(10, meta.decimals);
      totals[meta.key] = Math.round(totals[meta.key] * factor) / factor;
    });
    return totals;
  };

  /**
   * Scales any food item strictly via value = (per100gValue * totalGrams) / 100
   * Supports optional cookingModifier ('fried' | 'ghee') when applied to non-fried base items.
   */
  window.scaleFoodItem = function (food, totalGrams, options) {
    const g = Math.max(1, Number(totalGrams) || food.defaultServingGrams || food.servingGrams || 100);
    const ratio = g / 100;
    const p = food.per100g;
    const mod = options && options.cookingModifier;

    const basePro = Number(p.protein ?? p.protein_g ?? 0);
    const baseCarbs = Number(p.carbs ?? p.carbs_g ?? 0);
    const baseFats = Number(p.fats ?? p.fat_g ?? 0);
    const baseFiber = Number(p.fiber ?? p.fiber_g ?? 0);

    const extraFatPer100 = mod === 'fried' ? 6.0 : mod === 'ghee' ? 5.0 : 0;
    const extraCalPer100 = extraFatPer100 * 9;

    const micros = {};
    FIDDY_MICRO_META.forEach((meta) => {
      const rawVal = (Number(p[meta.key]) || 0) * ratio;
      const factor = Math.pow(10, meta.decimals);
      micros[meta.key] = Math.round(rawVal * factor) / factor;
    });

    const proteinVal = Math.round(basePro * ratio * 10) / 10;
    const carbsVal = Math.round(baseCarbs * ratio * 10) / 10;
    const fatsVal = Math.round((baseFats + extraFatPer100) * ratio * 10) / 10;
    const fiberVal = Math.round(baseFiber * ratio * 10) / 10;

    return {
      foodId: food.id,
      name: food.name,
      weightGrams: Math.round(g),
      calories: Math.round(((p.calories || 0) + extraCalPer100) * ratio),
      protein: proteinVal,
      carbs: carbsVal,
      fats: fatsVal,
      fiber: fiberVal,
      // Legacy aliases for state.js, mathEngine.js, RecipeLab.js & MealLogger.js
      protein_g: proteinVal,
      carbs_g: carbsVal,
      fat_g: fatsVal,
      fiber_g: fiberVal,
      micros
    };
  };

  // =========================================================================
  // PERSISTENT CUSTOM FOOD MEMORY (`fiddy_custom_foods`) + UNIFIED getAllFoods()
  // =========================================================================
  const CUSTOM_FOODS_KEY = 'fiddy_custom_foods';

  function generateAliasesFromName(name, extraAliases) {
    const clean = String(name || '').trim().toLowerCase();
    const set = new Set();
    if (clean) {
      set.add(clean);
      const stripped = clean.replace(/\(.*?\)/g, ' ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
      if (stripped) set.add(stripped);
      // Singular/plural convenience for multi-char words
      if (stripped.length >= 4 && stripped.endsWith('s') && !stripped.endsWith('ss')) {
        set.add(stripped.slice(0, -1));
      } else if (stripped.length >= 3 && !stripped.endsWith('s')) {
        set.add(stripped + 's');
      }
    }
    if (Array.isArray(extraAliases)) {
      extraAliases.forEach((a) => {
        const s = String(a || '').trim().toLowerCase();
        if (s) set.add(s);
      });
    }
    return Array.from(set);
  }

  function extractServingMeta(servingLabelInput) {
    const label = String(servingLabelInput || '').trim() || '1 serving';
    let grams = 100;
    const weightMatch = label.match(/(\d+(?:\.\d+)?)\s*(g|gm|gms|gram|grams|ml|milliliters?)\b/i);
    if (weightMatch) {
      const parsed = parseFloat(weightMatch[1]);
      if (parsed > 0 && parsed <= 5000) grams = Math.round(parsed);
    }

    const unitGrams = { serving: grams };
    const unitMatch = label.toLowerCase().match(/\b(bowl|kinnam|cup|glass|tumbler|plate|scoop|piece|pcs|slice|biscuit|bar|pack|packet|bottle|can|tbsp|tsp|spoon|handful|square|cube)\b/);
    if (unitMatch) {
      const u = unitMatch[1] === 'packet' ? 'pack' : unitMatch[1] === 'can' ? 'bottle' : unitMatch[1];
      unitGrams[u] = grams;
    } else {
      unitGrams.piece = grams;
    }

    return { label, grams, unitGrams };
  }

  function buildCustomFoodRecord(entry, existingId) {
    const name = String(entry.name || '').trim() || 'Custom Food';
    const cal = Math.max(0, Number(entry.calories) || 0);
    const pro = Math.max(0, Number(entry.protein ?? entry.protein_g ?? 0) || 0);
    const carbs = Math.max(0, Number(entry.carbs ?? entry.carbs_g ?? 0) || 0);
    const fats = Math.max(0, Number(entry.fats ?? entry.fat_g ?? 0) || 0);
    const fiber = Math.max(0, Number(entry.fiber ?? entry.fiber_g ?? 0) || 0);

    const { label, grams, unitGrams } = extractServingMeta(entry.servingLabel);
    const factor = 100 / Math.max(1, grams);
    const round3 = (n) => Math.round(n * 1000) / 1000;

    const pCal = round3(cal * factor);
    const pPro = round3(pro * factor);
    const pCarbs = round3(carbs * factor);
    const pFats = round3(fats * factor);
    const pFiber = round3(fiber * factor);

    const micros = window.emptyMicros();
    return {
      id: existingId || ('custom_' + Date.now() + '_' + Math.floor(Math.random() * 9999)),
      name,
      category: 'Custom',
      isCustom: true,
      aliases: generateAliasesFromName(name, entry.aliases),
      defaultServingGrams: grams,
      servingGrams: grams,
      servingLabel: label,
      unitGrams,
      per100g: {
        calories: pCal,
        protein: pPro,
        carbs: pCarbs,
        fats: pFats,
        fiber: pFiber,
        protein_g: pPro,
        carbs_g: pCarbs,
        fat_g: pFats,
        fiber_g: pFiber,
        ...micros
      },
      createdAt: entry.createdAt || new Date().toISOString()
    };
  }

  function normalizeStoredCustomFood(raw) {
    if (!raw || typeof raw !== 'object' || !raw.name) return null;
    if (raw.per100g && typeof raw.per100g.calories === 'number') {
      const p = raw.per100g;
      const g = Math.max(1, Number(raw.defaultServingGrams || raw.servingGrams) || 100);
      const micros = window.emptyMicros();
      MICRO_KEYS.forEach((k) => { micros[k] = Number(p[k]) || 0; });
      const pPro = Number(p.protein ?? p.protein_g ?? 0) || 0;
      const pCarbs = Number(p.carbs ?? p.carbs_g ?? 0) || 0;
      const pFats = Number(p.fats ?? p.fat_g ?? 0) || 0;
      const pFiber = Number(p.fiber ?? p.fiber_g ?? 0) || 0;
      return {
        id: raw.id || ('custom_' + Date.now() + '_' + Math.floor(Math.random() * 9999)),
        name: String(raw.name).trim(),
        category: 'Custom',
        isCustom: true,
        aliases: generateAliasesFromName(raw.name, raw.aliases),
        defaultServingGrams: g,
        servingGrams: g,
        servingLabel: String(raw.servingLabel || '1 serving').trim() || '1 serving',
        unitGrams: raw.unitGrams && typeof raw.unitGrams === 'object' ? raw.unitGrams : extractServingMeta(raw.servingLabel).unitGrams,
        per100g: {
          calories: Number(p.calories) || 0,
          protein: pPro,
          carbs: pCarbs,
          fats: pFats,
          fiber: pFiber,
          protein_g: pPro,
          carbs_g: pCarbs,
          fat_g: pFats,
          fiber_g: pFiber,
          ...micros
        },
        createdAt: raw.createdAt || new Date().toISOString()
      };
    }
    return buildCustomFoodRecord(raw, raw.id);
  }

  function loadCustomFoods() {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(CUSTOM_FOODS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeStoredCustomFood).filter(Boolean);
    } catch (_) {
      return [];
    }
  }

  function persistCustomFoods(list) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(CUSTOM_FOODS_KEY, JSON.stringify(list));
    } catch (e) {
      console.error('Failed to save fiddy_custom_foods:', e);
    }
  }

  window.FiddyCustomFoods = {
    STORAGE_KEY: CUSTOM_FOODS_KEY,
    getAll: loadCustomFoods,
    save: function (entry) {
      const list = loadCustomFoods();
      const targetName = String(entry.name || '').trim().toLowerCase();
      const existingIdx = list.findIndex((f) => f.name.toLowerCase() === targetName);
      if (existingIdx >= 0) {
        const updated = buildCustomFoodRecord(entry, list[existingIdx].id);
        list[existingIdx] = updated;
        persistCustomFoods(list);
        return updated;
      }
      const created = buildCustomFoodRecord(entry, null);
      list.unshift(created);
      persistCustomFoods(list);
      return created;
    },
    update: function (id, entry) {
      const list = loadCustomFoods();
      const idx = list.findIndex((f) => f.id === id);
      if (idx < 0) return null;
      const updated = buildCustomFoodRecord(entry, id);
      list[idx] = updated;
      persistCustomFoods(list);
      return updated;
    },
    remove: function (id) {
      const list = loadCustomFoods().filter((f) => f.id !== id);
      persistCustomFoods(list);
      return list;
    },
    replaceAll: function (arr) {
      const clean = Array.isArray(arr) ? arr.map(normalizeStoredCustomFood).filter(Boolean) : [];
      persistCustomFoods(clean);
      return clean;
    },
    clear: function () {
      if (typeof localStorage !== 'undefined') {
        try { localStorage.removeItem(CUSTOM_FOODS_KEY); } catch (_) {}
      }
    }
  };

  /**
   * Single unified live food database helper:
   * Merges user's persistent `fiddy_custom_foods` (highest priority) with `js/indianFoods.js`.
   */
  window.getAllFoods = function () {
    const custom = window.FiddyCustomFoods ? window.FiddyCustomFoods.getAll() : [];
    const builtIn = window.FIDDY_INDIAN_FOODS || [];
    return [...custom, ...builtIn];
  };
})();
