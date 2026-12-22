// ============================================================================
// ORDER — one past order, as the backend recorded it.
// Prices come from the ORDER (unitPrice, lineTotal, total), never from the
// catalogue: the history shows what was really paid, even if prices changed.
// ============================================================================

import { createLogger } from '../../utils/logger';
import { formatXOF, formatLongDate, formatTime } from '../../utils/formatters/index';
import { coffeeAPI } from '../../utils/apis/coffee';

const log = createLogger('order');
const app = getApp();
const { STATE_KEYS } = app.globalData;

const STATUS_LABELS = { PAID: 'Payée' };

Page({
  data: {
    rootStyle: '',
    status: 'loading', // 'loading' | 'error' | 'ready'
    errorMessage: '',
    order: null,
  },

  async onLoad(options) {
    const { eventBus } = app.globalData;
    this.setData({ rootStyle: eventBus.getState(STATE_KEYS.ROOT_STYLE) || '' });
    this._unsubRoot = eventBus.onState(STATE_KEYS.ROOT_STYLE, (style) => {
      this.setData({ rootStyle: style || '' });
    });
    this._id = options.id;
    await app.globalData.initPromise;
    this.load();
  },

  onUnload() {
    if (typeof this._unsubRoot === 'function') this._unsubRoot();
  },

  async load() {
    const msisdn = (app.globalData.eventBus.getState(STATE_KEYS.USER_DATA) || {}).msisdn || '';
    this.setData({ status: 'loading' });
    try {
      const o = await coffeeAPI.getOrder(msisdn, this._id);
      this.setData({
        status: 'ready',
        order: {
          id: o.id,
          statusText: STATUS_LABELS[o.status] || o.status,
          dateText: formatLongDate(o.paidAt) + ' à ' + formatTime(o.paidAt),
          totalText: formatXOF(o.total),
          transactionId: o.transactionId,
          items: o.items.map((i) => ({
            productId: i.productId,
            name: i.name,
            imageUrl: i.imageUrl,
            quantity: i.quantity,
            unitPriceText: formatXOF(i.unitPrice),
            lineTotalText: formatXOF(i.lineTotal),
          })),
        },
      });
    } catch (err) {
      log.warn('order failed', this._id, err.status);
      this.setData({
        status: 'error',
        errorMessage: err.status === 404 ? 'Commande introuvable.' : err.message,
      });
    }
  },

  openCoffee(e) {
    wx.navigateTo({ url: '/pages/coffee/index?id=' + e.currentTarget.dataset.id });
  },
});