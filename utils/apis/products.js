// ============================================================================
// PRODUCTS — the coffees (public routes). Every answer goes through
// CoffeeSchema: pages get `priceText`, numbers and a clean `category`.
// ============================================================================

import { httpClient } from './http.js';
import { withFixture } from './fallback.js';
import { sculpt } from '../json-sculpt/sculpt.js';
import { CoffeeSchema } from '../mappers/coffee.sculpt.js';
import { COFFEES_FIXTURE } from '../fixtures/coffees.js';

const ENDPOINTS = Object.freeze({
  PRODUCTS: '/products',
  BEST_SELLERS: '/products/best-sellers',
});

const listOf = (body) => (Array.isArray(body) ? body : (body && body.data) || []);

/** Drops empty values: { search: '' } is not sent. */
const cleanQuery = (params) => {
  const query = {};
  Object.keys(params || {}).forEach((key) => {
    const value = params[key];
    if (value !== undefined && value !== null && value !== '') query[key] = value;
  });
  return query;
};

const toCoffees = (rawList) => sculpt.data({ data: rawList, to: CoffeeSchema });

/**
 * One page of the catalogue.
 * @param {{page?: number, limit?: number, category?: string, search?: string, sort?: string}} [params]
 * @returns {Promise<{items: Array<Object>, page: number, totalPages: number, total: number}>}
 */
const list = async (params) => {
  const query = cleanQuery(params);
  const raw = await withFixture(
    () => httpClient.get(ENDPOINTS.PRODUCTS, { query }),
    () => {
      const term = (query.search || '').toLowerCase();
      const data = COFFEES_FIXTURE.filter(
        (c) =>
          (!query.category || c.category.slug === query.category) &&
          (!term || c.name.toLowerCase().indexOf(term) !== -1)
      );
      return { data, meta: { page: 1, limit: data.length, total: data.length, totalPages: 1 } };
    }
  );
  const meta = (raw && raw.meta) || {};
  return {
    items: toCoffees(listOf(raw)),
    page: meta.page || 1,
    totalPages: meta.totalPages || 1,
    total: meta.total || 0,
  };
};

/**
 * The best sellers (6 by default).
 * @returns {Promise<Array<Object>>}
 */
const bestSellers = async () => {
  const raw = await withFixture(
    () => httpClient.get(ENDPOINTS.BEST_SELLERS),
    () => COFFEES_FIXTURE.filter((c) => c.salesCount > 0)
  );
  return toCoffees(listOf(raw));
};

/**
 * One coffee. A 404 reaches the caller as an error with `status === 404`.
 * @param {number|string} id
 * @returns {Promise<Object>}
 */
const get = async (id) => {
  const raw = await withFixture(
    () => httpClient.get(ENDPOINTS.PRODUCTS + '/' + encodeURIComponent(id)),
    () => COFFEES_FIXTURE.find((c) => String(c.id) === String(id)) || null
  );
  if (!raw) {
    const error = new Error('Café introuvable');
    error.status = 404;
    throw error;
  }
  return sculpt.data({ data: raw, to: CoffeeSchema });
};

/**
 * Fresh price and stock for the cart and the favorites (ids kept locally).
 * A coffee missing from the answer no longer exists.
 * @param {Array<number>} ids
 * @returns {Promise<Array<Object>>}
 */
const byIds = async (ids) => {
  if (!ids || ids.length === 0) return [];
  const raw = await withFixture(
    () => httpClient.get(ENDPOINTS.PRODUCTS, { query: { ids: ids.join(','), limit: ids.length } }),
    () => ({ data: COFFEES_FIXTURE.filter((c) => ids.indexOf(c.id) !== -1) })
  );
  return toCoffees(listOf(raw));
};

export const productsAPI = { list, bestSellers, get, byIds };