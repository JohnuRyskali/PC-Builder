import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

export const addCustomHardware = createAsyncThunk(
  'customHardware/add',
  async ({ item, userId }, { rejectWithValue }) => {
    try {
      const { addComponentToCatalog } = await import('../services/api');
      const savedItem = await addComponentToCatalog(item, userId);
      return { userId, item: savedItem };
    } catch (error) {
      return rejectWithValue({
        userId,
        message: error.message || 'Failed to save custom hardware.',
      });
    }
  },
  {
    condition: ({ userId }) => Boolean(userId),
  },
);

export const updateCustomHardware = createAsyncThunk(
  'customHardware/update',
  async ({ item, userId }, { rejectWithValue }) => {
    try {
      const { updateComponentInCatalog } = await import('../services/api');
      const updatedItem = await updateComponentInCatalog(item, userId);
      return { userId, item: updatedItem };
    } catch (error) {
      return rejectWithValue({
        userId,
        message: error.message || 'Failed to update custom hardware.',
      });
    }
  },
);

export const deleteCustomHardware = createAsyncThunk(
  'customHardware/delete',
  async ({ itemId, userId }, { rejectWithValue }) => {
    try {
      const { deleteComponentFromCatalog } = await import('../services/api');
      const deletedId = await deleteComponentFromCatalog(itemId, userId);
      return { userId, itemId: deletedId };
    } catch (error) {
      return rejectWithValue({
        userId,
        message: error.message || 'Failed to delete custom hardware.',
      });
    }
  },
);

const customHardwareSlice = createSlice({
  name: 'customHardware',
  initialState: {
    byUser: {},
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(addCustomHardware.pending, (state, action) => {
        const userId = action.meta.arg.userId;
        state.byUser[userId] = {
          status: 'loading',
          error: null,
        };
      })
      .addCase(addCustomHardware.fulfilled, (state, action) => {
        state.byUser[action.payload.userId] = {
          status: 'fulfilled',
          error: null,
          lastAddedId: action.payload.item.id,
        };
      })
      .addCase(addCustomHardware.rejected, (state, action) => {
        if (action.meta.condition) return;
        const userId = action.payload?.userId || action.meta.arg.userId;
        state.byUser[userId] = {
          status: 'rejected',
          error: action.payload?.message || action.error.message || 'Failed to save custom hardware.',
        };
      })
      .addCase(updateCustomHardware.pending, (state, action) => {
        state.byUser[action.meta.arg.userId] = { status: 'loading', error: null };
      })
      .addCase(updateCustomHardware.fulfilled, (state, action) => {
        state.byUser[action.payload.userId] = {
          status: 'fulfilled',
          error: null,
          lastUpdatedId: action.payload.item.id,
        };
      })
      .addCase(updateCustomHardware.rejected, (state, action) => {
        const userId = action.payload?.userId || action.meta.arg.userId;
        state.byUser[userId] = {
          status: 'rejected',
          error: action.payload?.message || action.error.message || 'Failed to update custom hardware.',
        };
      })
      .addCase(deleteCustomHardware.pending, (state, action) => {
        state.byUser[action.meta.arg.userId] = { status: 'loading', error: null };
      })
      .addCase(deleteCustomHardware.fulfilled, (state, action) => {
        state.byUser[action.payload.userId] = {
          status: 'fulfilled',
          error: null,
          lastDeletedId: action.payload.itemId,
        };
      })
      .addCase(deleteCustomHardware.rejected, (state, action) => {
        const userId = action.payload?.userId || action.meta.arg.userId;
        state.byUser[userId] = {
          status: 'rejected',
          error: action.payload?.message || action.error.message || 'Failed to delete custom hardware.',
        };
      });
  },
});

export default customHardwareSlice.reducer;
