// ============================================================================
// CATALOGUE — every coffee: search, filter by type, infinite scroll,
// like and add to cart from the card.
// ============================================================================

import { createLogger } from '../../utils/logger';
import { formatXOF } from '../../utils/formatters/index';
import { coffeeAPI } from '../../utils/apis/coffee';
import { cart } from '../../utils/services/cart';
import { favorites } from '../../utils/services/favorites';

const log = createLogger('catalogue');
const app = getApp();
const { STATE_KEYS } = app.globalData;

const TAB_INDEX = 1;
const PAGE_SIZE = 12;
/** Wait until the customer stops typing before searching (debounce). */
const SEARCH_DELAY_MS = 400;

const decorate = (c) => ({ ...c, priceText: formatXOF(c.price), liked: favorites.has(c.id) });

Page({
  data: {
    rootStyle: '',
    categories: [],
    activeCategory: '', // a category slug, '' = all
    search: '',
    coffees: [],
    page: 1,
    totalPages: 1,
    status: 'loading', // 'loading' | 'error' | 'empty' | 'ready'
    errorMessage: '',
    loadingMore: false,
  },

  async onLoad() {
    const { eventBus } = app.globalData;
    this.setData({ rootStyle: eventBus.getState(STATE_KEYS.ROOT_STYLE) || '' });
    this._unsubRoot = eventBus.onState(STATE_KEYS.ROOT_STYLE, (style) => {
      this.setData({ rootStyle: style || '' });
    });
    this._requestNo = 0;

    await app.globalData.initPromise;
    this.loadCategories();
    this.loadCoffees(true);
  },

  onShow() {
    const tabBar = typeof this.getTabBar === 'function' ? this.getTabBar() : null;
    if (tabBar) tabBar.setData({ selected: TAB_INDEX });
    // A coffee may have been liked elsewhere: refresh the hearts, no API call.
    if (this.data.coffees.length) {
      this.setData({ coffees: this.data.coffees.map((c) => ({ ...c, liked: favorites.has(c.id) })) });
    }
  },

  onUnload() {
    if (typeof this._unsubRoot === 'function') this._unsubRoot();
    clearTimeout(this._searchTimer);
  },

  async loadCategories() {
    try {
      this.setData({ categories: await coffeeAPI.listCategories() });
    } catch (err) {
      log.warn('categories failed', err.status); // not blocking: no filters shown
    }
  },

  /**
   * @param {boolean} reset - true: page 1 (new search/filter); false: next page
   */
  async loadCoffees(reset) {
    const page = reset ? 1 : this.data.page + 1;
    // Only the latest request may write: an older answer arriving late is ignored.
    this._requestNo += 1;
    const myNo = this._requestNo;

    this.setData(reset ? { status: 'loading', coffees: [] } : { loadingMore: true });

    try {
      const result = await coffeeAPI.listProducts({
        page,
        limit: PAGE_SIZE,
        category: this.data.activeCategory,
        search: this.data.search,
      });
      if (myNo !== this._requestNo) return;

      const fresh = result.items.map(decorate);
      const coffees = reset ? fresh : this.data.coffees.concat(fresh);
      this.setData({
        coffees,
        page: result.page,
        totalPages: result.totalPages,
        status: coffees.length ? 'ready' : 'empty',
        loadingMore: false,
      });
    } catch (err) {
      if (myNo !== this._requestNo) return;
      log.warn('products failed', err.status);
      if (reset) {
        this.setData({ status: 'error', errorMessage: err.message });
      } else {
        this.setData({ loadingMore: false });
        wx.showToast({ title: err.message, icon: 'none' });
      }
    }
  },

  retry() {
    this.loadCoffees(true);
  },

  onReachBottom() {
    const d = this.data;
    if (d.status === 'ready' && !d.loadingMore && d.page < d.totalPages) {
      this.loadCoffees(false);
    }
  },

  onSearchInput(e) {
    const text = e.detail.value;
    clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      this.setData({ search: text.trim() });
      this.loadCoffees(true);
    }, SEARCH_DELAY_MS);
  },

  pickCategory(e) {
    this.setData({ activeCategory: e.currentTarget.dataset.slug });
    this.loadCoffees(true);
  },

  clearFilters() {
    this.setData({ search: '', activeCategory: '' });
    this.loadCoffees(true);
  },

  openCoffee(e) {
    wx.navigateTo({ url: '/pages/coffee/index?id=' + e.currentTarget.dataset.id });
  },

  toggleLike(e) {
    const index = e.currentTarget.dataset.index;
    const liked = favorites.toggle(this.data.coffees[index].id);
    this.setData({ ['coffees[' + index + '].liked']: liked });
  },

  addToCart(e) {
    const coffee = this.data.coffees[e.currentTarget.dataset.index];
    if (!coffee || !coffee.inStock) return;
    cart.add(coffee, 1);
    wx.showToast({ title: 'Ajouté au panier', icon: 'success' });
  },
});