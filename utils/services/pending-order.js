// ============================================================================
// PENDING ORDER — the one coffee order between « Payer » and « confirmed ».
//
// Written BEFORE the debit (docs/17-money-path.md, invariant 2) and removed
// ONLY once the coffee API has created the order. If the app dies or the
// network drops in between, the record is still here on the next visit:
//   phase 'paying' → we never got the payment's answer: UNCERTAIN, the
//                    customer may have been debited — NEVER offer to pay again
//   phase 'paid'   → debited (txnid known), order not confirmed yet: send it
//                    again with the SAME txnid — the API answers the existing
//                    order instead of creating a second one (idempotency)
// V2: no number is stored — the customer is the session.
// ============================================================================

import { storage } from '../storage.js';
import { STORAGE_KEYS } from '../constants/index.js';

const KEY = STORAGE_KEYS.PENDING_ORDER;

/** @returns {Object|null} the pending order, if any */
const get = () => storage.get(KEY, null);

/**
 * Records the order BEFORE paying.
 * @param {{orderId: string, items: Array<{productId: number, quantity: number}>, amount: number}} order
 * @returns {Object} the record
 */
const start = ({ orderId, items, amount }) => {
  const record = { orderId, items, amount, phase: 'paying', txnid: null, createdAt: Date.now() };
  storage.set(KEY, record);
  return record;
};

/**
 * The debit went through: keep its transaction id.
 * @param {string} txnid
 * @returns {Object|null}
 */
const markPaid = (txnid) => {
  const record = get();
  if (!record) return null;
  record.phase = 'paid';
  record.txnid = txnid;
  storage.set(KEY, record);
  return record;
};

/** The order is confirmed (or definitely not paid): forget it. */
const clear = () => storage.remove(KEY);

export const pendingOrder = { get, start, markPaid, clear };