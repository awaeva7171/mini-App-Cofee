// ============================================================================
// CART — the lines kept on the device, reloaded fresh on every visit:
//   · price changed since it was added  → old price struck, banner, ordering
//     blocked until the customer acknowledges (question 3)
//   · out of stock / not enough stock / gone → ordering blocked (question 6)
//
// ORDERING (question 4, docs/17-money-path.md):
//   1. fresh prices and stock checked again
//   2. pendingOrder.start()     — written BEFORE the debit
//   3. nativeService.pay()      — simulated in DevTools (config SIMULATE)
//        · definitely unpaid (cancelled…) → record cleared, may retry
//        · uncertain                      → record kept, NEVER pay again
//   4. pendingOrder.markPaid(txnid)
//   5. coffeeAPI.createOrder(transactionId = txnid)
//        · network down / 5xx → kept: « Finaliser » resends the SAME txnid
//        · refused (409 stock…) → the API created nothing: explained
//   6. success → record + cart cleared → confirmation page
// ============================================================================

import { createLogger } from '../../utils/logger';
import { formatXOF } from '../../utils/formatters/index';
import { coffeeAPI } from '../../utils/apis/coffee';
import { nativeService } from '../../utils/apis/native';
import { merchantCode } from '../../utils/payment/rail';
import { paymentFailure, isDefinitelyUnpaid, PAYMENT_FAILURE } from '../../utils/payment/outcome';
import { cart } from '../../utils/services/cart';
import { pendingOrder } from '../../utils/services/pending-order';

const log = createLogger('cart');
const app = getApp();
const { STATE_KEYS } = app.globalData;

const TAB_INDEX = 3;
const MERCHANT_NAME = 'Coffee Shop';

/** One cart line + its fresh coffee → what the screen shows. */
const toRow = (line, coffee) => {
  if (!coffee) {
    return { productId: line.productId, missing: true, name: 'Café retiré de la vente', quantity: line.quantity };
  }
  return {
    productId: coffee.id,
    name: coffee.name,
    imageUrl: coffee.imageUrl,
    price: coffee.price,
    stock: coffee.stock,
    inStock: coffee.inStock,
    quantity: line.quantity,
    priceChanged: coffee.price !== line.seenPrice,
    priceText: formatXOF(coffee.price),
    oldPriceText: formatXOF(line.seenPrice),
  };
};

/** Our one order id: it rides the pending record and the debit. */
const newOrderId = () =>
  'CAFE-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();

/** The host user's number (simulated in DevTools: DEV_FALLBACK.MSISDN). */
const customerMsisdn = () => (app.globalData.eventBus.getState(STATE_KEYS.USER_DATA) || {}).msisdn || '';

