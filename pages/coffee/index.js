// ============================================================================
// COFFEE — one coffee in detail: like it, pick a quantity, add to cart.
// Reached with navigateTo('/pages/coffee/index?id=17').
// ============================================================================

import { createLogger } from '../../utils/logger';
import { formatXOF } from '../../utils/formatters/index';
import { coffeeAPI } from '../../utils/apis/coffee';
import { cart } from '../../utils/services/cart';
import { favorites } from '../../utils/services/favorites';

const log = createLogger('coffee');
const app = getApp();
const { STATE_KEYS } = app.globalData;

const LEVELS = [1, 2, 3, 4, 5];

Page({
  data: {
    rootStyle: '',
    status: 'loading', // 'loading' | 'error' | 'ready'
    errorMessage: '',
    coffee: null,
    priceText: '',
    liked: false,
    quantity: 1,
    levels: LEVELS,
  },

  async onLoad(options) {
    const { eventBus } = app.globalData;
    this.setData({ rootStyle: eventBus.getState(STATE_KEYS.ROOT_STYLE) || '' });
    this._unsubRoot = eventBus.onState(STATE_KEYS.ROOT_STYLE, (style) => {
      this.setData({ rootStyle: style || '' });
    });

    // URL params are strings: "17" -> 17, so favorites (numbers) match.
    this._id = Number(options.id);

    await app.globalData.initPromise;
    this.loadCoffee();
  },

  onUnload() {
    if (typeof this._unsubRoot === 'function') this._unsubRoot();
  },

  async loadCoffee() {
    this.setData({ status: 'loading' });
    try {
      const coffee = await coffeeAPI.getProduct(this._id);
      this.setData({
        status: 'ready',
        coffee,
        priceText: formatXOF(coffee.price),
        liked: favorites.has(coffee.id),
        quantity: 1,
      });
    } catch (err) {
      log.warn('product failed', this._id, err.status);
      this.setData({
        status: 'error',
        errorMessage: err.status === 404 ? "Ce café n'existe plus." : err.message,
      });
    }
  },

  toggleLike() {
    const liked = favorites.toggle(this.data.coffee.id);
    this.setData({ liked });
    wx.showToast({ title: liked ? 'Ajouté aux favoris' : 'Retiré des favoris', icon: 'none' });
  },

  less() {
    if (this.data.quantity > 1) this.setData({ quantity: this.data.quantity - 1 });
  },

  more() {
    if (this.data.quantity < this.data.coffee.stock) {
      this.setData({ quantity: this.data.quantity + 1 });
    } else {
      wx.showToast({ title: 'Stock maximum atteint', icon: 'none' });
    }
  },

  addToCart() {
    const { coffee, quantity } = this.data;
    if (!coffee.inStock) return;
    cart.add(coffee, quantity);
    wx.showToast({ title: 'Ajouté au panier', icon: 'success' });
  },
});