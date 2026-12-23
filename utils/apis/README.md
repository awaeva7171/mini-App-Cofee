# API Layer

HTTP communication, authentication, the host boundary, and the shape of a backend module.

## Modules

| File | Export | Purpose |
|------|--------|---------|
| `http.js` | `httpClient`, `HttpClient`, `messageOf` | HTTP client: awaits `auth()`, unified response, attribution headers, problem-details messages, one replay on a 401, `getMsisdn()` |
| `auth.js` | `auth()`, `invalidateToken(refused)`, `resetAuth()` | The session token: opened by `openSession()` (the SDK runs the broker handshake), cached, single-flight, renewed before expiry, dropped when the gateway refuses it |
| `native.js` | `nativeService` (`configureHost`, `getUserInfos`, `openSession`, `pay`, …), `ERROR_CODES`, `isHostError`, `maskParams` | THE HOST BOUNDARY: the only file that calls the vendored SDK (`sdk/index.js`) |
| `fallback.js` | `withFixture(realFn, fixtureFn)` | Mocks, strictly opt-in (`config.USE_MOCKS`) |
| `index.js` | `itemsAPI` | The boilerplate EXAMPLE resource module |
| `categories.js` | `categoriesAPI` (`list`) | Coffee shop: the coffee types |
| `products.js` | `productsAPI` (`list`, `bestSellers`, `get`, `byIds`) | Coffee shop: the coffees (`byIds` reloads the cart and the favorites) |
| `orders.js` | `ordersAPI` (`create`, `list`, `get`) | Coffee shop: the customer's orders, identified by the session token |

## Coffee shop (V2)

- `config.APP_ID: 'coffee-shop-miniapp'`, `config.GATEWAY_URL: …/api/v2`: the coffee backend is the broker. The SDK opens the session (`POST /auth/code` → `POST /auth/session`); `httpClient` sends `Authorization: Bearer`, renews the token and replays once after a 401. No module writes auth code.
- Every module: `withFixture` → `sculpt.data(…, utils/mappers/coffee.sculpt.js)` → the page. The wire shape never reaches a page.

## Rules

- Never import `sdk/` outside `native.js` (`utils/sdk-boundary.test.js`).
- Never edit `sdk/`: update it with `npx @sonatel-os/maxit-mini-sdk update`.
- `auth()` takes no argument and is the same call in DevTools, on a test phone and in production.

## See Also

- [API Layer Guide](../../docs/06-api-layer.md) — Full documentation
- [JSON Sculpt Guide](../../docs/07-json-sculpt-guide.md) — Response transformation