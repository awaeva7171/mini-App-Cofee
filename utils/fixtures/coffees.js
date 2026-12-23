// ============================================================================
// FIXTURES — the coffee API (categories, coffees, orders).
//
// Served ONLY under config.USE_MOCKS (utils/apis/fallback.js), never as a
// fallback for a failed live call. They mirror the WIRE shape, so the
// schemas in utils/mappers/coffee.sculpt.js run on them exactly as on the API.
// ============================================================================

const PHOTO = 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&q=80&auto=format&fit=crop';

/** @type {ReadonlyArray<Object>} */
export const CATEGORIES_FIXTURE = Object.freeze([
  { id: 1, name: 'Arabica', slug: 'arabica', productCount: 2 },
  { id: 6, name: 'Café Touba', slug: 'cafe-touba', productCount: 2 },
]);

/** @type {ReadonlyArray<Object>} */
export const COFFEES_FIXTURE = Object.freeze([
  {
    id: 17, name: 'Café Touba Traditionnel', slug: 'touba-traditionnel',
    description: 'Torréfié avec le djar (poivre de Guinée) et le clou de girofle.',
    origin: 'Sénégal', imageUrl: PHOTO, price: 2500, intensity: 4,
    stock: 120, inStock: true, salesCount: 215,
    category: { id: 6, name: 'Café Touba', slug: 'cafe-touba' },
  },
  {
    id: 18, name: 'Touba Épicé', slug: 'touba-epice',
    description: 'Une version plus relevée, pour les matins pressés.',
    origin: 'Sénégal', imageUrl: PHOTO, price: 3000, intensity: 5,
    stock: 0, inStock: false, salesCount: 40,
    category: { id: 6, name: 'Café Touba', slug: 'cafe-touba' },
  },
  {
    id: 1, name: "Moka d'Éthiopie", slug: 'moka-ethiopie',
    description: 'Notes florales de jasmin et de fruits rouges, acidité vive.',
    origin: 'Éthiopie', imageUrl: PHOTO, price: 6500, intensity: 2,
    stock: 30, inStock: true, salesCount: 98,
    category: { id: 1, name: 'Arabica', slug: 'arabica' },
  },
  {
    id: 2, name: 'Colombie Huila', slug: 'colombie-huila',
    description: 'Rond, notes de caramel et de noisette.',
    origin: 'Colombie', imageUrl: PHOTO, price: 5500, intensity: 3,
    stock: 50, inStock: true, salesCount: 0,
    category: { id: 1, name: 'Arabica', slug: 'arabica' },
  },
]);

/** @type {ReadonlyArray<Object>} */
export const ORDERS_FIXTURE = Object.freeze([
  {
    id: 1, status: 'PAID', total: 5000, transactionId: 'MP-DEV-1797886073636',
    paidAt: '2026-12-21T18:57:44.486Z', createdAt: '2026-12-21T18:57:44.488Z',
    items: [
      { productId: 17, productName: 'Café Touba Traditionnel', imageUrl: PHOTO,
        unitPrice: 2500, quantity: 2, lineTotal: 5000 },
    ],
  },
]);