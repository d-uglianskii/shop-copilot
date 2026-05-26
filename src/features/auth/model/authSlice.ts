import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { dbAuth, dbFavorites, type DbUser } from '@/shared/api/db'
import type { Product } from '@/entities/product'

export interface FavoriteItem {
  id: string
  product: Product
  addedAt: number
}

export type User = DbUser

interface AuthState {
  user: User | null
  favorites: FavoriteItem[]
  isModalOpen: boolean
  modalTab: 'login' | 'register'
  loading: boolean
  error: string | null
}

// Загружаем юзера из localStorage (кеш — чтобы не перелогиниваться)
function loadUser(): User | null {
  try { return JSON.parse(localStorage.getItem('sc_user') ?? 'null') as User | null }
  catch { return null }
}

const cachedUser = loadUser()

const initialState: AuthState = {
  user: cachedUser,
  favorites: [],
  isModalOpen: false,
  modalTab: 'login',
  loading: false,
  error: null,
}

// Thunks
export const registerUser = createAsyncThunk(
  'auth/register',
  async ({ name, email, password }: { name: string; email: string; password: string }, { rejectWithValue }) => {
    try {
      const user = await dbAuth.register(name, email, password)
      localStorage.setItem('sc_user', JSON.stringify(user))
      return user
    } catch (e) { return rejectWithValue(e instanceof Error ? e.message : 'Ошибка регистрации') }
  }
)

export const loginUser = createAsyncThunk(
  'auth/login',
  async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const user = await dbAuth.login(email, password)
      localStorage.setItem('sc_user', JSON.stringify(user))
      return user
    } catch (e) { return rejectWithValue(e instanceof Error ? e.message : 'Неверный email или пароль') }
  }
)

export const loadFavorites = createAsyncThunk(
  'auth/loadFavorites',
  async (userId: string, { rejectWithValue }) => {
    try { return await dbFavorites.getAll(userId) }
    catch (e) { return rejectWithValue(e instanceof Error ? e.message : 'Ошибка загрузки') }
  }
)

export const toggleFavorite = createAsyncThunk(
  'auth/toggleFavorite',
  async ({ userId, product }: { userId: string; product: Product }, { rejectWithValue }) => {
    try {
      const result = await dbFavorites.toggle(userId, product)
      return { product, ...result }
    } catch (e) { return rejectWithValue(e instanceof Error ? e.message : 'Ошибка') }
  }
)

export const removeFavorite = createAsyncThunk(
  'auth/removeFavorite',
  async ({ userId, productId }: { userId: string; productId: string }, { rejectWithValue }) => {
    try {
      await dbFavorites.remove(userId, productId)
      return productId
    } catch (e) { return rejectWithValue(e instanceof Error ? e.message : 'Ошибка') }
  }
)

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    openModal(state, action: PayloadAction<'login' | 'register'>) {
      state.isModalOpen = true
      state.modalTab = action.payload
      state.error = null
    },
    closeModal(state) {
      state.isModalOpen = false
      state.error = null
    },
    setModalTab(state, action: PayloadAction<'login' | 'register'>) {
      state.modalTab = action.payload
      state.error = null
    },
    logout(state) {
      state.user = null
      state.favorites = []
      localStorage.removeItem('sc_user')
    },
    clearFavorites(state) {
      state.favorites = []
    },
  },
  extraReducers: (builder) => {
    // Register
    builder
      .addCase(registerUser.pending,   (s) => { s.loading = true;  s.error = null })
      .addCase(registerUser.fulfilled, (s, a) => { s.loading = false; s.user = a.payload; s.isModalOpen = false })
      .addCase(registerUser.rejected,  (s, a) => { s.loading = false; s.error = a.payload as string })
    // Login
    builder
      .addCase(loginUser.pending,   (s) => { s.loading = true;  s.error = null })
      .addCase(loginUser.fulfilled, (s, a) => { s.loading = false; s.user = a.payload; s.isModalOpen = false })
      .addCase(loginUser.rejected,  (s, a) => { s.loading = false; s.error = a.payload as string })
    // Load favorites
    builder
      .addCase(loadFavorites.fulfilled, (s, a) => { s.favorites = a.payload })
    // Toggle favorite
    builder
      .addCase(toggleFavorite.fulfilled, (s, a) => {
        const { product, action: act, id, addedAt } = a.payload
        if (act === 'removed') {
          s.favorites = s.favorites.filter(f => f.product.id !== product.id)
        } else {
          s.favorites.unshift({ id: id!, product, addedAt: addedAt! })
        }
      })
    // Remove favorite
    builder
      .addCase(removeFavorite.fulfilled, (s, a) => {
        s.favorites = s.favorites.filter(f => f.product.id !== a.payload)
      })
  },
})

export const authActions = authSlice.actions
export default authSlice.reducer
