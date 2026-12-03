import rawCpus from '../assets/data/cpu.json';
import rawMobos from '../assets/data/motherboard.json';
import rawRams from '../assets/data/memory.json';
import rawGpus from '../assets/data/video-card.json';
import { normalizeCatalog } from './catalogNormalization';
import { getCachedData, invalidateCache, setCachedData } from './cacheService';
import {
  addUserCustomComponent,
  deleteUserCustomComponent,
  loadUserData,
  updateUserCustomComponent,
} from './userData';

const PUBLIC_CATALOG_STORAGE_KEY = 'pc_builder_public_catalog_v1';
const PUBLIC_CATALOG_URL = new URL(
  'api/public/components.json',
  new URL(import.meta.env.BASE_URL, window.location.origin),
);

const normalizeBundledData = () => normalizeCatalog({
  cpus: rawCpus,
  motherboards: rawMobos,
  memory: rawRams,
  videoCards: rawGpus,
});

function applyCatalogQueryParams(catalog, params) {
  const search = String(params.get('search') || '').trim().toLowerCase();
  const category = params.get('category');
  const brand = params.get('brand');
  const socket = params.get('socket');
  const ramType = params.get('ramType');
  const maxPrice = Number(params.get('maxPrice'));
  const sort = params.get('sort') || 'name-asc';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const pageSize = Math.max(1, Math.min(100, Number(params.get('pageSize')) || 12));

  let filtered = catalog.filter((item) => {
    if (search && !item.name.toLowerCase().includes(search)) return false;
    if (category && category !== 'All' && item.category !== category) return false;
    if (brand && brand !== 'All' && item.brand !== brand) return false;
    if (socket && socket !== 'All' && item.socket !== socket) return false;
    if (ramType && ramType !== 'All' && item.ram_type !== ramType) return false;
    if (Number.isFinite(maxPrice) && maxPrice > 0 && Number(item.price) > maxPrice) return false;
    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    if (sort === 'price-desc') return (b.price || 0) - (a.price || 0);
    if (sort === 'price-asc') return (a.price || 0) - (b.price || 0);
    if (sort === 'name-desc') return b.name.localeCompare(a.name);
    if (sort === 'tdp-desc') return (b.tdp || 0) - (a.tdp || 0);
    if (sort === 'tdp-asc') return (a.tdp || 0) - (b.tdp || 0);
    return a.name.localeCompare(b.name);
  });

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  return {
    components: filtered.slice(start, start + pageSize),
    total,
    page,
    pageSize,
  };
}

function isValidCatalog(value) {
  return Array.isArray(value)
    && value.every((item) => item && item.id && item.name && item.category);
}

function readStoredPublicCatalog() {
  try {
    const saved = localStorage.getItem(PUBLIC_CATALOG_STORAGE_KEY);
    if (!saved) return null;

    const parsed = JSON.parse(saved);
    return isValidCatalog(parsed) ? parsed : null;
  } catch (error) {
    console.error('Failed to read the saved public hardware catalog:', error);
    return null;
  }
}

function persistPublicCatalog(catalog) {
  try {
    localStorage.setItem(PUBLIC_CATALOG_STORAGE_KEY, JSON.stringify(catalog));
  } catch (error) {
    console.error('Failed to save the public hardware catalog for offline use:', error);
  }
}

async function fetchPublicCatalog() {
  try {
    const response = await fetch(PUBLIC_CATALOG_URL, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Catalog request failed with status ${response.status}.`);
    }

    const catalog = await response.json();
    if (!isValidCatalog(catalog)) {
      throw new Error('The public hardware catalog response has an invalid format.');
    }

    persistPublicCatalog(catalog);
    return {
      components: catalog,
      isCached: response.headers.get('X-PWA-Cache') === 'HIT',
    };
  } catch (error) {
    if (navigator.onLine) throw error;

    const cachedCatalog = readStoredPublicCatalog() || normalizeBundledData();
    return { components: cachedCatalog, isCached: true };
  }
}

function mergeCatalog(publicComponents, customComponents = []) {
  const uniqueMap = new Map();
  [...publicComponents, ...customComponents].forEach((item) => {
    if (item && item.id && item.category !== 'Storage') {
      const serializableItem = Object.fromEntries(
        Object.entries(item).filter(([key]) => key !== 'createdAt'),
      );
      uniqueMap.set(String(item.id), serializableItem);
    }
  });
  return Array.from(uniqueMap.values());
}

export const CATALOG_QUERY_KEY = 'catalog_hardware_components';

export async function fetchComponents(userId, queryParams = '') {
  const params = new URLSearchParams(queryParams);
  const cacheKey = `${CATALOG_QUERY_KEY}:${userId || 'guest'}`;
  const cachedCatalog = getCachedData(cacheKey);

  if (cachedCatalog && (
    !userId
    || !navigator.onLine
    || cachedCatalog.hasUserData
  )) {
    const result = applyCatalogQueryParams(cachedCatalog.components, params);
    return {
      ...result,
      isCached: cachedCatalog.isCached || !navigator.onLine,
    };
  }

  const { components: publicComponents, isCached } = await fetchPublicCatalog();
  let components = publicComponents;
  let hasUserData = false;

  if (userId && navigator.onLine) {
    const { customComponents } = await loadUserData(userId);
    components = mergeCatalog(publicComponents, customComponents);
    hasUserData = true;
  }

  setCachedData(cacheKey, { components, hasUserData, isCached });
  const result = applyCatalogQueryParams(components, params);
  return {
    ...result,
    isCached,
  };
}

export async function fetchComponentDetails(id, userId) {
  const detailUrl = new URL(
    `api/public/components/${encodeURIComponent(String(id))}.json`,
    new URL(import.meta.env.BASE_URL, window.location.origin),
  );

  try {
    const response = await fetch(detailUrl, { cache: 'no-store' });
    if (response.ok) {
      return {
        item: await response.json(),
        isCached: response.headers.get('X-PWA-Cache') === 'HIT',
      };
    }
  } catch (error) {
    if (navigator.onLine) throw error;
  }

  if (userId) {
    try {
      const { customComponents } = await loadUserData(userId);
      const customItem = customComponents.find(
        (component) => String(component.id) === String(id),
      );
      if (customItem) return { item: customItem, isCached: false };
    } catch (error) {
      if (navigator.onLine) throw error;
    }
  }

  const { components, isCached } = await fetchComponents(userId);
  const item = components.find((component) => String(component.id) === String(id));
  return { item: item || null, isCached: isCached || !navigator.onLine };
}

export const addComponentToCatalog = async (newItem, userId) => {
  const itemWithId = await addUserCustomComponent(userId, newItem);
  invalidateCache(`${CATALOG_QUERY_KEY}:${userId}`);
  return itemWithId;
};

export const updateComponentInCatalog = async (item, userId) => {
  const updatedItem = await updateUserCustomComponent(userId, item);
  invalidateCache(`${CATALOG_QUERY_KEY}:${userId}`);
  return updatedItem;
};

export const deleteComponentFromCatalog = async (itemId, userId) => {
  const deletedId = await deleteUserCustomComponent(userId, itemId);
  invalidateCache(`${CATALOG_QUERY_KEY}:${userId}`);
  return deletedId;
};
