import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface ClassificationsState {
  classifications: any[];
  pendingReviews: any[];
  loading: boolean;
  error: string | null;
}

const initialState: ClassificationsState = {
  classifications: [],
  pendingReviews: [],
  loading: false,
  error: null,
};

const classificationsSlice = createSlice({
  name: 'classifications',
  initialState,
  reducers: {
    setClassifications: (state, action: PayloadAction<any[]>) => {
      state.classifications = action.payload;
    },
    setPendingReviews: (state, action: PayloadAction<any[]>) => {
      state.pendingReviews = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
  },
});

export const { setClassifications, setPendingReviews, setLoading } = classificationsSlice.actions;
export default classificationsSlice.reducer;
