# Fixtures

Wire-shaped sample data for `withFixture(realFn, fixtureFn)` (`utils/apis/fallback.js`). Served **only** when `config.USE_MOCKS` is true; never a fallback for a failed live call.

Fixtures mirror the API's response shape, not the app's model, so the mapper runs on them exactly as it runs on the real response.

| File | Resource |
|------|----------|
| `items.js` | `ITEMS_FIXTURE` for the example `itemsAPI` |
| `coffees.js` | `CATEGORIES_FIXTURE`, `COFFEES_FIXTURE` (one out of stock), `ORDERS_FIXTURE` for the coffee shop |