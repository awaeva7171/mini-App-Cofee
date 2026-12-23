// ============================================================================
// COFFEE SHOP SCHEMAS — the coffee API's wire shape → the app's models.
//
// The pages never see the wire: every API module runs its response through
// one of these schemas. Display formatting of what the API sends (prices,
// dates, status labels) is done HERE, once, with the boilerplate formatters
// (never Intl). Amounts the page computes itself (a cart total) are
// formatted by the page with the same formatter.
// ============================================================================

import { formatXOF, formatCardDate, formatLongDate, formatTime } from '../formatters/index.js';

/** API order status → what the customer reads. Unknown codes pass through. */
const STATUS_LABELS = Object.freeze({ PAID: 'Payée' });

const toNumber = (value) => Number(value) || 0;

/** A coffee type. Wire: { id, name, slug, productCount? } */
export const CategorySchema = {
  id: '@link.id',
  name: '@link.name',
  slug: '@link.slug',
};

/**
 * A coffee. Wire: { id, name, slug, description, origin, imageUrl, price,
 * intensity, stock, inStock, salesCount, category: { id, name, slug } }
 */
export const CoffeeSchema = {
  id: (d) => toNumber(d.id),
  name: '@link.name',
  slug: '@link.slug',
  description: (d) => d.description || '',
  origin: (d) => d.origin || '',
  imageUrl: (d) => d.imageUrl || '',
  price: (d) => toNumber(d.price),
  intensity: (d) => toNumber(d.intensity),
  stock: (d) => toNumber(d.stock),
  inStock: (d) => Boolean(d.inStock),
  salesCount: (d) => toNumber(d.salesCount),
  category: (d) =>
    d.category ? { id: d.category.id, name: d.category.name, slug: d.category.slug } : null,
  /** « 2 500 F » */
  priceText: (d) => formatXOF(toNumber(d.price)),
};

/**
 * An order. Wire: { id, status, total, transactionId, paidAt, createdAt,
 * items: [{ productId, productName, imageUrl, unitPrice, quantity, lineTotal }] }
 * Prices come from the ORDER, never from the catalogue: what was paid.
 */
export const OrderSchema = {
  id: '@link.id',
  status: '@link.status',
  statusText: (d) => STATUS_LABELS[d.status] || d.status,
  total: (d) => toNumber(d.total),
  totalText: (d) => formatXOF(toNumber(d.total)),
  transactionId: '@link.transactionId',
  createdAt: '@link.createdAt',
  /** « Lun. 21 déc. · 18:57 » for the history list */
  dateText: (d) => formatCardDate(d.createdAt),
  /** « 21 décembre 2026 à 18:57 » for the detail */
  paidText: (d) => formatLongDate(d.paidAt || d.createdAt) + ' à ' + formatTime(d.paidAt || d.createdAt),
  itemsCount: (d) => (d.items || []).reduce((n, i) => n + toNumber(i.quantity), 0),
  items: (d) =>
    (d.items || []).map((i) => ({
      productId: toNumber(i.productId),
      name: i.productName,
      imageUrl: i.imageUrl || '',
      quantity: toNumber(i.quantity),
      unitPriceText: formatXOF(toNumber(i.unitPrice)),
      lineTotalText: formatXOF(toNumber(i.lineTotal)),
    })),
};