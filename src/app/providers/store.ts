import { configureStore } from '@reduxjs/toolkit'
import searchReducer from '@/features/product-search/model/searchSlice'
import { filtersReducer } from '@/features/filters'

export const store = configureStore({
  reducer: {
    search: searchReducer,
    filters: filtersReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
