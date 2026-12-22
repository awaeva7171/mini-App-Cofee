// ============================================================================
// ORDERS — the customer's order history, read with their host number
// (X-Msisdn). A tab: reloaded on every visit; pull down to refresh.
// ============================================================================

import { createLogger } from '../../utils/logger';
import { formatXOF, formatCardDate } from '../../utils/formatters/index';
import { pullRefresh } from '../../utils/helpers/pull-refresh';
import { coffeeAPI } from '../../utils/apis/coffee';

const log = createLogger('orders');
const app = getApp();
const { STATE_KEYS } = app.globalData;

const TAB_INDEX = 4;

/** API status → what the customer reads. Unknown codes are shown as they are. */
const STATUS_LABELS = { PAID: 'Payée' };

/** « 77•••••12 »: the number is shown, never in full. */
const maskMsisdn = (msisdn) => {
  const s = String(msisdn || '');
  return s.length > 4 ? s.slice(0, 2) + '•••••' + s.slice(-2) : s;
};

Page({
  data: {
    rootStyle: '',
    status: 'loading', // 'loading' | 'error' | 'empty' | 'ready' | 'noUser'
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

  onPullDownRefresh() {
    pullRefresh(this, () => this.load());
  },

  onUnload() {
    if (typeof this._unsubRoot === 'function') this._unsubRoot();
  },

  async load() {
    const msisdn = (app.globalData.eventBus.getState(STATE_KEYS.USER_DATA) || {}).msisdn || '';
    if (!msisdn) {
      this.setData({ status: 'noUser' });
      return;
    }

    this.setData({ maskedNumber: maskMsisdn(msisdn) });
    if (!this.data.orders.length) this.setData({ status: 'loading' });

    try {
      const list = await coffeeAPI.listOrders(msisdn);
      const orders = list.map((o) => ({
        id: o.id,
        dateText: formatCardDate(o.createdAt),
        totalText: formatXOF(o.total),
        statusText: STATUS_LABELS[o.status] || o.status,
        itemsCount: o.items.reduce((n, i) => n + i.quantity, 0),
        thumbs: o.items.slice(0, 3).map((i) => i.imageUrl),
      }));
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