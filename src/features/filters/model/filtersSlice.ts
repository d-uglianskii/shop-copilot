import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export type SourceKey =
  | 'kaspi' | 'aliexpress' | 'temu' | 'amazon' | 'shein'
  | 'flip' | 'technodom' | 'sulpak' | 'mechta' | 'official'

interface FiltersState {
  freeShipping: boolean
  inStock: boolean
  sources: Record<SourceKey, boolean>
  maxPrice: number
  minRating: number
  kazakhstanSeller: boolean
}

const initialState: FiltersState = {
  freeShipping: false,
  inStock: false,
  sources: {
    kaspi:     true,
    aliexpress: true,
    temu:      true,
    amazon:    true,
    shein:     true,
    flip:      true,
    technodom: true,
    sulpak:    true,
    mechta:    true,
    official:  true,
  },
  maxPrice: 500000,
  minRating: 0,
  kazakhstanSeller: false,
}

const filtersSlice = createSlice({
  name: 'filters',
  initialState,
  reducers: {
    toggleFreeShipping(state)     { state.freeShipping     = !state.freeShipping },
    toggleInStock(state)          { state.inStock          = !state.inStock },
    toggleKazakhstanSeller(state) { state.kazakhstanSeller = !state.kazakhstanSeller },
    toggleSource(state, action: PayloadAction<SourceKey>) {
      state.sources[action.payload] = !state.sources[action.payload]
    },
    setMaxPrice(state, action: PayloadAction<number>)  { state.maxPrice  = action.payload },
    setMinRating(state, action: PayloadAction<number>) { state.minRating = action.payload },
    resetFilters: () => initialState,
  },
})

export const filtersActions = filtersSlice.actions
export default filtersSlice.reducer
