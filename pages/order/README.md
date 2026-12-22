# Order Page

**Route:** `pages/order/index?id=<order id>` (not a tab)

One past order: `coffeeAPI.getOrder(msisdn, id)`.

## Rules
- Prices come from the ORDER (`unitPrice`, `lineTotal`, `total`), never from the catalogue: the history shows what was really paid, even after a price change.
- The order keeps the coffee's name and photo, so it stays readable if the coffee leaves the catalogue.
- The transaction id is shown: it is the payment's txnid, the same one sent again after a network cut (question 4).
- 404 → « Commande introuvable. »