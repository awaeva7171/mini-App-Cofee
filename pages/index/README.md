# Home Page

**Route:** `pages/index/index` (a tab)

The coffee shop landing page: hero banner, promises, best sellers carousel.

## Data Flow

onLoad()
  └─► bind rootStyle (Bus ROOT_STYLE) · await initPromise
  └─► Bus USER_DATA → userName (the host user, simulated in DevTools)
  └─► coffeeAPI.bestSellers() → status: loading → ready | empty | error
onShow()
  └─► custom tab bar: selected = 0

## States
- loading: « Préparation de vos cafés… »
- error: the API message + « Réessayer »
- empty: « Aucune meilleure vente pour le moment. »
- out of stock: « Rupture » instead of the cart button

## Uses
- `utils/apis/coffee.js` (coffeeAPI), `utils/services/cart.js` (cart)
- `utils/formatters` (formatXOF), `utils/logger`
- `app-nav-bar`