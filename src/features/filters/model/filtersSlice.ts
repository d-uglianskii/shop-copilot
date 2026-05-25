import { createSlice, PayloadAction } from '@reduxjs/toolkit'

interface FiltersState {
  delivery1Day: boolean
  freeShipping: boolean
  inStock: boolean
  sources: {
    wildberries: boolean
    ozon: boolean
    amazon: boolean
    aliexpress: boolean
    official: boolean
  }
  maxPrice: number
  minRating: number
  ecoFriendly: boolean
  russianSeller: boolean
}

const initialState: FiltersState = {
  delivery1Day: false,
  freeShipping: false,
  inStock: false,
  sources: {
    wildberries: true,
    ozon: true,
    amazon: true,
    aliexpress: true,
    official: true,
  },
  maxPrice: 100000,
  minRating: 0,
  ecoFriendly: false,
  russianSeller: false,
}

const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    toggleDelivery1Day(state) { state.delivery1Day = !state.delivery1Day },
    toggleFreeShipping(state) { state.freeShipping = !state.freeShipping },
    toggleInStock(state) { state.inStock = !state.inStock },
    toggleSource(state, action: PayloadAction<keyof FiltersState['sources']>) {
      state.sources[action.payload] = !state.sources[action.payload]
    },
    setMaxPrice(state, action: PayloadAction<number>) { state.maxPrice = action.payload },
    setMinRating(state, action: PayloadAction<number>) { state.minRating = action.payload },
    toggleEcoFriendly(state) { state.ecoFriendly = !state.ecoFriendly },
    toggleRussianSeller(state) { state.russianSeller = !state.russianSeller },
    resetFilters() { return initialState },
  },
})

export const filtersActions = filtersSlice.actions
export default filtersSlice.reducer
