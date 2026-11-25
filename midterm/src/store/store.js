import { configureStore } from '@reduxjs/toolkit';
import buildReducer from './buildSlice';
import catalogReducer from './catalogSlice';
import customHardwareReducer from './customHardwareSlice';

export const store = configureStore({
  reducer: {
    catalog: catalogReducer,
    build: buildReducer,
    customHardware: customHardwareReducer,
  },
});
