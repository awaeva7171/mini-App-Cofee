// ============================================================================
// CART — the coffee shop cart, kept on the device.
//
// WHY local: the coffee API has no cart route. We store the minimum —
// {productId, quantity, seenPrice} — never the whole coffee: price and stock
// change on the backend, so pages reload fresh coffees by id
// (coffeeAPI.getProductsByIds) and compare with seenPrice (price changed?).
// ============================================================================

import { storage } from '../storage.js';
import { STORAGE_KEYS } from '../constants/index.js';

/** @returns {Array<{productId: number, quantity: number, seenPrice: number}>} */
const lines = () => {
  const value = storage.get(STORAGE_KEYS.CART, []);
  return Array.isArray(value) ? value : [];
};

const save = (next) => storage.set(STORAGE_KEYS.CART, next);

const findLine = (list, productId) => list.find((l) => l.productId === productId) || null;

/**
 * Adds a coffee, never beyond its stock.
 * @param {{id: number, price: number, stock: number}} coffee
 * @param {number} quantity
 */
const add = (coffee, quantity) => {
  const list = lines();
  const line = findLine(list, coffee.id);
  if (line) {
    line.quantity = Math.min(line.quantity + quantity, coffee.stock);
    line.seenPrice = coffee.price;
  } else {
    list.push({
      productId: coffee.id,
      quantity: Math.min(quantity, coffee.stock),
      seenPrice: coffee.price,
    });
  }
  save(list);
};

/** Sets a quantity; 0 or less removes the line. */
const setQuantity = (productId, quantity) => {
  const list = lines();
  if (quantity <= 0) {
    save(list.filter((l) => l.productId !== productId));
    return;
  }
  const line = findLine(list, productId);
  if (line) {
    line.quantity = quantity;
    save(list);
  }
};

const remove = (productId) => setQuantity(productId, 0);

/** The customer saw the new price: it becomes the seen price. */
const acceptPrice = (productId, price) => {
  const list = lines();
  const line = findLine(list, productId);
  if (line) {
    line.seenPrice = price;
    save(list);
  }
};

const clear = () => save([]);

/** @returns {number} total number of items */
const count = () => lines().reduce((total, l) => total + l.quantity, 0);

export const cart = { lines, add, setQuantity, remove, acceptPrice, clear, count };