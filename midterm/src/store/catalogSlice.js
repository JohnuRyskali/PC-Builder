import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  addCustomHardware,
  deleteCustomHardware,
  updateCustomHardware,
} from './customHardwareSlice';

const scopeFor = (userId) => userId || 'guest';

const initialState = {
  byScope: {},
  detailsByKey: {},
};

function getCatalog(state, scope) {
  if (!state.byScope[scope]) {
    state.byScope[scope] = {
      items: [],
      status: 'idle',
      error: null,
      isCached: false,
      requestId: null,
      mutationVersion: 0,
      requestMutationVersion: 0,
      recentlyAdded: [],
      needsRefresh: false,
    };
  }
  return state.byScope[scope];
}

export const fetchCatalog = createAsyncThunk(
  'catalog/fetchList',
  async ({ userId = null, queryParams = '' } = {}, { rejectWithValue }) => {
    try {
      const { fetchComponents } = await import('../services/api');
      return {
        scope: scopeFor(userId),
        ...(await fetchComponents(userId, queryParams)),
      };
    } catch (error) {
      return rejectWithValue({
        scope: scopeFor(userId),
        message: error.message || 'Failed to load catalog.',
      });
    }
  },
  {
    condition: ({ userId = null } = {}, { getState }) => {
      const catalog = getState().catalog.byScope[scopeFor(userId)];
      if (catalog?.status === 'loading') return false;
      return true;
    },
  },
);

export const fetchItemDetails = createAsyncThunk(
  'catalog/fetchItemDetails',
  async ({ id, userId = null }, { rejectWithValue }) => {
    try {
      const { fetchComponentDetails } = await import('../services/api');
      return {
        key: `${scopeFor(userId)}:${id}`,
        ...(await fetchComponentDetails(id, userId)),
      };
    } catch (error) {
      return rejectWithValue({
        key: `${scopeFor(userId)}:${id}`,
        message: error.message || 'Failed to load component details.',
      });
    }
  },
  {
    condition: ({ id, userId = null, force = false }, { getState }) => {
      const detail = getState().catalog.detailsByKey[`${scopeFor(userId)}:${id}`];
      if (detail?.status === 'loading') return false;
      return force || detail?.status !== 'fulfilled';
    },
  },
);

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCatalog.pending, (state, action) => {
        const catalog = getCatalog(state, scopeFor(action.meta.arg.userId));
        catalog.status = 'loading';
        catalog.error = null;
        catalog.requestId = action.meta.requestId;
        catalog.requestMutationVersion = catalog.mutationVersion;
      })
      .addCase(fetchCatalog.fulfilled, (state, action) => {
        const catalog = getCatalog(state, action.payload.scope);
        if (catalog.requestId !== action.meta.requestId) return;
        const itemsById = new Map(
          action.payload.components.map((item) => [String(item.id), item]),
        );
        catalog.recentlyAdded.forEach((item) => {
          itemsById.set(String(item.id), item);
        });
        catalog.items = Array.from(itemsById.values());
        catalog.total = action.payload.total ?? catalog.items.length;
        catalog.page = action.payload.page ?? 1;
        catalog.pageSize = action.payload.pageSize ?? catalog.items.length;
        catalog.status = 'fulfilled';
        catalog.error = null;
        catalog.isCached = action.payload.isCached;
        catalog.needsRefresh = catalog.requestMutationVersion !== catalog.mutationVersion;
        catalog.requestId = null;
      })
      .addCase(fetchCatalog.rejected, (state, action) => {
        if (action.meta.condition) return;
        const catalog = getCatalog(
          state,
          action.payload?.scope || scopeFor(action.meta.arg.userId),
        );
        if (catalog.requestId !== action.meta.requestId) return;
        catalog.status = 'rejected';
        catalog.error = action.payload?.message || action.error.message || 'Failed to load catalog.';
        catalog.needsRefresh = false;
        catalog.requestId = null;
      })
      .addCase(fetchItemDetails.pending, (state, action) => {
        const key = `${scopeFor(action.meta.arg.userId)}:${action.meta.arg.id}`;
        state.detailsByKey[key] = {
          ...(state.detailsByKey[key] || {}),
          status: 'loading',
          error: null,
          requestId: action.meta.requestId,
        };
      })
      .addCase(fetchItemDetails.fulfilled, (state, action) => {
        const detail = state.detailsByKey[action.payload.key];
        if (detail?.requestId !== action.meta.requestId) return;
        detail.item = action.payload.item;
        detail.status = 'fulfilled';
        detail.error = null;
        detail.isCached = action.payload.isCached;
        detail.requestId = null;
      })
      .addCase(fetchItemDetails.rejected, (state, action) => {
        if (action.meta.condition) return;
        const key = action.payload?.key
          || `${scopeFor(action.meta.arg.userId)}:${action.meta.arg.id}`;
        const detail = state.detailsByKey[key];
        if (detail?.requestId !== action.meta.requestId) return;
        detail.status = 'rejected';
        detail.error = action.payload?.message || action.error.message || 'Failed to load component details.';
        detail.requestId = null;
      })
      .addCase(addCustomHardware.fulfilled, (state, action) => {
        const catalog = getCatalog(state, scopeFor(action.payload.userId));
        const addedItem = action.payload.item;
        catalog.mutationVersion += 1;
        catalog.needsRefresh = true;
        const addedIndex = catalog.recentlyAdded.findIndex(
          (item) => String(item.id) === String(addedItem.id),
        );
        if (addedIndex === -1) catalog.recentlyAdded.push(addedItem);
        else catalog.recentlyAdded[addedIndex] = addedItem;
        const existingIndex = catalog.items.findIndex(
          (item) => String(item.id) === String(addedItem.id),
        );
        if (existingIndex === -1) catalog.items.push(addedItem);
        else catalog.items[existingIndex] = addedItem;
      })
      .addCase(updateCustomHardware.fulfilled, (state, action) => {
        const catalog = getCatalog(state, scopeFor(action.payload.userId));
        const updatedItem = action.payload.item;
        catalog.mutationVersion += 1;
        catalog.needsRefresh = true;
        catalog.recentlyAdded = catalog.recentlyAdded.map((item) => (
          String(item.id) === String(updatedItem.id) ? updatedItem : item
        ));
        catalog.items = catalog.items.map((item) => (
          String(item.id) === String(updatedItem.id) ? updatedItem : item
        ));
      })
      .addCase(deleteCustomHardware.fulfilled, (state, action) => {
        const catalog = getCatalog(state, scopeFor(action.payload.userId));
        catalog.mutationVersion += 1;
        catalog.needsRefresh = true;
        catalog.recentlyAdded = catalog.recentlyAdded.filter(
          (item) => String(item.id) !== String(action.payload.itemId),
        );
        catalog.items = catalog.items.filter(
          (item) => String(item.id) !== String(action.payload.itemId),
        );
      });
  },
});

export default catalogSlice.reducer;
