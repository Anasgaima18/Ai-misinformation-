import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AnalyticsState {
  dashboardStats: any | null;
  trends: any[];
  loading: boolean;
}

const initialState: AnalyticsState = {
  dashboardStats: null,
  trends: [],
  loading: false,
};

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    setDashboardStats: (state, action: PayloadAction<any>) => {
      state.dashboardStats = action.payload;
    },
    setTrends: (state, action: PayloadAction<any[]>) => {
      state.trends = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
  },
});

export const { setDashboardStats, setTrends, setLoading } = analyticsSlice.actions;
export default analyticsSlice.reducer;
