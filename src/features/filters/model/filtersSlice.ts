import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export type SourceKey =
  | 'kaspi' | 'flip' | 'technodom' | 'sulpak' | 'mechta'
  | 'arbuz' | 'small' | 'kz_market' | 'chocolife' | 'dns'
  | 'aliexpress' | 'temu' | 'shein' | 'amazon'

interface FiltersState {
  freeShipping: boolean
  inStock: boolean
  sources: Record<SourceKey, boolean>
  maxPrice: number
  minRating: number
  kazakhstanSeller: boolean
  maxDeliveryDays: number | null  // null = без ограничений
}

const initialState: FiltersState = {
  freeShipping: false,
  inStock: false,
  sources: {
    kaspi: true, flip: true, technodom: true, sulpak: true, mechta: true,
    arbuz: true, small: true, kz_market: true, chocolife: true, dns: true,
    aliexpress: true, temu: true, shein: true, amazon: true,
  },
  maxPrice: 500000,
  minRating: 0,
  kazakhstanSeller: false,
  maxDeliveryDays: null,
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
    setMaxPrice(state, action: PayloadAction<number>)            { state.maxPrice         = action.payload },
    setMinRating(state, action: PayloadAction<number>)           { state.minRating        = action.payload },
    setMaxDeliveryDays(state, action: PayloadAction<number|null>){ state.maxDeliveryDays  = action.payload },
    resetFilters: () => initialState,
  },
})

export const filtersActions = filtersSlice.actions
export default filtersSlice.reducer
