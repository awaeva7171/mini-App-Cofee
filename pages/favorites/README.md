# Favorites Page

**Route:** `pages/favorites/index` (a tab)

The coffees the customer liked. Only their ids are stored (`utils/services/favorites.js`); every visit reloads them fresh with `coffeeAPI.getProductsByIds`.

## Data Flow

onShow()
  └─► tab bar selected = 2 · await initPromise
  └─► favorites.ids() → empty | coffeeAPI.getProductsByIds(ids)
  └─► liked order kept · ids gone from the catalogue dropped (favorites.keepOnly)

## Rules
- Out of stock: greyed, « Rupture de stock », no « + Panier »; the coffee stays liked.
- `catchtap` on the heart and « + Panier »: the tap does not reach the row (no detail opened).