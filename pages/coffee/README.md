# Coffee Page

**Route:** `pages/coffee/index?id=<coffee id>` (not a tab: navigateTo)

One coffee in detail: photo, type, origin, intensity, availability, description; like it, pick a quantity, add to cart.

## Data Flow

onLoad(options)
  └─► bind rootStyle · id = Number(options.id) · await initPromise
  └─► coffeeAPI.getProduct(id) → ready | error (404: « Ce café n'existe plus. »)

## Rules
- Quantity stays between 1 and the stock.
- Out of stock: « Épuisé » pill, a message, no quantity and no Add button; the heart stays.

## Uses
`utils/apis/coffee.js` · `utils/services/cart.js` · `utils/services/favorites.js` · `utils/formatters` · `utils/logger` · `app-nav-bar` (transparent + dark)