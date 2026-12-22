# Confirmation Page

**Route:** `pages/confirmation/index?id=<order id>` (not a tab)

Shown once the coffee API has created the order. The success message shows at once (we only get here after a successful `createOrder`); the detail is reloaded with `coffeeAPI.getOrder(msisdn, id)`, so what is shown is what the backend recorded.

## Actions
- « Voir mes commandes » → `/pages/orders/index`
- « Continuer mes achats » → home tab