# Mappers

Sculpt schema definitions for transforming API responses into domain models.

## Naming Convention

Files are named `*.sculpt.js` to distinguish them from regular modules:
```
utils/mappers/
├── example.sculpt.js     # Boilerplate example schemas (UserSchema, ItemSchema)
├── coffee.sculpt.js      # Coffee shop: CategorySchema, CoffeeSchema, OrderSchema
└── README.md
```

## Coffee shop

| Schema | Used by | Adds for display |
|--------|---------|------------------|
| `CategorySchema` | `categoriesAPI.list` | — |
| `CoffeeSchema` | `productsAPI.*` | `priceText` |
| `OrderSchema` | `ordersAPI.*` | `statusText`, `totalText`, `dateText`, `paidText`, `itemsCount`, item `unitPriceText` / `lineTotalText` |

Formatting of what the API sends is done in the schema, with `utils/formatters` (never Intl). Amounts a page computes (a cart total) are formatted by the page with the same formatter.

## Usage

```javascript
import { sculpt } from '../json-sculpt/sculpt';
import { CoffeeSchema } from '../mappers/coffee.sculpt.js';

const coffees = sculpt.data({ data: rawList, to: CoffeeSchema });
```

## See Also

- [JSON Sculpt Guide](../../docs/07-json-sculpt-guide.md) — Schema syntax reference