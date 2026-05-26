import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface SearchHistoryItem {
  id: string
  query: string
  resultsCount: number
  timestamp: number
}

export interface User {
  id: string
  name: string
  email: string
  createdAt: number
}

interface AuthState {
  user: User | null
  searchHistory: SearchHistoryItem[]
  isModalOpen: boolean
  modalTab: 'login' | 'register'
}

function loadFromStorage(): Partial<AuthState> {
  try {
    const user = localStorage.getItem('sc_user')
    const history = localStorage.getItem('sc_history')
    return {
      user: user ? (JSON.parse(user) as User) : null,
      searchHistory: history ? (JSON.parse(history) as SearchHistoryItem[]) : [],
    }
  } catch {
    return {}
  }
}

const persisted = loadFromStorage()

const initialState: AuthState = {
  user: persisted.user ?? null,
  searchHistory: persisted.searchHistory ?? [],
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
    closeModal(state) {
      state.isModalOpen = false
    },
    setModalTab(state, action: PayloadAction<'login' | 'register'>) {
      state.modalTab = action.payload
    },
    login(state, action: PayloadAction<User>) {
      state.user = action.payload
      state.isModalOpen = false
      // Загружаем историю этого пользователя
      try {
        const history = localStorage.getItem(`sc_history_${action.payload.id}`)
        state.searchHistory = history ? (JSON.parse(history) as SearchHistoryItem[]) : []
      } catch {
        state.searchHistory = []
      }
    },
    logout(state) {
      state.user = null
      state.searchHistory = []
      localStorage.removeItem('sc_user')
    },
    addToHistory(state, action: PayloadAction<{ query: string; resultsCount: number }>) {
      if (!state.user) return
      // Не дублируем одинаковые запросы подряд
      if (state.searchHistory[0]?.query === action.payload.query) return
      const item: SearchHistoryItem = {
        id: `h_${Date.now()}`,
        query: action.payload.query,
        resultsCount: action.payload.resultsCount,
        timestamp: Date.now(),
      }
      state.searchHistory = [item, ...state.searchHistory].slice(0, 50)
      localStorage.setItem(
        `sc_history_${state.user.id}`,
        JSON.stringify(state.searchHistory)
      )
    },
    removeFromHistory(state, action: PayloadAction<string>) {
      state.searchHistory = state.searchHistory.filter((h) => h.id !== action.payload)
      if (state.user) {
        localStorage.setItem(
          `sc_history_${state.user.id}`,
          JSON.stringify(state.searchHistory)
        )
      }
    },
    clearHistory(state) {
      state.searchHistory = []
      if (state.user) {
        localStorage.removeItem(`sc_history_${state.user.id}`)
      }
    },
  },
})

export const authActions = authSlice.actions
export default authSlice.reducer
