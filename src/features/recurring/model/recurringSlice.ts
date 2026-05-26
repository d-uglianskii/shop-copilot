import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export type Frequency = 'weekly' | 'biweekly' | 'monthly' | 'quarterly'

export interface RecurringItem {
  id: string
  name: string
  query: string
  frequency: Frequency
  lastBought: number | null
  nextDue: number
  emoji: string
  note: string
}

interface RecurringState {
  items: RecurringItem[]
}

const FREQ_DAYS: Record<Frequency, number> = {
  weekly: 7, biweekly: 14, monthly: 30, quarterly: 90,
}

const FREQ_LABELS: Record<Frequency, string> = {
  weekly: 'Каждую неделю', biweekly: 'Раз в 2 недели', monthly: 'Раз в месяц', quarterly: 'Раз в 3 месяца',
}

function calcNextDue(frequency: Frequency, lastBought: number | null): number {
  const from = lastBought ?? Date.now()
  return from + FREQ_DAYS[frequency] * 24 * 60 * 60 * 1000
}

function loadItems(): RecurringItem[] {
  try {
    return JSON.parse(localStorage.getItem('sc_recurring') ?? '[]') as RecurringItem[]
  } catch { return [] }
}

function saveItems(items: RecurringItem[]) {
  localStorage.setItem('sc_recurring', JSON.stringify(items))
}

const initialState: RecurringState = {
  items: loadItems(),
}

const recurringSlice = createSlice({
  name: 'recurring',
  initialState,
  reducers: {
    addItem(state, action: PayloadAction<Omit<RecurringItem, 'id' | 'lastBought' | 'nextDue'>>) {
      const item: RecurringItem = {
        ...action.payload,
        id: `rec-${Date.now()}`,
        lastBought: null,
        nextDue: calcNextDue(action.payload.frequency, null),
      }
      state.items.unshift(item)
      saveItems(state.items)
    },
    markBought(state, action: PayloadAction<string>) {
      const item = state.items.find(i => i.id === action.payload)
      if (item) {
        item.lastBought = Date.now()
        item.nextDue = calcNextDue(item.frequency, item.lastBought)
      }
      saveItems(state.items)
    },
    removeItem(state, action: PayloadAction<string>) {
      state.items = state.items.filter(i => i.id !== action.payload)
      saveItems(state.items)
    },
    updateFrequency(state, action: PayloadAction<{ id: string; frequency: Frequency }>) {
      const item = state.items.find(i => i.id === action.payload.id)
      if (item) {
        item.frequency = action.payload.frequency
        item.nextDue = calcNextDue(action.payload.frequency, item.lastBought)
      }
      saveItems(state.items)
    },
  },
})

export const recurringActions = recurringSlice.actions
export { FREQ_LABELS, FREQ_DAYS }
export default recurringSlice.reducer
