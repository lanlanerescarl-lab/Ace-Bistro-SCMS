// Mock dataset: menu items (Filipino dishes, sides, desserts, beverages) and ingredient recipes.
// Imports: none.
// Exports: menuItems, recipes.

export const menuItems = [
  { item_id: 1, name: 'Chicken Adobo', category: 'Main Dish', price: 85, availability: 'Available' },
  { item_id: 2, name: 'Sinigang na Baboy', category: 'Main Dish', price: 95, availability: 'Available' },
  { item_id: 3, name: 'Pork Sisig', category: 'Main Dish', price: 90, availability: 'Available' },
  { item_id: 4, name: 'Garlic Rice', category: 'Side & Rice', price: 30, availability: 'Available' },
  { item_id: 5, name: 'Fish Escabeche', category: 'Seafood', price: 92, availability: 'Available' },
  { item_id: 6, name: 'Pancit Canton', category: 'Noodles', price: 85, availability: 'Available' },
  { item_id: 7, name: 'Lumpiang Shanghai', category: 'Appetizer', price: 75, availability: 'Available' },
  { item_id: 8, name: 'Beef Nilaga', category: 'Main Dish', price: 115, availability: 'Available' },
  { item_id: 9, name: 'Daing na Bangus', category: 'Seafood', price: 95, availability: 'Available' },
  { item_id: 10, name: 'Halo-Halo Regular', category: 'Dessert', price: 65, availability: 'Available' },
  { item_id: 11, name: 'Calamansi Juice', category: 'Beverage', price: 45, availability: 'Available' },
  { item_id: 12, name: 'Crispy Kare-Kare', category: 'Main Dish', price: 120, availability: 'Unavailable' }
];

export const recipes = [
  { recipe_id: 1, item_id: 1, ingredient_id: 1, quantity_used: 0.18, unit: 'kg' },
  { recipe_id: 2, item_id: 1, ingredient_id: 18, quantity_used: 0.03, unit: 'L' },
  { recipe_id: 3, item_id: 1, ingredient_id: 19, quantity_used: 0.02, unit: 'L' },
  { recipe_id: 4, item_id: 1, ingredient_id: 10, quantity_used: 0.01, unit: 'kg' },

  { recipe_id: 5, item_id: 2, ingredient_id: 5, quantity_used: 0.16, unit: 'kg' },
  { recipe_id: 6, item_id: 2, ingredient_id: 6, quantity_used: 0.05, unit: 'kg' },
  { recipe_id: 7, item_id: 2, ingredient_id: 23, quantity_used: 0.02, unit: 'kg' },
  { recipe_id: 8, item_id: 2, ingredient_id: 24, quantity_used: 0.04, unit: 'kg' },

  { recipe_id: 9, item_id: 3, ingredient_id: 12, quantity_used: 0.16, unit: 'kg' },
  { recipe_id: 10, item_id: 3, ingredient_id: 9, quantity_used: 0.04, unit: 'kg' },
  { recipe_id: 11, item_id: 3, ingredient_id: 4, quantity_used: 0.03, unit: 'tray' },
  { recipe_id: 12, item_id: 3, ingredient_id: 22, quantity_used: 0.02, unit: 'kg' },

  { recipe_id: 13, item_id: 4, ingredient_id: 2, quantity_used: 0.12, unit: 'kg' },
  { recipe_id: 14, item_id: 4, ingredient_id: 10, quantity_used: 0.01, unit: 'kg' },
  { recipe_id: 15, item_id: 4, ingredient_id: 3, quantity_used: 0.01, unit: 'L' },

  { recipe_id: 16, item_id: 5, ingredient_id: 16, quantity_used: 0.22, unit: 'kg' },
  { recipe_id: 17, item_id: 5, ingredient_id: 19, quantity_used: 0.02, unit: 'L' },
  { recipe_id: 18, item_id: 5, ingredient_id: 28, quantity_used: 0.03, unit: 'kg' },

  { recipe_id: 19, item_id: 6, ingredient_id: 29, quantity_used: 0.12, unit: 'kg' },
  { recipe_id: 20, item_id: 6, ingredient_id: 11, quantity_used: 0.06, unit: 'kg' },
  { recipe_id: 21, item_id: 6, ingredient_id: 26, quantity_used: 0.05, unit: 'kg' },

  { recipe_id: 22, item_id: 7, ingredient_id: 14, quantity_used: 0.14, unit: 'kg' },
  { recipe_id: 23, item_id: 7, ingredient_id: 28, quantity_used: 0.03, unit: 'kg' },
  { recipe_id: 24, item_id: 7, ingredient_id: 3, quantity_used: 0.03, unit: 'L' },

  { recipe_id: 25, item_id: 8, ingredient_id: 13, quantity_used: 0.18, unit: 'kg' },
  { recipe_id: 26, item_id: 8, ingredient_id: 27, quantity_used: 0.06, unit: 'kg' },
  { recipe_id: 27, item_id: 8, ingredient_id: 26, quantity_used: 0.05, unit: 'kg' },

  { recipe_id: 28, item_id: 9, ingredient_id: 15, quantity_used: 0.2, unit: 'kg' },
  { recipe_id: 29, item_id: 9, ingredient_id: 19, quantity_used: 0.03, unit: 'L' },

  { recipe_id: 30, item_id: 10, ingredient_id: 8, quantity_used: 0.06, unit: 'L' },
  { recipe_id: 31, item_id: 10, ingredient_id: 31, quantity_used: 0.03, unit: 'kg' },

  { recipe_id: 32, item_id: 11, ingredient_id: 22, quantity_used: 0.05, unit: 'kg' },
  { recipe_id: 33, item_id: 11, ingredient_id: 31, quantity_used: 0.02, unit: 'kg' },

  { recipe_id: 34, item_id: 12, ingredient_id: 5, quantity_used: 0.2, unit: 'kg' },
  { recipe_id: 35, item_id: 12, ingredient_id: 25, quantity_used: 0.06, unit: 'kg' }
];
