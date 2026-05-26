import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { dbRecurring, type DbRecurringItem } from '@/shared/api/db'

export type Frequency = 'weekly' | 'biweekly' | 'monthly' | 'quarterly'

export interface RecurringItem extends DbRecurringItem {
  frequency: Frequency
}

export const FREQ_LABELS: Record<Frequency, string> = {
  weekly: 'Каждую неделю',
  biweekly: 'Раз в 2 недели',
  monthly: 'Раз в месяц',
  quarterly: 'Раз в 3 месяца',
}

interface RecurringState {
  items: RecurringItem[]
  loading: boolean
}

// Thunks
export const fetchRecurring = createAsyncThunk(
  'recurring/fetch',
  async (userId: string) => {
    const items = await dbRecurring.getAll(userId)
    return items as RecurringItem[]
  }
)

export const addRecurring = createAsyncThunk(
  'recurring/add',
  async ({ userId, item }: { userId: string; item: Omit<RecurringItem, 'id' | 'lastBought' | 'nextDue'> }) => {
    const created = await dbRecurring.add(userId, item)
    return created as RecurringItem
  }
)

export const markBought = createAsyncThunk(
  'recurring/markBought',
  async ({ userId, id }: { userId: string; id: string }) => {
    const result = await dbRecurring.markBought(userId, id)
    return { id, lastBought: result.lastBought, nextDue: result.nextDue }
  }
)

export const deleteRecurring = createAsyncThunk(
  'recurring/delete',
  async ({ userId, id }: { userId: string; id: string }) => {
    await dbRecurring.remove(userId, id)
    return id
  }
)

const recurringSlice = createSlice({
  name: 'recurring',
  initialState: { items: [], loading: false } as RecurringState,
  reducers: {
    clearItems(state) { state.items = [] },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRecurring.pending,   (s) => { s.loading = true })
      .addCase(fetchRecurring.fulfilled, (s, a) => { s.loading = false; s.items = a.payload })
      .addCase(fetchRecurring.rejected,  (s) => { s.loading = false })

      .addCase(addRecurring.fulfilled, (s, a) => { s.items.unshift(a.payload) })

      .addCase(markBought.fulfilled, (s, a: PayloadAction<{ id: string; lastBought: number; nextDue: number }>) => {
        const item = s.items.find(i => i.id === a.payload.id)
        if (item) {
          item.lastBought = a.payload.lastBought
          item.nextDue    = a.payload.nextDue
        }
      })

      .addCase(deleteRecurring.fulfilled, (s, a) => {
        s.items = s.items.filter(i => i.id !== a.payload)
      })
  },
})

export const recurringActions = recurringSlice.actions
export default recurringSlice.reducer
