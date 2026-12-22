// ============================================================================
// COFFEE API — the coffee shop backend (V1, public).
//
// WHY a module of its own instead of httpClient: the coffee shop API V1 is
// public — no broker, no token. httpClient awaits auth() (broker session per
// APP_ID) before every call, which this backend neither needs nor knows.
// Orders are identified by the host user's msisdn (X-Msisdn header).
// If the API ever goes behind the broker, ONLY this file changes: pages keep
// calling coffeeAPI.*.
//
// Errors are thrown with `status` (0 = no network) and the API's message;
// the page owns its UI (loading / error / empty).
// ============================================================================

import { createLogger } from '../logger.js';

const log = createLogger('coffee-api');

export const COFFEE_BASE_URL = 'https://coffee-shop-api-ic50.onrender.com/api/v1';
const TIMEOUT_MS = 20000;

const ENDPOINTS = Object.freeze({
  CATEGORIES: '/categories',
  PRODUCTS: '/products',
  BEST_SELLERS: '/products/best-sellers',
  ORDERS: '/orders',
});

// ----------------------------------------------------------------------------
// Transport
// ----------------------------------------------------------------------------

/** { page: 2, search: '' } -> '?page=2' (empty values are dropped) */
const toQuery = (params) => {
  const source = params || {};
  const parts = Object.keys(source)
    .filter((k) => source[k] !== undefined && source[k] !== null && source[k] !== '')
    .map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(source[k]));
  return parts.length ? '?' + parts.join('&') : '';
};

/**
 * One call to the coffee API.
 * @param {string} path
 * @param {{method?: string, query?: Object, data?: Object, msisdn?: string}} [options]
 * @returns {Promise<*>} the response body
 */
const request = (path, options) => {
  const opts = options || {};
  const method = opts.method || 'GET';
  const header = { 'Content-Type': 'application/json' };
  if (opts.msisdn) header['X-Msisdn'] = opts.msisdn;

  return new Promise((resolve, reject) => {
    wx.request({
      url: COFFEE_BASE_URL + path + toQuery(opts.query),
      method,
      data: opts.data,
      header,
      timeout: TIMEOUT_MS,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
          return;
        }
        const body = res.data || {};
        const error = new Error(body.message || 'Le serveur a refusé la demande.');
        error.status = res.statusCode;
        error.code = body.error || null;
        error.details = body.details || null;
        log.warn('refused', method, path, res.statusCode);
        reject(error);
      },
      fail: (err) => {
        const error = new Error('Connexion impossible. Vérifie ta connexion internet.');
        error.status = 0;
        log.warn('unreachable', method, path, err && err.errMsg);
        reject(error);
      },
    });
  });
};

// ----------------------------------------------------------------------------
// Mappers — the wire shape never reaches a page
// ----------------------------------------------------------------------------

const toCategory = (c) => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
});

const toCoffee = (p) => ({
  id: p.id,
  name: p.name,
  slug: p.slug,
  description: p.description || '',
  origin: p.origin || '',
  imageUrl: p.imageUrl || '',
  price: Number(p.price) || 0,
  intensity: Number(p.intensity) || 0,
  stock: Number(p.stock) || 0,
  inStock: Boolean(p.inStock),
  salesCount: Number(p.salesCount) || 0,
  category: p.category ? toCategory(p.category) : null,
});

const toOrder = (o) => ({
  id: o.id,
  status: o.status,
  total: Number(o.total) || 0,
  transactionId: o.transactionId,
  paidAt: o.paidAt || o.createdAt,
  createdAt: o.createdAt,
  items: (o.items || []).map((i) => ({
    productId: i.productId,
    name: i.productName,
    imageUrl: i.imageUrl || '',
    unitPrice: Number(i.unitPrice) || 0,
    quantity: Number(i.quantity) || 0,
    lineTotal: Number(i.lineTotal) || 0,
  })),
});

const listOf = (body) => (Array.isArray(body) ? body : (body && body.data) || []);

// ----------------------------------------------------------------------------
// Endpoints
// ----------------------------------------------------------------------------

/** @returns {Promise<Array<Object>>} the coffee types */
const listCategories = async () => listOf(await request(ENDPOINTS.CATEGORIES)).map(toCategory);

/**
 * One page of the catalogue.
 * @param {{page?: number, limit?: number, category?: string, search?: string, sort?: string}} [params]
 * @returns {Promise<{items: Array<Object>, page: number, totalPages: number, total: number}>}
 */
const listProducts = async (params) => {
  const body = await request(ENDPOINTS.PRODUCTS, { query: params });
  const meta = (body && body.meta) || {};
  return {
    items: listOf(body).map(toCoffee),
    page: meta.page || 1,
    totalPages: meta.totalPages || 1,
    total: meta.total || 0,
  };
};

/** @returns {Promise<Array<Object>>} the best sellers (6 by default) */
const bestSellers = async () => listOf(await request(ENDPOINTS.BEST_SELLERS)).map(toCoffee);

/** @param {number|string} id @returns {Promise<Object>} one coffee (404 -> error.status 404) */
const getProduct = async (id) =>
  toCoffee(await request(ENDPOINTS.PRODUCTS + '/' + encodeURIComponent(id)));

/**
 * Fresh price and stock for a list of ids (cart, favorites).
 * @param {Array<number>} ids
 * @returns {Promise<Array<Object>>}
 */
const getProductsByIds = async (ids) => {
  if (!ids || ids.length === 0) return [];
  const body = await request(ENDPOINTS.PRODUCTS, {
    query: { ids: ids.join(','), limit: ids.length },
  });
  return listOf(body).map(toCoffee);
};

/**
 * Creates a PAID order. Same transactionId again -> the existing order (no duplicate).
 * @param {{msisdn: string, transactionId: string, items: Array<{productId: number, quantity: number}>}} order
 * @returns {Promise<Object>}
 */
const createOrder = async ({ msisdn, transactionId, items }) =>
  toOrder(
    await request(ENDPOINTS.ORDERS, { method: 'POST', msisdn, data: { transactionId, items } })
  );

/** @param {string} msisdn @returns {Promise<Array<Object>>} the user's orders */
const listOrders = async (msisdn) =>
  listOf(await request(ENDPOINTS.ORDERS, { msisdn })).map(toOrder);

/** @param {string} msisdn @param {number|string} id @returns {Promise<Object>} */
const getOrder = async (msisdn, id) =>
  toOrder(await request(ENDPOINTS.ORDERS + '/' + encodeURIComponent(id), { msisdn }));

export const coffeeAPI = {
  listCategories,
  listProducts,
  bestSellers,
  getProduct,
  getProductsByIds,
  createOrder,
  listOrders,
  getOrder,
};