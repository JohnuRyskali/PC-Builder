import { createSelector } from '@reduxjs/toolkit';

const EMPTY_ITEMS = [];
const EMPTY_OWNER = {
  build: { CPU: null, Motherboard: null, Memory: null, 'Video Card': null },
  pending: false,
  loadStatus: 'idle',
  loadError: null,
  saveStatus: 'idle',
  saveError: null,
};

export const selectCatalogForScope = (state, scope = 'guest') => (
  state.catalog.byScope[scope] || null
);

export const selectCatalogItems = (state, scope = 'guest') => (
  selectCatalogForScope(state, scope)?.items || EMPTY_ITEMS
);

export const selectCatalogStatus = (state, scope = 'guest') => (
  selectCatalogForScope(state, scope)?.status || 'idle'
);

export const selectCatalogError = (state, scope = 'guest') => (
  selectCatalogForScope(state, scope)?.error || null
);

export const selectCatalogIsCached = (state, scope = 'guest') => (
  Boolean(selectCatalogForScope(state, scope)?.isCached)
);

export const selectCatalogMeta = (state, scope = 'guest') => {
  const catalog = selectCatalogForScope(state, scope);
  return {
    total: catalog?.total ?? catalog?.items?.length ?? 0,
    page: catalog?.page ?? 1,
    pageSize: catalog?.pageSize ?? 12,
  };
};

export const selectCatalogNeedsRefresh = (state, scope = 'guest') => (
  Boolean(selectCatalogForScope(state, scope)?.needsRefresh)
);

export const selectBuildForOwner = (state, scope = 'guest') => (
  state.build.byOwner[scope] || EMPTY_OWNER
);

export const selectCustomHardwareStatus = (state, userId) => (
  userId ? state.customHardware.byUser[userId] || null : null
);

const CATEGORY_ORDER = { CPU: 1, Motherboard: 2, Memory: 3, 'Video Card': 4 };

export const selectFilteredCatalog = createSelector(
  [
    selectCatalogItems,
    (_state, _scope, options) => options.searchQuery,
    (_state, _scope, options) => options.category,
    (_state, _scope, options) => options.sortBy,
  ],
  (items, searchQuery, category, sortBy) => items
    .filter((item) => item.name.toLowerCase().includes(searchQuery.toLowerCase())
      && (category === 'All' || item.category === category))
    .sort((a, b) => {
      if (sortBy === 'price-desc') return (b.price || 0) - (a.price || 0);
      if (sortBy === 'price-asc') return (a.price || 0) - (b.price || 0);
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (sortBy === 'tdp-desc') return (b.tdp || 0) - (a.tdp || 0);
      if (sortBy === 'tdp-asc') return (a.tdp || 0) - (b.tdp || 0);
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      if (category === 'All') {
        const categoryDifference = (CATEGORY_ORDER[a.category] || 99)
          - (CATEGORY_ORDER[b.category] || 99);
        if (categoryDifference) return categoryDifference;
      }
      return 0;
    }),
);

export const selectPaginatedCatalog = createSelector(
  [
    selectFilteredCatalog,
    (_state, _scope, options) => options.page,
    (_state, _scope, options) => options.pageSize,
  ],
  (items, page, pageSize) => items.slice((page - 1) * pageSize, page * pageSize),
);

export const selectDashboardStats = createSelector(
  [
    selectCatalogItems,
    (_state, _scope, category) => category,
  ],
  (items, category) => {
    const filteredItems = category === 'All'
      ? items
      : items.filter((item) => item.category === category);
    const total = filteredItems.length;
    const average = (field, digits) => (
      total
        ? (filteredItems.reduce((sum, item) => sum + (Number(item[field]) || 0), 0) / total)
          .toFixed(digits)
        : 0
    );
    const maxPriceItem = filteredItems.reduce(
      (max, item) => (Number(item.price || 0) > Number(max?.price || 0) ? item : max),
      filteredItems[0],
    );
    const categoryBreakdown = items.reduce((counts, item) => {
      const itemCategory = item.category || 'Other';
      counts[itemCategory] = (counts[itemCategory] || 0) + 1;
      return counts;
    }, {});
    const tdpBreakdown = filteredItems.reduce((counts, item) => {
      const tdp = item.tdp || 0;
      if (tdp === 0) counts['No TDP / N/A'] += 1;
      else if (tdp < 65) counts['Low Power (<65W)'] += 1;
      else if (tdp <= 150) counts['Mid Power (65W - 150W)'] += 1;
      else counts['High Power (>150W)'] += 1;
      return counts;
    }, {
      'No TDP / N/A': 0,
      'Low Power (<65W)': 0,
      'Mid Power (65W - 150W)': 0,
      'High Power (>150W)': 0,
    });

    return {
      total,
      averagePrice: average('price', 2),
      averageTdp: average('tdp', 1),
      maxPriceItem,
      categoryBreakdown,
      tdpBreakdown,
    };
  },
);

export const selectItemDetails = (state, key) => state.catalog.detailsByKey[key] || null;
