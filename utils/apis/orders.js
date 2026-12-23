// ============================================================================
// ORDERS — the customer's orders. V2: the customer is the SESSION —
// httpClient sends `Authorization: Bearer <token>`, renews it near expiry and
// replays once after a 401. No X-Msisdn: the backend reads the number from
// the token.
//
// create(): the transactionId is the payment's txnid (nativeService.pay).
// The SAME transactionId + same cart → the SAME order (201, no duplicate);
// another cart or another customer → 409.
// ============================================================================

import { httpClient } from './http.js';
import { withFixture } from './fallback.js';
import { sculpt } from '../json-sculpt/sculpt.js';
import { OrderSchema } from '../mappers/coffee.sculpt.js';
import { ORDERS_FIXTURE } from '../fixtures/coffees.js';

const ENDPOINTS = Object.freeze({
  ORDERS: '/orders',
});

const listOf = (body) => (Array.isArray(body) ? body : (body && body.data) || []);

const toOrder = (raw) => sculpt.data({ data: raw, to: OrderSchema });

/**
 * Creates the PAID order.
 * @param {{transactionId: string, items: Array<{productId: number, quantity: number}>}} order
 * @returns {Promise<Object>}
 */
const create = async ({ transactionId, items }) => {
  const raw = await withFixture(
    () => httpClient.post(ENDPOINTS.ORDERS, { transactionId, items }),
    () => ({ ...ORDERS_FIXTURE[0], id: Date.now(), transactionId })
  );
  return toOrder(raw);
};

/** @returns {Promise<Array<Object>>} the customer's orders */
const list = async () => {
  const raw = await withFixture(
    () => httpClient.get(ENDPOINTS.ORDERS),
    () => ORDERS_FIXTURE
  );
  return sculpt.data({ data: listOf(raw), to: OrderSchema });
};

/**
 * One order. A 404 reaches the caller as an error with `status === 404`.
 * @param {number|string} id
 * @returns {Promise<Object>}
 */
const get = async (id) => {
  const raw = await withFixture(
    () => httpClient.get(ENDPOINTS.ORDERS + '/' + encodeURIComponent(id)),
    () => ORDERS_FIXTURE.find((o) => String(o.id) === String(id)) || ORDERS_FIXTURE[0]
  );
  return toOrder(raw);
};

export const ordersAPI = { create, list, get };