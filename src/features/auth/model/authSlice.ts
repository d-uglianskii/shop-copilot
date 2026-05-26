import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import type { Product } from '@/entities/product'

export interface FavoriteItem {
  id: string
  product: Product
  addedAt: number
}

export interface User {
  id: string
  name: string
  email: string
  createdAt: number
}

interface AuthState {
  user: User | null
  favorites: FavoriteItem[]
  isModalOpen: boolean
  modalTab: 'login' | 'register'
}

function loadFromStorage(): Partial<AuthState> {
  try {
    const user = localStorage.getItem('sc_user')
    return { user: user ? (JSON.parse(user) as User) : null }
  } catch {
    return {}
  }
}

function loadFavorites(userId: string): FavoriteItem[] {
  try {
    return JSON.parse(localStorage.getItem(`sc_favs_${userId}`) ?? '[]') as FavoriteItem[]
  } catch { return [] }
}

function saveFavorites(userId: string, items: FavoriteItem[]) {
  localStorage.setItem(`sc_favs_${userId}`, JSON.stringify(items))
}

const persisted = loadFromStorage()

const initialState: AuthState = {
  user: persisted.user ?? null,
  favorites: persisted.user ? loadFavorites(persisted.user.id) : [],
  isModalOpen: false,
  modalTab: 'login',
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    openModal(state, action: PayloadAction<'login' | 'register'>) {
      state.isModalOpen = true
      state.modalTab = action.payload
    },
    closeModal(state) { state.isModalOpen = false },
    setModalTab(state, action: PayloadAction<'login' | 'register'>) {
      state.modalTab = action.payload
    },
    login(state, action: PayloadAction<User>) {
      state.user = action.payload
      state.isModalOpen = false
      state.favorites = loadFavorites(action.payload.id)
    },
    logout(state) {
      state.user = null
      state.favorites = []
      localStorage.removeItem('sc_user')
    },
    toggleFavorite(state, action: PayloadAction<Product>) {
      if (!state.user) return
      const product = action.payload
      const idx = state.favorites.findIndex(f => f.product.id === product.id)
      if (idx >= 0) {
        state.favorites.splice(idx, 1)
      } else {
        state.favorites.unshift({ id: `fav-${Date.now()}`, product, addedAt: Date.now() })
      }
      saveFavorites(state.user.id, state.favorites)
    },
    removeFavorite(state, action: PayloadAction<string>) {
      if (!state.user) return
      state.favorites = state.favorites.filter(f => f.product.id !== action.payload)
      saveFavorites(state.user.id, state.favorites)
    },
    clearFavorites(state) {
      if (!state.user) return
      state.favorites = []
      localStorage.removeItem(`sc_favs_${state.user.id}`)
    },
  },
})

export const authActions = authSlice.actions
export default authSlice.reducer
