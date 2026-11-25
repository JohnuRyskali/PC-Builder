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
      });
  },
});

export default customHardwareSlice.reducer;
