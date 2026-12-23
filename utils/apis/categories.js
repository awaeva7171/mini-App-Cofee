// ============================================================================
// CATEGORIES — the coffee types (public route; httpClient still opens the
// session first, like every call).
// ============================================================================

import { httpClient } from './http.js';
import { withFixture } from './fallback.js';
import { sculpt } from '../json-sculpt/sculpt.js';
import { CategorySchema } from '../mappers/coffee.sculpt.js';
import { CATEGORIES_FIXTURE } from '../fixtures/coffees.js';

const ENDPOINTS = Object.freeze({
  CATEGORIES: '/categories',
});

/** A list answer is a bare array or { data: [...] }. */
const listOf = (body) => (Array.isArray(body) ? body : (body && body.data) || []);

/**
 * Every coffee type.
 * @returns {Promise<Array<{id: number, name: string, slug: string}>>}
 */
const list = async () => {
  const raw = await withFixture(
    () => httpClient.get(ENDPOINTS.CATEGORIES),
    () => CATEGORIES_FIXTURE
  );
  return sculpt.data({ data: listOf(raw), to: CategorySchema });
};

export const categoriesAPI = { list };