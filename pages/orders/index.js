// ============================================================================
// ORDERS — the customer's order history. V2: the customer is the session
// (Bearer token sent by httpClient). A tab: reloaded on every visit; pull
// down to refresh. V1 orders do not appear here.
//
// Pull-to-refresh is handled here rather than with utils/helpers/pull-refresh:
// that helper writes `10_000` (a numeric separator), which the DevTools
// ES6→ES5 compiler on base library 2.4.9 cannot read — any page importing it
// is never registered ("Page not found").
// ============================================================================

import { createLogger } from '../../utils/logger';
import { ordersAPI } from '../../utils/apis/orders';

const log = createLogger('orders');
const app = getApp();
const { STATE_KEYS } = app.globalData;

const TAB_INDEX = 4;

/** « 77•••••12 »: shown for reassurance, never sent (the token identifies). */
const maskMsisdn = (msisdn) => {
  const s = String(msisdn || '');
  return s.length > 4 ? s.slice(0, 2) + '•••••' + s.slice(-2) : s;
};

Page({
  data: {
    rootStyle: '',
    status: 'loading', // 'loading' | 'error' | 'empty' | 'ready'
    errorMessage: '',
    maskedNumber: '',
    orders: [],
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
    this.load();
  },

  /** Pull down: reload, then always stop the spinner (success or error). */
  async onPullDownRefresh() {
    try {
      await this.load();
    } finally {
      wx.stopPullDownRefresh();
    }
  },

  onUnload() {
    if (typeof this._unsubRoot === 'function') this._unsubRoot();
  },

  async load() {
    const user = app.globalData.eventBus.getState(STATE_KEYS.USER_DATA) || {};
    this.setData({ maskedNumber: maskMsisdn(user.msisdn) });
    if (!this.data.orders.length) this.setData({ status: 'loading' });

    try {
      const list = await ordersAPI.list();
      const orders = list.map((o) => ({ ...o, thumbs: o.items.slice(0, 3).map((i) => i.imageUrl) }));
      this.setData({ orders, status: orders.length ? 'ready' : 'empty' });
    } catch (err) {
      log.warn('orders failed', err.status);
      this.setData({ status: 'error', errorMessage: err.message });
    }
  },

  openOrder(e) {
    wx.navigateTo({ url: '/pages/order/index?id=' + e.currentTarget.dataset.id });
  },

  openMenu() {
    wx.switchTab({ url: '/pages/catalogue/index' });
  },
});