Page({
  data: {
    rootStyle: '',
    // 'loading' | 'error' | 'empty' | 'ready' | 'pending' (paid, not confirmed) | 'uncertain'
    status: 'loading',
    errorMessage: '',
    rows: [],
    total: 0,
    totalText: '',
    pricesChanged: false,
    canOrder: false,
  },

  async onLoad() {
    const { eventBus } = app.globalData;
    this.setData({ rootStyle: eventBus.getState(STATE_KEYS.ROOT_STYLE) || '' });
    this._unsubRoot = eventBus.onState(STATE_KEYS.ROOT_STYLE, (style) => {
      this.setData({ rootStyle: style || '' });
    });
    await app.globalData.initPromise;
  },

  async onShow() {
    const tabBar = typeof this.getTabBar === 'function' ? this.getTabBar() : null;
    if (tabBar) tabBar.setData({ selected: TAB_INDEX });
    await app.globalData.initPromise;

    // An order left between « Payer » and « confirmed » comes first.
    const pending = pendingOrder.get();
    if (pending) {
      this.setData({ status: pending.phase === 'paid' ? 'pending' : 'uncertain' });
      return;
    }
    this.load();
  },

  onUnload() {
    if (typeof this._unsubRoot === 'function') this._unsubRoot();
  },

  // ==========================================================================
  // CART
  // ==========================================================================

  async load() {
    const lines = cart.lines();
    if (lines.length === 0) {
      this.setData({ status: 'empty', rows: [] });
      return;
    }

    this.setData({ status: 'loading' });
    try {
      const fresh = await coffeeAPI.getProductsByIds(lines.map((l) => l.productId));
      this.render(lines.map((l) => toRow(l, fresh.find((c) => c.id === l.productId))));
    } catch (err) {
      log.warn('cart refresh failed', err.status);
      this.setData({ status: 'error', errorMessage: err.message });
    }
  },

  /** ONE place computes sub-totals, total, alerts and whether ordering is allowed. */
  render(rows) {
    let total = 0;
    let canOrder = true;
    let pricesChanged = false;

    rows.forEach((r) => {
      if (r.missing || !r.inStock) {
        canOrder = false;
        return;
      }
      r.notEnough = r.quantity > r.stock;
      if (r.notEnough) canOrder = false;
      if (r.priceChanged) pricesChanged = true;
      r.subTotalText = formatXOF(r.price * r.quantity);
      total += r.price * r.quantity;
    });

    this.setData({
      status: rows.length ? 'ready' : 'empty',
      rows,
      total,
      totalText: formatXOF(total),
      pricesChanged,
      canOrder: canOrder && !pricesChanged && total > 0,
    });
  },

  more(e) {
    this.changeQuantity(e.currentTarget.dataset.index, 1);
  },

  less(e) {
    this.changeQuantity(e.currentTarget.dataset.index, -1);
  },

  changeQuantity(index, delta) {
    const rows = this.data.rows;
    const row = rows[index];
    const next = row.quantity + delta;
    if (next < 1) return;
    if (next > row.stock) {
      wx.showToast({ title: 'Stock maximum atteint', icon: 'none' });
      return;
    }
    row.quantity = next;
    cart.setQuantity(row.productId, next);
    this.render(rows);
  },

  remove(e) {
    const index = e.currentTarget.dataset.index;
    const row = this.data.rows[index];
    wx.showModal({
      title: 'Retirer ce café ?',
      content: row.name,
      success: (res) => {
        if (!res.confirm) return;
        cart.remove(row.productId);
        this.render(this.data.rows.filter((_, i) => i !== index));
      },
    });
  },

  /** The customer has seen the new prices: they become the seen prices. */
  acceptPrices() {
    const rows = this.data.rows;
    rows.forEach((r) => {
      if (r.priceChanged) {
        cart.acceptPrice(r.productId, r.price);
        r.priceChanged = false;
      }
    });
    this.render(rows);
  },

  openMenu() {
    wx.switchTab({ url: '/pages/catalogue/index' });
  },

  // ==========================================================================
  // ORDER & PAYMENT
  // ==========================================================================

  async order() {
    const msisdn = customerMsisdn();
    if (!msisdn) {
      wx.showModal({
        title: 'Identification impossible',
        content: "L'application ne nous a pas transmis votre numéro. Réessayez dans un instant.",
        showCancel: false,
      });
      return;
    }

    const code = merchantCode();
    if (code === '0') {
      // docs/17-money-path.md, invariant 6: the rail is closed, charge nothing.
      wx.showModal({ title: 'Paiement indisponible', content: 'Le paiement est fermé pour le moment.', showCancel: false });
      return;
    }

    // Prices and stock may have moved since the cart was displayed.
    await this.load();
    if (!this.data.canOrder) {
      wx.showToast({ title: 'Votre panier a changé, vérifiez-le', icon: 'none' });
      return;
    }

    wx.showModal({
      title: 'Paiement Orange Money',
      content: 'Payer ' + this.data.totalText + ' ?',
      confirmText: 'Payer',
      success: (res) => {
        if (res.confirm) this.pay(msisdn, code);
      },
    });
  },

  async pay(msisdn, code) {
    const items = this.data.rows.map((r) => ({ productId: r.productId, quantity: r.quantity }));
    const amount = this.data.total;
    const orderId = newOrderId();

    // BEFORE the debit: if anything dies from here on, the record survives.
    pendingOrder.start({ orderId, msisdn, items, amount });

    wx.showLoading({ title: 'Paiement…', mask: true });
    let result;
    try {
      result = await nativeService.pay({
        amount,
        receiver: code,
        receiverName: MERCHANT_NAME,
        orderId,
        description: 'Commande ' + MERCHANT_NAME,
      });
    } catch (err) {
      wx.hideLoading();
      if (isDefinitelyUnpaid(err)) {
        // Cancelled, declined, never sent: nobody was debited.
        pendingOrder.clear();
        const failure = paymentFailure(err);
        wx.showToast({
          title: failure === PAYMENT_FAILURE.CANCELLED ? 'Paiement annulé' : "Paiement non effectué",
          icon: 'none',
        });
        return;
      }
      // UNKNOWN is never NO: the debit may have happened. Keep the record.
      log.warn('payment uncertain', orderId);
      this.setData({ status: 'uncertain' });
      return;
    }

    pendingOrder.markPaid(result.txnid);
    wx.hideLoading();
    this.confirmOrder();
  },

  /** Sends the paid order to the coffee API — again with the SAME txnid if needed. */
  async confirmOrder() {
    const record = pendingOrder.get();
    if (!record || !record.txnid) return;

    wx.showLoading({ title: 'Envoi de la commande…', mask: true });
    try {
      const order = await coffeeAPI.createOrder({
        msisdn: record.msisdn,
        transactionId: record.txnid,
        items: record.items,
      });
      wx.hideLoading();
      pendingOrder.clear();
      cart.clear();
      wx.navigateTo({ url: '/pages/confirmation/index?id=' + order.id });
    } catch (err) {
      wx.hideLoading();
      if (err.status === 0 || err.status >= 500) {
        // We do not know if the API created it: keep everything, resend later.
        this.setData({ status: 'pending' });
        wx.showModal({
          title: 'Connexion perdue',
          content: 'Votre paiement est enregistré. Réessayez pour finaliser la commande.',
          confirmText: 'Réessayer',
          success: (res) => {
            if (res.confirm) this.confirmOrder();
          },
        });
        return;
      }
      // The API answered NO (stock, unknown coffee…): no order was created.
      log.warn('order refused', record.orderId, err.status);
      pendingOrder.clear();
      wx.showModal({
        title: 'Commande refusée',
        content: err.message + ' Votre paiement (' + record.txnid + ') sera remboursé.',
        showCancel: false,
        success: () => this.load(),
      });
    }
  },

  /** The customer checked with Orange Money: no debit. Only then may they pay again. */
  dismissUncertain() {
    wx.showModal({
      title: 'Vous confirmez ?',
      content: "Confirmez seulement si vous avez vérifié qu'aucun montant n'a été débité.",
      confirmText: 'Je confirme',
      success: (res) => {
        if (!res.confirm) return;
        pendingOrder.clear();
        this.load();
      },
    });
  },
});