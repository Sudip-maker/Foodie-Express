import db from "../database/database.js";

// Get all food products
export function getAllFoods() {
  return db.prepare(`
    SELECT * FROM menu_items
    ORDER BY menu_item_id DESC
  `).all();
}

// Add a new food product
export function addFood(name, description, category, price, image) {
  if (!name || !category || !Number.isFinite(price) || price <= 0) {
    throw new Error("Please enter valid food details.");
  }

  return db.prepare(`
    INSERT INTO menu_items
    (name, description, category, price, image)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, description, category, price, image);
}

// Update an existing food product
export function updateFood(id, name, description, category, price, image) {
  if (!name || !category || !Number.isFinite(price) || price <= 0) {
    throw new Error("Please enter valid food details.");
  }

  return db.prepare(`
    UPDATE menu_items
    SET name = ?, description = ?, category = ?, price = ?, image = ?
    WHERE menu_item_id = ?
  `).run(name, description, category, price, image, id);
}

// Delete a food product
export function deleteFood(id) {
  return db.prepare(`
    DELETE FROM menu_items
    WHERE menu_item_id = ?
  `).run(id);
}

// Change food availability
export function changeFoodAvailability(id, available) {
  return db.prepare(`
    UPDATE menu_items
    SET available = ?
    WHERE menu_item_id = ?
  `).run(available ? 1 : 0, id);
}