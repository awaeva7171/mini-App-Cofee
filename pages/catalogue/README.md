# Catalogue Page

**Route:** `pages/catalogue/index` (a tab)

Every coffee, 12 at a time: search (debounced 400 ms), filter by type, infinite scroll, like and add to cart from the card.

## Data Flow

onLoad()
  └─► bind rootStyle · await initPromise
  └─► coffeeAPI.listCategories() (a failure only hides the filters)
  └─► coffeeAPI.listProducts({page: 1, limit, category, search})
onReachBottom()
  └─► next page appended while page < totalPages
onShow()
  └─► tab bar selected = 1 · hearts refreshed from favorites (no API call)

## Rules
- Only the latest request writes (`_requestNo`): a late answer is ignored.
- Out of stock: greyed card, « Rupture » badge, no cart button; the heart stays.

## Uses
`utils/apis/coffee.js` · `utils/services/cart.js` · `utils/services/favorites.js` · `utils/formatters` · `utils/logger`