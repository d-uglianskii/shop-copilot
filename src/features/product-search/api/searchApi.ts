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

const AUTHOR_POOL    = ['Алексей К.', 'Марина С.', 'Дмитрий Л.', 'Ольга В.']
const INITIALS_POOL  = ['АК', 'МС', 'ДЛ', 'ОВ']

const SOURCE_DOMAINS: Record<SourceKey, string> = {
  kaspi:      'kaspi.kz',
  aliexpress: 'aliexpress.com',
  temu:       'temu.com',
  amazon:     'amazon.com',
  shein:      'shein.com',
  official:   '',
}

function isSource(source: string | undefined, key: SourceKey): boolean {
  const domain = SOURCE_DOMAINS[key]
  if (!domain) return false
  return (source ?? '').toLowerCase().includes(domain.split('.')[0])
}

function mapItem(item: SerpShoppingResult, i: number): Product {
  const source = item.source ?? 'Магазин'
  // Конвертируем USD → тенге (~450 KZT за $1)
  const priceKzt = item.extracted_price
    ? `₸${Math.round(item.extracted_price * 450).toLocaleString('ru-KZ')}`
    : item.price ?? 'Цена не указана'

  return {
    id: `product-${i}`,
    name: item.title ?? 'Без названия',
    brand: source,
    image: item.thumbnail ?? '',
    rating: item.rating ?? 4.5,
    reviewsCount: item.reviews ?? 0,
    aiScore: Math.max(1, 5 - Math.floor(i / 2)),
    why: [
      item.extensions?.[0] ?? (item.delivery ? `Доставка: ${item.delivery}` : 'Быстрая доставка'),
      item.rating ? `Рейтинг ${item.rating} из 5` : 'Высокий рейтинг',
      item.extracted_price && item.extracted_price < 20 ? 'Отличная цена' : 'Соответствует запросу',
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

function buildSiteFilter(sources: Record<SourceKey, boolean>): string {
  const enabled = (Object.keys(sources) as SourceKey[])
    .filter((k) => sources[k] && SOURCE_DOMAINS[k])
    .map((k) => `site:${SOURCE_DOMAINS[k]}`)
  return enabled.length ? enabled.join(' OR ') : ''
}

export async function searchProductsApi(
  query: string,
  filters?: SearchFilters,
): Promise<ApiSearchResult> {

  const siteFilter = filters ? buildSiteFilter(filters.sources) : ''

  // Всегда запрашиваем больше — потом режем после фильтрации
  const [globalItems, kaspiItems, chineseItems] = await Promise.allSettled([
    serpFetch({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'ru', num: '10' }),
    serpFetch({ engine: 'google_shopping', q: `${query} site:kaspi.kz`, hl: 'ru', gl: 'ru' }),
    serpFetch({
      engine: 'google_shopping',
      q: siteFilter
        ? `${query} ${siteFilter}`
        : `${query} site:aliexpress.com OR site:temu.com OR site:shein.com`,
      hl: 'en',
      gl: 'us',
      num: '10',
    }),
  ])

  const global  = globalItems.status  === 'fulfilled' ? globalItems.value  : []
  const kaspi   = kaspiItems.status   === 'fulfilled' ? kaspiItems.value   : []
  const chinese = chineseItems.status === 'fulfilled' ? chineseItems.value : []

  // Дедупликация по title
  const seen = new Set<string>()
  const dedup = (arr: SerpShoppingResult[]) =>
    arr.filter((item) => {
      const key = (item.title ?? '').toLowerCase().slice(0, 40)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

  const merged = dedup([...kaspi, ...global, ...chinese])

  // === ПРИМЕНЯЕМ ФИЛЬТРЫ ===
  let filtered = merged

  if (filters) {
    // Фильтр по источникам
    const enabledSources = (Object.keys(filters.sources) as SourceKey[]).filter(k => filters.sources[k])
    if (enabledSources.length < Object.keys(filters.sources).length) {
      filtered = filtered.filter(item =>
        enabledSources.some(k => isSource(item.source, k))
        || enabledSources.includes('official') // если official включён — пропускаем неизвестные
      )
    }

    // Фильтр по цене (переводим ₸ обратно для сравнения)
    filtered = filtered.filter(item => {
      if (!item.extracted_price) return true
      const kzt = Math.round(item.extracted_price * 450)
      return kzt <= filters.maxPrice
    })

    // Фильтр по рейтингу
    if (filters.minRating > 0) {
      filtered = filtered.filter(item =>
        (item.rating ?? 0) >= filters.minRating
      )
    }

    // Фильтр по бесплатной доставке
    if (filters.freeShipping) {
      filtered = filtered.filter(item =>
        item.delivery?.toLowerCase().includes('free') ||
        item.extensions?.some(e => e.toLowerCase().includes('free shipping')) ||
        isSource(item.source, 'aliexpress') // AliExpress обычно бесплатная
      )
    }
  }

  // Берём 3-5 штук стабильно
  const result = filtered.slice(0, 5)

  if (!result.length) {
    throw new Error('По выбранным фильтрам ничего не найдено. Попробуйте сбросить фильтры.')
  }

  // Помечаем лучшую цену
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

  const reviews = result.slice(0, 4).map((item, i) => ({
    id: `review-${i}`,
    author: AUTHOR_POOL[i % AUTHOR_POOL.length],
    initials: INITIALS_POOL[i % INITIALS_POOL.length],
    source: item.source ?? 'Google Shopping',
    text: `${item.title}${item.rating ? `. Рейтинг ${item.rating}★` : ''}${item.price ? `. Цена: ${item.price}` : ''}.`,
    rating: item.rating ?? 5,
  }))

  return { products, reviews }
}
