import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import type { Product } from '@/entities/product'
import type { Review } from '@/entities/review'
import { searchProductsApi } from '../api/searchApi'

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
  async (query: string, { rejectWithValue, dispatch }) => {
    const steps = [
      'Анализирую запрос...',
      'Ищу товары на Wildberries и Ozon...',
      'Проверяю Amazon, AliExpress...',
      'Сравниваю цены и отзывы...',
      'Формирую рекомендации...',
    ]

    let i = 0
    const timer = setInterval(() => {
      if (i < steps.length) {
        dispatch(setLoadingStep(steps[i++]))
      }
    }, 900)

    try {
      const result = await searchProductsApi(query)
      clearInterval(timer)
      return result
    } catch (err: unknown) {
      clearInterval(timer)
      const message = err instanceof Error ? err.message : 'Неизвестная ошибка'
      return rejectWithValue(message)
    }
  }
)

const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    setQuery(state, action: PayloadAction<string>) {
      state.query = action.payload
    },
    setLoadingStep(state, action: PayloadAction<string>) {
      state.loadingStep = action.payload
    },
    clearResults(state) {
      state.products = []
      state.reviews = []
      state.status = 'idle'
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state, action) => {
        state.status = 'loading'
        state.error = null
        state.query = action.meta.arg
        state.products = []
        state.reviews = []
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.products = action.payload.products
        state.reviews = action.payload.reviews
        state.loadingStep = ''
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.status = 'failed'
        state.error = action.payload as string
        state.loadingStep = ''
      })
  },
})

export const { setQuery, setLoadingStep, clearResults } = searchSlice.actions
export default searchSlice.reducer
