# Orders Page

**Route:** `pages/orders/index` (a tab)

The customer's order history: `coffeeAPI.listOrders(msisdn)`, the number coming from the host (Bus `USER_DATA`, simulated in DevTools by `DEV_FALLBACK.MSISDN`). The number is shown masked (« 77•••••12 »).

## Data Flow

onShow()
  └─► tab bar selected = 4 · await initPromise
  └─► no number → 'noUser' · else coffeeAPI.listOrders → ready | empty | error
onPullDownRefresh()
  └─► pullRefresh(this, load)  (boilerplate helper: spinner min/max time)

## States
loading · noUser · error (+ Réessayer) · empty (+ Découvrir nos cafés) · ready

A tap opens `/pages/order/index?id=…`.