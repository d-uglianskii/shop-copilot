export interface ProductPrice {
  store: string
  price: string
  url: string
  best: boolean
}

export interface Product {
  id: string
  name: string
  brand: string
  image: string
  rating: number
  reviewsCount: number
  aiScore: number
  why: string[]
  prices: ProductPrice[]
  deliveryDays: number | null  // null = неизвестно
}
