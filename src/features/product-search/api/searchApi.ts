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

// Казахстанские и нишевые площадки
const SOURCE_DOMAINS: Record<SourceKey, string> = {
  kaspi:     'kaspi.kz',
  aliexpress: 'aliexpress.com',
  temu:      'temu.com',
  amazon:    'amazon.com',
  shein:     'shein.com',
  flip:      'flip.kz',          // казахстанский маркетплейс электроники
  technodom: 'technodom.com',    // техника KZ
  sulpak:    'sulpak.kz',        // электроника KZ
  mechta:    'mechta.kz',        // бытовая техника KZ
  official:  '',
}

function isSource(source: string | undefined, key: SourceKey): boolean {
  const domain = SOURCE_DOMAINS[key]
  if (!domain) return false
  const host = domain.split('.')[0]
  return (source ?? '').toLowerCase().includes(host)
}

function mapItem(item: SerpShoppingResult, i: number, idPrefix = ''): Product {
  const source = item.source ?? 'Магазин'
  const priceKzt = item.extracted_price
    ? `₸${Math.round(item.extracted_price * 450).toLocaleString('ru-KZ')}`
    : item.price ?? 'Цена не указана'

  return {
    id: `${idPrefix}product-${i}-${Date.now()}`,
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
  const qs = new URLSearchParams(params)
  const res = await fetch(`/serpapi/search.json?${qs}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error ?? `Ошибка ${res.status}`)
  }
  const data = await res.json() as { shopping_results?: SerpShoppingResult[] }
  return data.shopping_results ?? []
}

export async function searchProductsApi(
  query: string,
  filters?: SearchFilters,
): Promise<ApiSearchResult> {

  // 4 параллельных запроса: глобал + kaspi + китайские + KZ-нишевые
  const [globalR, kaspiR, chineseR, kzNicheR] = await Promise.allSettled([
    serpFetch({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'ru', num: '10' }),
    serpFetch({ engine: 'google_shopping', q: `${query} site:kaspi.kz`, hl: 'ru', gl: 'ru', num: '10' }),
    serpFetch({
      engine: 'google_shopping',
      q: `${query} site:aliexpress.com OR site:temu.com OR site:shein.com`,
      hl: 'en', gl: 'us', num: '10',
    }),
    serpFetch({
      engine: 'google_shopping',
      q: `${query} site:flip.kz OR site:technodom.com OR site:sulpak.kz OR site:mechta.kz`,
      hl: 'ru', gl: 'ru', num: '10',
    }),
  ])

  const global   = globalR.status   === 'fulfilled' ? globalR.value   : []
  const kaspi    = kaspiR.status    === 'fulfilled' ? kaspiR.value    : []
  const chinese  = chineseR.status  === 'fulfilled' ? chineseR.value  : []
  const kzNiche  = kzNicheR.status  === 'fulfilled' ? kzNicheR.value  : []

  // Дедупликация по title (первые 40 символов)
  const seen = new Set<string>()
  const dedup = (arr: SerpShoppingResult[]) =>
    arr.filter((item) => {
      const key = (item.title ?? '').toLowerCase().slice(0, 40)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

  // Приоритет: KZ-нишевые → kaspi → глобал → китайские
  const merged = dedup([...kzNiche, ...kaspi, ...global, ...chinese])

  // === ФИЛЬТРЫ ===
  let filtered = merged

  if (filters) {
    const enabledSources = (Object.keys(filters.sources) as SourceKey[]).filter(k => filters.sources[k])
    if (enabledSources.length < Object.keys(filters.sources).length) {
      filtered = filtered.filter(item =>
        enabledSources.some(k => isSource(item.source, k)) ||
        enabledSources.includes('official')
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

  // Берём до 15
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
