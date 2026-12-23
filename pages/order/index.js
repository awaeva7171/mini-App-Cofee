// ============================================================================
// ORDER — one past order, as the backend recorded it. Prices come from the
// ORDER (OrderSchema), never from the catalogue: what was really paid.
// ============================================================================

import { createLogger } from '../../utils/logger';
import { ordersAPI } from '../../utils/apis/orders';

const log = createLogger('order');
const app = getApp();
const { STATE_KEYS } = app.globalData;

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
    this.setData({ status: 'loading' });
    try {
      this.setData({ status: 'ready', order: await ordersAPI.get(this._id) });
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