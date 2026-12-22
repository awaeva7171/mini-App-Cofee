# Cart Page

**Route:** `pages/cart/index` (a tab)

The cart lines live on the device (`utils/services/cart.js`: productId, quantity, seenPrice). Every visit reloads the coffees fresh with `coffeeAPI.getProductsByIds` and compares.

## Rules
- **Price changed** (question 3): old price struck, new price, banner; the total uses the CURRENT price; « Commander » disabled until « J'ai compris ». The backend recalculates prices anyway.
- **Out of stock / not enough / gone** (question 6): red border, what to do, « Commander » disabled.
- `render(rows)` is the ONE place that computes totals, alerts and `canOrder`.

## Ordering (question 4 — docs/17-money-path.md)

order()
  └─► msisdn from the host (Bus USER_DATA) · merchantCode() ≠ '0' · cart reloaded fresh
pay()
  └─► pendingOrder.start()          BEFORE the debit
  └─► nativeService.pay()           simulated in DevTools
        definitely unpaid → cleared · uncertain → kept, status 'uncertain', never pay again
  └─► pendingOrder.markPaid(txnid)
confirmOrder()
  └─► coffeeAPI.createOrder(transactionId = txnid)
        network / 5xx → status 'pending', resend with the SAME txnid (no duplicate)
        refused → nothing created, explained · success → cleared → /pages/confirmation

onShow() checks `pendingOrder` first: 'paid' → « Finaliser », 'paying' → « Paiement à vérifier ».