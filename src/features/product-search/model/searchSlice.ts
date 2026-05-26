import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import type { Product } from '@/entities/product'
import type { Review } from '@/entities/review'
import { searchProductsApi } from '../api/searchApi'
import { authActions } from '@/features/auth'
import type { RootState } from '@/app/providers/store'

export type SearchStatus = 'idle' | 'loading' | 'succeeded' | 'failed'

interface SearchState {
  query: string
  products: Product[]
  reviews: Review[]
  status: SearchStatus
  error: string | null
  loadingStep: string
}

const initialState: SearchState = {
  query: '',
  products: [],
  reviews: [],
  status: 'idle',
  error: null,
  loadingStep: '',
}

export const fetchProducts = createAsyncThunk(
  'search/fetchProducts',
  async (query: string, { rejectWithValue, dispatch, getState }) => {
    const steps = ['Ищем на Kaspi.kz...', 'Проверяем AliExpress и Temu...', 'Сравниваем цены...']
    let i = 0
    const timer = setInterval(() => {
      if (i < steps.length) dispatch(setLoadingStep(steps[i++]))
    }, 800)

    try {
      const state = getState() as RootState
      const result = await searchProductsApi(query, state.filters)
      clearInterval(timer)

      // Записываем в историю если залогинен
      dispatch(authActions.addToHistory({
        query,
        resultsCount: result.products.length,
      }))

      return result
    } catch (err: unknown) {
      clearInterval(timer)
      return rejectWithValue(err instanceof Error ? err.message : 'Неизвестная ошибка')
    }
  }
)

const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    setQuery(state, action: PayloadAction<string>)      { state.query       = action.payload },
    setLoadingStep(state, action: PayloadAction<string>){ state.loadingStep = action.payload },
    clearResults(state) {
      state.products = []; state.reviews = []; state.status = 'idle'; state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending,   (state, action) => {
        state.status = 'loading'; state.error = null
        state.query  = action.meta.arg; state.products = []; state.reviews = []
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.products = action.payload.products; state.reviews = action.payload.reviews
        state.loadingStep = ''
      })
      .addCase(fetchProducts.rejected,  (state, action) => {
        state.status = 'failed'; state.error = action.payload as string; state.loadingStep = ''
      })
  },
})

export const { setQuery, setLoadingStep, clearResults } = searchSlice.actions
export default searchSlice.reducer
