import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { dbCart, type CartItem } from '@/shared/api/db'
import type { Product } from '@/entities/product'

interface CartState {
  items: CartItem[]
  loading: boolean
}

export const fetchCart = createAsyncThunk('cart/fetch',
  async (userId: string) => dbCart.getAll(userId)
)

export const addToCart = createAsyncThunk('cart/add',
  async ({ userId, product }: { userId: string; product: Product }, { dispatch }) => {
    const result = await dbCart.add(userId, product)
    // После добавления перезагружаем корзину чтобы получить актуальный state
    dispatch(fetchCart(userId))
    return result
  }
)

export const updateQuantity = createAsyncThunk('cart/updateQuantity',
  async ({ userId, id, quantity }: { userId: string; id: string; quantity: number }, { dispatch }) => {
    await dbCart.setQuantity(userId, id, quantity)
    dispatch(fetchCart(userId))
  }
)

export const removeFromCart = createAsyncThunk('cart/remove',
  async ({ userId, id }: { userId: string; id: string }, { dispatch }) => {
    await dbCart.remove(userId, id)
    dispatch(fetchCart(userId))
  }
)

export const clearCart = createAsyncThunk('cart/clear',
  async (userId: string, { dispatch }) => {
    await dbCart.clear(userId)
    dispatch(fetchCart(userId))
  }
)

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [], loading: false } as CartState,
  reducers: {
    clearItems(state) { state.items = [] },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending,   (s) => { s.loading = true })
      .addCase(fetchCart.fulfilled, (s, a) => { s.loading = false; s.items = a.payload })
      .addCase(fetchCart.rejected,  (s) => { s.loading = false })
  },
})

export const cartActions = cartSlice.actions
export default cartSlice.reducer
