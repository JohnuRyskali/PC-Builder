import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { EMPTY_BUILD } from '../constants/build';

const ownerKey = (userId) => userId || 'guest';
const BUILD_HISTORY_LIMIT = 20;

const initialOwnerState = () => ({
  build: { ...EMPTY_BUILD },
  past: [],
  future: [],
  pending: false,
  loadStatus: 'idle',
  loadError: null,
  loadRequestId: null,
  saveStatus: 'idle',
  saveError: null,
  syncStatus: 'idle',
  syncError: null,
});

function getOwner(state, userId) {
  const key = ownerKey(userId);
  if (!state.byOwner[key]) state.byOwner[key] = initialOwnerState();
  return state.byOwner[key];
}

export const loadBuild = createAsyncThunk(
  'build/load',
  async ({ userId = null } = {}, { rejectWithValue }) => {
    const {
      loadUserData,
      readLocalBuild,
      writeLocalBuild,
    } = await import('../services/userData');
    const localRecord = readLocalBuild(userId);
    if (localRecord?.pending || !userId || !navigator.onLine) {
      return {
        userId,
        build: localRecord?.build || { ...EMPTY_BUILD },
        pending: localRecord?.pending || false,
      };
    }

    try {
      const { build } = await loadUserData(userId);
      const normalizedBuild = { ...EMPTY_BUILD, ...build };
      try {
        writeLocalBuild(userId, normalizedBuild);
      } catch (error) {
        console.error('Failed to save a local copy of the build:', error);
      }
      return { userId, build: normalizedBuild, pending: false };
    } catch (error) {
      return rejectWithValue({
        userId,
        build: localRecord?.build || { ...EMPTY_BUILD },
        pending: localRecord?.pending || false,
        message: localRecord
          ? 'Could not load your cloud build. Showing the saved copy from this device.'
          : error.message || 'Could not load your saved build from Firebase.',
      });
    }
  },
  {
    condition: ({ userId = null, force = false } = {}, { getState }) => {
      const owner = getState().build.byOwner[ownerKey(userId)];
      if (owner?.loadStatus === 'loading') return false;
      return force || owner?.loadStatus !== 'fulfilled';
    },
  },
);

export const changeBuild = createAsyncThunk(
  'build/change',
  async ({ userId = null, change }, { getState, rejectWithValue }) => {
    try {
      const { readLocalBuild, writeLocalBuild } = await import('../services/userData');
      const currentRecord = readLocalBuild(userId);
      const currentBuild = currentRecord?.build
        || getState().build.byOwner[ownerKey(userId)]?.build
        || { ...EMPTY_BUILD };
      let build;
      if (change.type === 'add') {
        const category = change.item.category === 'GPU' || change.item.category === 'VideoCard'
          ? 'Video Card'
          : change.item.category;
        build = { ...currentBuild, [category]: change.item };
      } else if (change.type === 'remove') {
        build = { ...currentBuild, [change.category]: null };
      } else {
        build = { ...EMPTY_BUILD };
      }

      const record = writeLocalBuild(userId, build, Boolean(userId));
      window.dispatchEvent(new CustomEvent('pwa:build-updated', {
        detail: { userId },
      }));
      return { userId, ...record };
    } catch (error) {
      return rejectWithValue({
        userId,
        message: error.message || 'Could not save your build on this device.',
      });
    }
  },
);

const moveBuildHistory = createAsyncThunk(
  'build/moveHistory',
  async ({ userId = null, direction }, { getState, rejectWithValue }) => {
    const owner = getState().build.byOwner[ownerKey(userId)];
    const history = direction === 'undo' ? owner?.past : owner?.future;
    const build = history?.[history.length - 1];
    if (!build) {
      return rejectWithValue({ userId, message: `No build changes to ${direction}.` });
    }

    try {
      const { writeLocalBuild } = await import('../services/userData');
      const record = writeLocalBuild(userId, build, Boolean(userId));
      window.dispatchEvent(new CustomEvent('pwa:build-updated', {
        detail: { userId },
      }));
      return { userId, direction, ...record };
    } catch (error) {
      return rejectWithValue({
        userId,
        message: error.message || `Could not ${direction} the build change.`,
      });
    }
  },
  {
    condition: ({ userId = null, direction }, { getState }) => {
      const owner = getState().build.byOwner[ownerKey(userId)];
      const history = direction === 'undo' ? owner?.past : owner?.future;
      return Boolean(owner && owner.saveStatus !== 'loading' && history?.length);
    },
  },
);

export const undoBuildChange = (userId) => moveBuildHistory({ userId, direction: 'undo' });
export const redoBuildChange = (userId) => moveBuildHistory({ userId, direction: 'redo' });

