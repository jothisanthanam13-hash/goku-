/**
 * FIDDY Indian-First Nutrition Database
 * Values calibrated against ICMR-NIN Indian Food Composition Tables & USDA standards.
 * Each item stores per100g macros + standard household serving weight.
 */
window.FIDDY_INDIAN_FOODS = [
  // South Indian Breakfast & Tiffin
  {
    id: 'idli',
    name: 'Idli (Steamed)',
    category: 'South Indian',
    servingLabel: '1 piece',
    servingGrams: 40,
    per100g: { calories: 146, protein_g: 4.5, carbs_g: 30.2, fat_g: 0.4, fiber_g: 1.5 }
  },
  {
    id: 'plain_dosa',
    name: 'Plain Dosa',
    category: 'South Indian',
    servingLabel: '1 medium dosa',
    servingGrams: 80,
    per100g: { calories: 168, protein_g: 3.9, carbs_g: 29.0, fat_g: 3.7, fiber_g: 1.4 }
  },
  {
    id: 'masala_dosa',
    name: 'Masala Dosa',
    category: 'South Indian',
    servingLabel: '1 dosa',
    servingGrams: 160,
    per100g: { calories: 185, protein_g: 3.8, carbs_g: 28.5, fat_g: 6.2, fiber_g: 2.2 }
  },
  {
    id: 'ven_pongal',
    name: 'Ven Pongal (Ghee)',
    category: 'South Indian',
    servingLabel: '1 bowl',
    servingGrams: 200,
    per100g: { calories: 158, protein_g: 4.2, carbs_g: 24.5, fat_g: 4.8, fiber_g: 1.8 }
  },
  {
    id: 'sambar_sadam',
    name: 'Sambar Sadam (Bisibele)',
    category: 'South Indian',
    servingLabel: '1 bowl',
    servingGrams: 250,
    per100g: { calories: 132, protein_g: 4.1, carbs_g: 22.8, fat_g: 2.6, fiber_g: 2.8 }
  },
  {
    id: 'puli_sadam',
    name: 'Puli Sadam (Tamarind Rice)',
    category: 'South Indian',
    servingLabel: '1 bowl',
    servingGrams: 200,
    per100g: { calories: 174, protein_g: 3.2, carbs_g: 30.5, fat_g: 4.4, fiber_g: 1.6 }
  },
  {
    id: 'curd_rice',
    name: 'Curd Rice (Thayir Sadam)',
    category: 'South Indian',
    servingLabel: '1 bowl',
    servingGrams: 220,
    per100g: { calories: 118, protein_g: 3.4, carbs_g: 20.0, fat_g: 2.5, fiber_g: 0.6 }
  },
  {
    id: 'sambar',
    name: 'Sambar (Lentil Stew)',
    category: 'South Indian',
    servingLabel: '1 katori',
    servingGrams: 150,
    per100g: { calories: 64, protein_g: 3.1, carbs_g: 9.8, fat_g: 1.4, fiber_g: 2.6 }
  },
  {
    id: 'coconut_chutney',
    name: 'Coconut Chutney',
    category: 'South Indian',
    servingLabel: '2 tbsp',
    servingGrams: 30,
    per100g: { calories: 215, protein_g: 3.6, carbs_g: 10.5, fat_g: 18.2, fiber_g: 4.5 }
  },
  {
    id: 'rava_upma',
    name: 'Rava Upma',
    category: 'South Indian',
    servingLabel: '1 bowl',
    servingGrams: 180,
    per100g: { calories: 142, protein_g: 3.5, carbs_g: 23.4, fat_g: 3.8, fiber_g: 2.0 }
  },

  // Millets & Traditional Health Drinks
  {
    id: 'ragi_koozh',
    name: 'Ragi / Kelvaragu Koozh',
    category: 'Millets',
    servingLabel: '1 glass (250ml)',
    servingGrams: 250,
    per100g: { calories: 62, protein_g: 1.6, carbs_g: 13.0, fat_g: 0.4, fiber_g: 2.1 }
  },
  {
    id: 'ragi_mudde',
    name: 'Ragi Kali / Mudde',
    category: 'Millets',
    servingLabel: '1 medium ball',
    servingGrams: 150,
    per100g: { calories: 128, protein_g: 2.9, carbs_g: 27.5, fat_g: 0.6, fiber_g: 4.2 }
  },
  {
    id: 'kambu_koozh',
    name: 'Kambu (Pearl Millet) Koozh',
    category: 'Millets',
    servingLabel: '1 glass (250ml)',
    servingGrams: 250,
    per100g: { calories: 68, protein_g: 2.2, carbs_g: 12.8, fat_g: 1.0, fiber_g: 2.0 }
  },
  {
    id: 'sathu_maavu',
    name: 'Sathu Maavu (Health Mix)',
    category: 'Millets',
    servingLabel: '1 glass (30g mix + milk)',
    servingGrams: 250,
    per100g: { calories: 92, protein_g: 4.2, carbs_g: 14.5, fat_g: 1.9, fiber_g: 1.8 }
  },
  {
    id: 'sathu_maavu_dry',
    name: 'Sathu Maavu Powder (Dry)',
    category: 'Millets',
    servingLabel: '2 tbsp',
    servingGrams: 30,
    per100g: { calories: 368, protein_g: 13.5, carbs_g: 68.0, fat_g: 4.6, fiber_g: 8.5 }
  },

  // High-Protein Staples
  {
    id: 'boiled_egg',
    name: 'Boiled Egg (Whole)',
    category: 'Protein',
    servingLabel: '1 large egg',
    servingGrams: 50,
    per100g: { calories: 155, protein_g: 12.6, carbs_g: 1.1, fat_g: 10.6, fiber_g: 0.0 }
  },
  {
    id: 'egg_white',
    name: 'Boiled Egg White',
    category: 'Protein',
    servingLabel: '1 egg white',
    servingGrams: 33,
    per100g: { calories: 52, protein_g: 10.9, carbs_g: 0.7, fat_g: 0.2, fiber_g: 0.0 }
  },
  {
    id: 'chicken_breast',
    name: 'Chicken Breast (Cooked)',
    category: 'Protein',
    servingLabel: '100g portion',
    servingGrams: 100,
    per100g: { calories: 165, protein_g: 31.0, carbs_g: 0.0, fat_g: 3.6, fiber_g: 0.0 }
  },
  {
    id: 'paneer',
    name: 'Paneer (Fresh Cottage Cheese)',
    category: 'Protein',
    servingLabel: '100g cubes',
    servingGrams: 100,
    per100g: { calories: 265, protein_g: 18.3, carbs_g: 3.4, fat_g: 20.8, fiber_g: 0.0 }
  },
  {
    id: 'kondakadalai',
    name: 'Chickpeas / Kondakadalai (Boiled)',
    category: 'Protein',
    servingLabel: '1 bowl',
    servingGrams: 100,
    per100g: { calories: 164, protein_g: 8.9, carbs_g: 27.4, fat_g: 2.6, fiber_g: 7.6 }
  },
  {
    id: 'moong_sundal',
    name: 'Pachai Payaru / Green Moong Sundal',
    category: 'Protein',
    servingLabel: '1 bowl',
    servingGrams: 100,
    per100g: { calories: 118, protein_g: 7.6, carbs_g: 19.5, fat_g: 1.2, fiber_g: 6.4 }
  },
  {
    id: 'whey_protein',
    name: 'Whey Protein Isolate',
    category: 'Protein',
    servingLabel: '1 scoop',
    servingGrams: 30,
    per100g: { calories: 380, protein_g: 83.3, carbs_g: 5.0, fat_g: 2.5, fiber_g: 0.0 }
  },

  // Dairy, Nuts & Everyday Staples
  {
    id: 'milk_toned',
    name: 'Milk (Toned / 3% Fat)',
    category: 'Dairy & Nuts',
    servingLabel: '1 glass (250ml)',
    servingGrams: 250,
    per100g: { calories: 58, protein_g: 3.1, carbs_g: 4.8, fat_g: 3.0, fiber_g: 0.0 }
  },
  {
    id: 'curd_plain',
    name: 'Curd / Dahi (Homemade)',
    category: 'Dairy & Nuts',
    servingLabel: '1 katori',
    servingGrams: 150,
    per100g: { calories: 62, protein_g: 3.5, carbs_g: 4.7, fat_g: 3.2, fiber_g: 0.0 }
  },
  {
    id: 'roasted_peanuts',
    name: 'Roasted Peanuts (Verkadalai)',
    category: 'Dairy & Nuts',
    servingLabel: '1 handful',
    servingGrams: 30,
    per100g: { calories: 585, protein_g: 25.8, carbs_g: 16.1, fat_g: 49.2, fiber_g: 8.5 }
  },
  {
    id: 'chapati',
    name: 'Chapati / Whole Wheat Roti',
    category: 'Everyday',
    servingLabel: '1 medium roti',
    servingGrams: 40,
    per100g: { calories: 265, protein_g: 8.8, carbs_g: 52.0, fat_g: 2.4, fiber_g: 6.5 }
  },
  {
    id: 'steamed_rice',
    name: 'Steamed White Rice (Ponni)',
    category: 'Everyday',
    servingLabel: '1 bowl cooked',
    servingGrams: 180,
    per100g: { calories: 130, protein_g: 2.7, carbs_g: 28.2, fat_g: 0.3, fiber_g: 0.4 }
  },
  {
    id: 'dal_tadka',
    name: 'Dal Tadka (Toor Dal)',
    category: 'Everyday',
    servingLabel: '1 katori',
    servingGrams: 150,
    per100g: { calories: 104, protein_g: 5.4, carbs_g: 14.2, fat_g: 2.8, fiber_g: 3.6 }
  },
  {
    id: 'banana',
    name: 'Banana (Robusta / Yelakki)',
    category: 'Everyday',
    servingLabel: '1 medium',
    servingGrams: 100,
    per100g: { calories: 89, protein_g: 1.1, carbs_g: 22.8, fat_g: 0.3, fiber_g: 2.6 }
  }
];

window.scaleFoodItem = function(food, grams) {
  const ratio = Math.max(0, Number(grams) || 0) / 100;
  return {
    name: food.name,
    weightGrams: Math.round(grams),
    calories: Math.round(food.per100g.calories * ratio),
    protein_g: Math.round(food.per100g.protein_g * ratio * 10) / 10,
    carbs_g: Math.round(food.per100g.carbs_g * ratio * 10) / 10,
    fat_g: Math.round(food.per100g.fat_g * ratio * 10) / 10,
    fiber_g: Math.round(food.per100g.fiber_g * ratio * 10) / 10
  };
};
