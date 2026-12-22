// ============================================================================
// HOME — the coffee shop landing: hero, promises, best sellers carousel.
// Follows the boilerplate page pattern: rootStyle bound first, then
// initPromise, then data. The page owns its states (loading/error/empty).
// ============================================================================

import { createLogger } from '../../utils/logger';
import { formatXOF } from '../../utils/formatters/index';
import { coffeeAPI } from '../../utils/apis/coffee';
import { cart } from '../../utils/services/cart';

const log = createLogger('home');
const app = getApp();
const { STATE_KEYS } = app.globalData;

/** Position of this page in the custom tab bar. */
const TAB_INDEX = 0;

Page({
  data: {
    rootStyle: '',
    userName: '',
    status: 'loading', // 'loading' | 'error' | 'empty' | 'ready'
    errorMessage: '',
    coffees: [],
    heroImage: '',
  },

  async onLoad() {
    const { eventBus } = app.globalData;
    this.setData({ rootStyle: eventBus.getState(STATE_KEYS.ROOT_STYLE) || '' });
    this._unsubRoot = eventBus.onState(STATE_KEYS.ROOT_STYLE, (style) => {
      this.setData({ rootStyle: style || '' });
    });

    await app.globalData.initPromise;

    const user = eventBus.getState(STATE_KEYS.USER_DATA);
    this.setData({ userName: (user && user.fullName) || '' });

    this.loadBestSellers();
  },

  onShow() {
    const tabBar = typeof this.getTabBar === 'function' ? this.getTabBar() : null;
    if (tabBar) tabBar.setData({ selected: TAB_INDEX });
  },

  onUnload() {
    if (typeof this._unsubRoot === 'function') this._unsubRoot();
  },

  async loadBestSellers() {
    this.setData({ status: 'loading' });
    try {
      const list = await coffeeAPI.bestSellers();
      const coffees = list.map((c) => ({ ...c, priceText: formatXOF(c.price) }));
      this.setData({
        coffees,
        heroImage: coffees.length ? coffees[0].imageUrl : '',
        status: coffees.length ? 'ready' : 'empty',
      });
    } catch (err) {
      log.warn('best sellers failed', err.status);
      this.setData({ status: 'error', errorMessage: err.message });
    }
  },

  openCoffee(e) {
    wx.navigateTo({ url: '/pages/coffee/index?id=' + e.currentTarget.dataset.id });
  },

  addToCart(e) {
    const coffee = this.data.coffees[e.currentTarget.dataset.index];
    if (!coffee || !coffee.inStock) return;
    cart.add(coffee, 1);
    wx.showToast({ title: 'Ajouté au panier', icon: 'success' });
  },

  openMenu() {
    wx.switchTab({ url: '/pages/catalogue/index' });
  },
});