export const syncBuildToAccount = createAsyncThunk(
  'build/sync',
  async (userId, { rejectWithValue }) => {
    try {
      const { readLocalBuild, syncPendingBuild } = await import('../services/userData');
      const synced = await syncPendingBuild(userId);
      return { userId, synced, record: readLocalBuild(userId) };
    } catch (error) {
      return rejectWithValue({
        userId,
        message: error.message || 'Failed to sync the locally saved build.',
      });
    }
  },
  {
    condition: (userId) => Boolean(userId && navigator.onLine),
  },
);

const buildSlice = createSlice({
  name: 'build',
  initialState: { byOwner: {} },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadBuild.pending, (state, action) => {
        const owner = getOwner(state, action.meta.arg.userId);
        owner.loadStatus = 'loading';
        owner.loadError = null;
        owner.loadRequestId = action.meta.requestId;
      })
      .addCase(loadBuild.fulfilled, (state, action) => {
        const owner = getOwner(state, action.payload.userId);
        if (owner.loadRequestId !== action.meta.requestId) return;
        owner.build = action.payload.build;
        owner.past = [];
        owner.future = [];
        owner.pending = action.payload.pending;
        owner.loadStatus = 'fulfilled';
        owner.loadError = null;
        owner.loadRequestId = null;
      })
      .addCase(loadBuild.rejected, (state, action) => {
        if (action.meta.condition) return;
        const userId = action.payload?.userId ?? action.meta.arg.userId;
        const owner = getOwner(state, userId);
        if (owner.loadRequestId !== action.meta.requestId) return;
        owner.build = action.payload?.build || owner.build;
        owner.past = [];
        owner.future = [];
        owner.pending = action.payload?.pending || false;
        owner.loadStatus = 'rejected';
        owner.loadError = action.payload?.message || action.error.message || 'Failed to load build.';
        owner.loadRequestId = null;
      })
      .addCase(changeBuild.pending, (state, action) => {
        const owner = getOwner(state, action.meta.arg.userId);
        owner.saveStatus = 'loading';
        owner.saveError = null;
      })
      .addCase(changeBuild.fulfilled, (state, action) => {
        const owner = getOwner(state, action.payload.userId);
        owner.past.push({ ...owner.build });
        if (owner.past.length > BUILD_HISTORY_LIMIT) owner.past.shift();
        owner.future = [];
        owner.build = action.payload.build;
        owner.pending = action.payload.pending;
        owner.saveStatus = 'fulfilled';
        owner.saveError = null;
        owner.loadStatus = 'fulfilled';
        owner.loadError = null;
      })
      .addCase(changeBuild.rejected, (state, action) => {
        if (action.meta.condition) return;
        const userId = action.payload?.userId ?? action.meta.arg.userId;
        const owner = getOwner(state, userId);
        owner.saveStatus = 'rejected';
        owner.saveError = action.payload?.message || action.error.message || 'Failed to save build.';
      })
      .addCase(moveBuildHistory.pending, (state, action) => {
        const owner = getOwner(state, action.meta.arg.userId);
        owner.saveStatus = 'loading';
        owner.saveError = null;
      })
      .addCase(moveBuildHistory.fulfilled, (state, action) => {
        const owner = getOwner(state, action.payload.userId);
        if (action.payload.direction === 'undo') {
          owner.past.pop();
          owner.future.push({ ...owner.build });
        } else {
          owner.future.pop();
          owner.past.push({ ...owner.build });
          if (owner.past.length > BUILD_HISTORY_LIMIT) owner.past.shift();
        }
        owner.build = action.payload.build;
        owner.pending = action.payload.pending;
        owner.saveStatus = 'fulfilled';
        owner.saveError = null;
      })
      .addCase(moveBuildHistory.rejected, (state, action) => {
        if (action.meta.condition) return;
        const userId = action.payload?.userId ?? action.meta.arg.userId;
        const owner = getOwner(state, userId);
        owner.saveStatus = 'rejected';
        owner.saveError = action.payload?.message || action.error.message || 'Failed to update build history.';
      })
      .addCase(syncBuildToAccount.pending, (state, action) => {
        const owner = getOwner(state, action.meta.arg);
        owner.syncStatus = 'loading';
        owner.syncError = null;
      })
      .addCase(syncBuildToAccount.fulfilled, (state, action) => {
        const owner = getOwner(state, action.payload.userId);
        owner.syncStatus = 'fulfilled';
        owner.syncError = null;
        if (action.payload.record) {
          owner.build = action.payload.record.build;
          owner.pending = action.payload.record.pending;
        }
      })
      .addCase(syncBuildToAccount.rejected, (state, action) => {
        if (action.meta.condition) return;
        const userId = action.payload?.userId || action.meta.arg;
        const owner = getOwner(state, userId);
        owner.syncStatus = 'rejected';
        owner.syncError = action.payload?.message || action.error.message || 'Failed to sync build.';
      });
  },
});

export default buildSlice.reducer;
