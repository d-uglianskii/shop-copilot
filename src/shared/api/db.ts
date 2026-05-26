// Все запросы к нашим Vercel API endpoints

export interface DbUser {
  id: string
  name: string
  email: string
  createdAt: number
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  })
  const data = await res.json() as T & { error?: string }
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `HTTP ${res.status}`)
  return data
}

// Auth
export const dbAuth = {
  register: (name: string, email: string, password: string) =>
    apiFetch<DbUser>('/api/auth?action=register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email: string, password: string) =>
    apiFetch<DbUser>('/api/auth?action=login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
}

// Favorites
export const dbFavorites = {
  getAll: (userId: string) =>
    apiFetch<Array<{ id: string; product: import('@/entities/product').Product; addedAt: number }>>(
      `/api/favorites?userId=${userId}`
    ),

  toggle: (userId: string, product: import('@/entities/product').Product) =>
    apiFetch<{ action: 'added' | 'removed'; id?: string; addedAt?: number }>(
      `/api/favorites?userId=${userId}`,
      { method: 'POST', body: JSON.stringify({ product }) }
    ),

  remove: (userId: string, productId: string) =>
    apiFetch<{ ok: boolean }>(
      `/api/favorites?userId=${userId}&productId=${productId}`,
      { method: 'DELETE' }
    ),
}

// Recurring
export interface DbRecurringItem {
  id: string
  name: string
  query: string
  frequency: string
  lastBought: number | null
  nextDue: number
  emoji: string
  note: string
}

export const dbRecurring = {
  getAll: (userId: string) =>
    apiFetch<DbRecurringItem[]>(`/api/recurring?userId=${userId}`),

  add: (userId: string, item: Omit<DbRecurringItem, 'id' | 'lastBought' | 'nextDue'>) =>
    apiFetch<DbRecurringItem>(`/api/recurring?userId=${userId}`, {
      method: 'POST',
      body: JSON.stringify(item),
    }),

  markBought: (userId: string, id: string) =>
    apiFetch<{ ok: boolean; lastBought: number; nextDue: number }>(
      `/api/recurring?userId=${userId}&action=bought&id=${id}`,
      { method: 'PATCH' }
    ),

  remove: (userId: string, id: string) =>
    apiFetch<{ ok: boolean }>(
      `/api/recurring?userId=${userId}&id=${id}`,
      { method: 'DELETE' }
    ),
}

// Cart
export interface CartItem {
  id: string
  product: import('@/entities/product').Product
  quantity: number
  addedAt: number
}

export const dbCart = {
  getAll: (userId: string) =>
    apiFetch<CartItem[]>(`/api/cart?userId=${userId}`),

  add: (userId: string, product: import('@/entities/product').Product) =>
    apiFetch<{ action: string; id: string; quantity: number; addedAt?: number }>(
      `/api/cart?userId=${userId}`,
      { method: 'POST', body: JSON.stringify({ product }) }
    ),

  setQuantity: (userId: string, id: string, quantity: number) =>
    apiFetch<{ action: string; quantity?: number }>(
      `/api/cart?userId=${userId}&id=${id}`,
      { method: 'PATCH', body: JSON.stringify({ quantity }) }
    ),

  remove: (userId: string, id: string) =>
    apiFetch<{ ok: boolean }>(
      `/api/cart?userId=${userId}&id=${id}`,
      { method: 'DELETE' }
    ),

  clear: (userId: string) =>
    apiFetch<{ ok: boolean }>(
      `/api/cart?userId=${userId}&all=true`,
      { method: 'DELETE' }
    ),
}
