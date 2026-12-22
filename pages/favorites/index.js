// ============================================================================
// FAVORITES — the coffees the customer liked, reloaded fresh by id
// (price and stock change on the backend). A coffee gone from the catalogue
// is dropped from the list.
// ============================================================================

import { createLogger } from '../../utils/logger';
import { formatXOF } from '../../utils/formatters/index';
import { coffeeAPI } from '../../utils/apis/coffee';
import { cart } from '../../utils/services/cart';
import { favorites } from '../../utils/services/favorites';

const log = createLogger('favorites');
const app = getApp();
const { STATE_KEYS } = app.globalData;

const TAB_INDEX = 2;

Page({
  data: {
    rootStyle: '',
    status: 'loading', // 'loading' | 'error' | 'empty' | 'ready'
    errorMessage: '',
    coffees: [],
  },

  async onLoad() {
    const { eventBus } = app.globalData;
    this.setData({ rootStyle: eventBus.getState(STATE_KEYS.ROOT_STYLE) || '' });
    this._unsubRoot = eventBus.onState(STATE_KEYS.ROOT_STYLE, (style) => {
      this.setData({ rootStyle: style || '' });
    });
    await app.globalData.initPromise;
  },

  // A tab is created once: reload on every visit (a coffee liked elsewhere).
  async onShow() {
    const tabBar = typeof this.getTabBar === 'function' ? this.getTabBar() : null;
    if (tabBar) tabBar.setData({ selected: TAB_INDEX });
    await app.globalData.initPromise;
    this.load();
  },

  onUnload() {
    if (typeof this._unsubRoot === 'function') this._unsubRoot();
  },

  async load() {
    const ids = favorites.ids();
    if (ids.length === 0) {
      this.setData({ status: 'empty', coffees: [] });
      return;
    }

    if (!this.data.coffees.length) this.setData({ status: 'loading' });
    try {
      const found = await coffeeAPI.getProductsByIds(ids);
      // Keep the order the customer liked them in.
      const coffees = ids
        .map((id) => found.find((c) => c.id === id))
        .filter(Boolean)
        .map((c) => ({ ...c, priceText: formatXOF(c.price) }));
      favorites.keepOnly(found.map((c) => c.id));
      this.setData({ coffees, status: coffees.length ? 'ready' : 'empty' });
    } catch (err) {
      log.warn('favorites failed', err.status);
      this.setData({ status: 'error', errorMessage: err.message });
    }
  },

  unlike(e) {
    const id = e.currentTarget.dataset.id;
    favorites.toggle(id);
    const coffees = this.data.coffees.filter((c) => c.id !== id);
    this.setData({ coffees, status: coffees.length ? 'ready' : 'empty' });
    wx.showToast({ title: 'Retiré des favoris', icon: 'none' });
  },

  addToCart(e) {
    const coffee = this.data.coffees[e.currentTarget.dataset.index];
    if (!coffee || !coffee.inStock) return;
    cart.add(coffee, 1);
    wx.showToast({ title: 'Ajouté au panier', icon: 'success' });
  },

  openCoffee(e) {
    wx.navigateTo({ url: '/pages/coffee/index?id=' + e.currentTarget.dataset.id });
  },

  openMenu() {
    wx.switchTab({ url: '/pages/catalogue/index' });
  },
});