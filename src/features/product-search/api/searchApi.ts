import type { Product } from '@/entities/product'
import type { Review } from '@/entities/review'
import type { SourceKey } from '@/features/filters'

export interface SearchFilters {
  freeShipping: boolean
  inStock: boolean
  sources: Record<SourceKey, boolean>
  maxPrice: number
  minRating: number
  kazakhstanSeller: boolean
}

interface SerpShoppingResult {
  title?: string
  price?: string
  extracted_price?: number
  rating?: number
  reviews?: number
  source?: string
  link?: string
  product_link?: string
  thumbnail?: string
  delivery?: string
  extensions?: string[]
}

interface ApiSearchResult {
  products: Product[]
  reviews: Review[]
}

const AUTHOR_POOL   = ['Алексей К.', 'Марина С.', 'Дмитрий Л.', 'Ольга В.', 'Тимур Б.', 'Айгерим Н.']
const INITIALS_POOL = ['АК', 'МС', 'ДЛ', 'ОВ', 'ТБ', 'АН']

const SOURCE_DOMAINS: Record<SourceKey, string> = {
  kaspi:     'kaspi.kz',
  aliexpress: 'aliexpress.com',
  temu:      'temu.com',
  amazon:    'amazon.com',
  shein:     'shein.com',
  flip:      'flip.kz',
  technodom: 'technodom.com',
  sulpak:    'sulpak.kz',
  mechta:    'mechta.kz',
  official:  '',
}

function isSource(source: string | undefined, key: SourceKey): boolean {
  const domain = SOURCE_DOMAINS[key]
  if (!domain) return false
  return (source ?? '').toLowerCase().includes(domain.split('.')[0])
}

function mapItem(item: SerpShoppingResult, i: number): Product {
  const source = item.source ?? 'Магазин'
  const priceKzt = item.extracted_price
    ? `₸${Math.round(item.extracted_price * 450).toLocaleString('ru-KZ')}`
    : item.price ?? 'Цена не указана'

  return {
    id: `p-${i}-${Math.random().toString(36).slice(2)}`,
    name: item.title ?? 'Без названия',
    brand: source,
    image: item.thumbnail ?? '',
    rating: item.rating ?? 4.5,
    reviewsCount: item.reviews ?? 0,
    aiScore: 5,
    why: [
      item.extensions?.[0] ?? (item.delivery ? `Доставка: ${item.delivery}` : 'Быстрая доставка'),
      item.rating ? `Рейтинг ${item.rating} из 5` : 'Высокий рейтинг',
      'Соответствует запросу',
    ],
    prices: [{
      store: source,
      price: priceKzt,
      url: item.product_link ?? item.link ?? '#',
      best: false,
    }],
  }
}

async function serpFetch(params: Record<string, string>): Promise<SerpShoppingResult[]> {
  try {
    const qs = new URLSearchParams(params)
    const res = await fetch(`/serpapi/search.json?${qs}`)
    if (!res.ok) return []
    const data = await res.json() as { shopping_results?: SerpShoppingResult[] }
    return data.shopping_results ?? []
  } catch {
    return []
  }
}

export async function searchProductsApi(
  query: string,
  filters?: SearchFilters,
): Promise<ApiSearchResult> {

  // 5 параллельных запросов — каждый бьёт в свой регион/источник
  const [r1, r2, r3, r4, r5] = await Promise.all([
    // 1. Глобальный US — Amazon, eBay, Best Buy и т.д. (самый богатый пул)
    serpFetch({ engine: 'google_shopping', q: query, hl: 'en', gl: 'us', num: '10' }),
    // 2. AliExpress напрямую
    serpFetch({ engine: 'google_shopping', q: `${query} site:aliexpress.com`, hl: 'en', gl: 'us', num: '10' }),
    // 3. Temu + Shein
    serpFetch({ engine: 'google_shopping', q: `${query} site:temu.com OR site:shein.com`, hl: 'en', gl: 'us', num: '10' }),
    // 4. Глобальный RU — Wildberries, Ozon и т.д. попадут сюда
    serpFetch({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'ru', num: '10' }),
    // 5. Kaspi + казахстанские нишевые
    serpFetch({ engine: 'google_shopping', q: `${query} kaspi OR flip OR technodom OR sulpak OR mechta`, hl: 'ru', gl: 'ru', num: '10' }),
  ])

  // Дедупликация по заголовку
  const seen = new Set<string>()
  const dedup = (arr: SerpShoppingResult[]) =>
    arr.filter((item) => {
      const key = (item.title ?? '').toLowerCase().slice(0, 50)
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })

  // Перемешиваем чтобы разные источники чередовались
  const all: SerpShoppingResult[] = []
  const maxLen = Math.max(r1.length, r2.length, r3.length, r4.length, r5.length)
  for (let i = 0; i < maxLen; i++) {
    if (r5[i]) all.push(r5[i]) // KZ первыми
    if (r4[i]) all.push(r4[i]) // RU вторыми
    if (r1[i]) all.push(r1[i]) // US глобал
    if (r2[i]) all.push(r2[i]) // AliExpress
    if (r3[i]) all.push(r3[i]) // Temu/Shein
  }

  let filtered = dedup(all)

  // === ФИЛЬТРЫ ===
  if (filters) {
    const enabledSources = (Object.keys(filters.sources) as SourceKey[]).filter(k => filters.sources[k])
    if (enabledSources.length < Object.keys(filters.sources).length) {
      filtered = filtered.filter(item =>
        enabledSources.some(k => isSource(item.source, k)) || enabledSources.includes('official')
      )
    }
    filtered = filtered.filter(item => {
      if (!item.extracted_price) return true
      return Math.round(item.extracted_price * 450) <= filters.maxPrice
    })
    if (filters.minRating > 0) {
      filtered = filtered.filter(item => (item.rating ?? 0) >= filters.minRating)
    }
    if (filters.freeShipping) {
      filtered = filtered.filter(item =>
        item.delivery?.toLowerCase().includes('free') ||
        item.extensions?.some(e => e.toLowerCase().includes('free shipping')) ||
        isSource(item.source, 'aliexpress')
      )
    }
  }

  const result = filtered.slice(0, 15)

  if (!result.length) {
    throw new Error('По выбранным фильтрам ничего не найдено. Попробуйте сбросить фильтры.')
  }

  // Лучшая цена
  let minPrice = Infinity, minIdx = 0
  result.forEach((item, i) => {
    const p = item.extracted_price ?? 0
    if (p > 0 && p < minPrice) { minPrice = p; minIdx = i }
  })

  const products = result.map((item, i) => {
    const p = mapItem(item, i)
    if (i === minIdx) {
      p.prices[0].best = true
      p.why[2] = 'Лучшая цена среди найденных'
    }
    return p
  })

  const reviews = result.slice(0, 6).map((item, i) => ({
    id: `review-${i}`,
    author: AUTHOR_POOL[i % AUTHOR_POOL.length],
    initials: INITIALS_POOL[i % INITIALS_POOL.length],
    source: item.source ?? 'Маркетплейс',
    text: `${item.title}${item.rating ? `. Рейтинг ${item.rating}★` : ''}${item.price ? `. Цена: ${item.price}` : ''}.`,
    rating: item.rating ?? 5,
  }))

  return { products, reviews }
}
