import { configureStore } from '@reduxjs/toolkit'
import searchReducer    from '@/features/product-search/model/searchSlice'
import { filtersReducer }    from '@/features/filters'
import { authReducer }       from '@/features/auth'
import { recurringReducer }  from '@/features/recurring'
import { cartReducer }       from '@/features/cart'

export const store = configureStore({
  reducer: {
    search:    searchReducer,
    filters:   filtersReducer,
    auth:      authReducer,
    recurring: recurringReducer,
    cart:      cartReducer,
  },
})

export type RootState   = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
