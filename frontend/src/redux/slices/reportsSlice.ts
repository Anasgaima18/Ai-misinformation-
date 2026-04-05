import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface ReportsState {
  reports: any[];
  selectedReport: any | null;
  loading: boolean;
  error: string | null;
}

const initialState: ReportsState = {
  reports: [],
  selectedReport: null,
  loading: false,
  error: null,
};

const reportsSlice = createSlice({
  name: 'reports',
  initialState,
  reducers: {
    setReports: (state, action: PayloadAction<any[]>) => {
      state.reports = action.payload;
    },
    setSelectedReport: (state, action: PayloadAction<any>) => {
      state.selectedReport = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const { setReports, setSelectedReport, setLoading, setError } = reportsSlice.actions;
export default reportsSlice.reducer;
