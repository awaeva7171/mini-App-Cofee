// ============================================================================
// FAVORITES — the coffees the customer liked, kept on the device.
//
// WHY ids only: the coffee API has no likes route, and a stored coffee would
// go stale (price, stock). The favorites page reloads them by id.
// ============================================================================

import { storage } from '../storage.js';
import { STORAGE_KEYS } from '../constants/index.js';

/** @returns {Array<number>} */
const ids = () => {
  const value = storage.get(STORAGE_KEYS.FAVORITES, []);
  return Array.isArray(value) ? value : [];
};

/** @param {number} id @returns {boolean} */
const has = (id) => ids().indexOf(id) !== -1;

/**
 * Likes or unlikes a coffee.
 * @param {number} id
 * @returns {boolean} true when the coffee is now liked
 */
const toggle = (id) => {
  const list = ids();
  const position = list.indexOf(id);
  if (position === -1) {
    list.push(id);
  } else {
    list.splice(position, 1);
  }
  storage.set(STORAGE_KEYS.FAVORITES, list);
  return position === -1;
};

/** Removes ids that no longer exist in the catalogue. */
const keepOnly = (existingIds) => {
  storage.set(
    STORAGE_KEYS.FAVORITES,
    ids().filter((id) => existingIds.indexOf(id) !== -1)
  );
};

export const favorites = { ids, has, toggle, keepOnly };