// ============================================================================
// CONFIRMATION — shown once the coffee API has created the order.
// Reached with navigateTo('/pages/confirmation/index?id=<order id>').
// The order is reloaded from the API: what the backend recorded is shown.
// ============================================================================

import { createLogger } from '../../utils/logger';
import { ordersAPI } from '../../utils/apis/orders';

const log = createLogger('confirmation');
const app = getApp();
const { STATE_KEYS } = app.globalData;

Page({
  data: {
    rootStyle: '',
    status: 'loading', // 'loading' | 'error' | 'ready'
    errorMessage: '',
    orderId: '',
    totalText: '',
    itemsCount: 0,
  },

  async onLoad(options) {
    const { eventBus } = app.globalData;
    this.setData({ rootStyle: eventBus.getState(STATE_KEYS.ROOT_STYLE) || '', orderId: options.id });
    this._unsubRoot = eventBus.onState(STATE_KEYS.ROOT_STYLE, (style) => {
      this.setData({ rootStyle: style || '' });
    });
    await app.globalData.initPromise;
    this.load();
  },

  onUnload() {
    if (typeof this._unsubRoot === 'function') this._unsubRoot();
  },

  async load() {
    this.setData({ status: 'loading' });
    try {
      const order = await ordersAPI.get(this.data.orderId);
      this.setData({ status: 'ready', totalText: order.totalText, itemsCount: order.itemsCount });
    } catch (err) {
      log.warn('order reload failed', err.status);
      this.setData({ status: 'error', errorMessage: err.message });
    }
  },

  // « Commandes » is a tab: switchTab, never navigateTo.
  openOrders() {
    wx.switchTab({ url: '/pages/orders/index' });
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' });
  },
});