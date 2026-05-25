import type { Product } from '@/entities/product'
import type { Review } from '@/entities/review'

const SERPAPI_KEY = import.meta.env.VITE_SERPAPI_KEY as string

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

const AUTHOR_POOL = ['Алексей К.', 'Марина С.', 'Дмитрий Л.', 'Ольга В.']
const INITIALS_POOL = ['АК', 'МС', 'ДЛ', 'ОВ']

// Источники, которые хотим видеть обязательно
const CHINESE_SOURCES = ['aliexpress', 'temu', 'shein', 'dhgate', 'banggood', 'gearbest', 'wish']

function isChineseSource(source?: string): boolean {
  if (!source) return false
  const s = source.toLowerCase()
  return CHINESE_SOURCES.some((cs) => s.includes(cs))
}

function mapItem(item: SerpShoppingResult, i: number): Product {
  const priceStr = item.price
    ?? (item.extracted_price ? `$${item.extracted_price.toFixed(2)}` : 'Цена не указана')
  const url = item.product_link ?? item.link ?? '#'
  const source = item.source ?? 'Магазин'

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
      isChineseSource(source) ? 'Низкие цены от производителя' : 'Соответствует запросу',
    ],
    prices: [{ store: source, price: priceStr, url, best: false }],
  }
}

async function serpFetch(params: Record<string, string>): Promise<SerpShoppingResult[]> {
  const qs = new URLSearchParams({ ...params, api_key: SERPAPI_KEY })
  const res = await fetch(`/serpapi/search.json?${qs}`)
  if (!res.ok) throw new Error(`SerpAPI HTTP ${res.status}`)
  const data = await res.json() as { shopping_results?: SerpShoppingResult[] }
  return data.shopping_results ?? []
}

export async function searchProductsApi(query: string): Promise<ApiSearchResult> {
  if (!SERPAPI_KEY) throw new Error('VITE_SERPAPI_KEY не задан в .env')

  // Параллельно шлём 3 запроса:
  // 1. Глобальный Google Shopping (Amazon, eBay, обычные магазины)
  // 2. AliExpress напрямую через site:
  // 3. Temu + другие китайские через site:
  const [globalItems, aliItems, temuItems] = await Promise.allSettled([
    serpFetch({ engine: 'google_shopping', q: query, hl: 'en', gl: 'us' }),
    serpFetch({
      engine: 'google_shopping',
      q: `${query} site:aliexpress.com`,
      hl: 'en',
      gl: 'us',
    }),
    serpFetch({
      engine: 'google_shopping',
      q: `${query} site:temu.com OR site:shein.com OR site:dhgate.com`,
      hl: 'en',
      gl: 'us',
    }),
  ])

  const global = globalItems.status === 'fulfilled' ? globalItems.value : []
  const ali = aliItems.status === 'fulfilled' ? aliItems.value : []
  const temu = temuItems.status === 'fulfilled' ? temuItems.value : []

  // Разделяем global на китайские и обычные
  const globalChinese = global.filter((i) => isChineseSource(i.source))
  const globalOther = global.filter((i) => !isChineseSource(i.source))

  // Собираем: сначала обычные (2 шт), потом китайские из всех источников
  const chinesePool = [...ali, ...temu, ...globalChinese]

  // Убираем дубли по title
  const seen = new Set<string>()
  const dedup = (arr: SerpShoppingResult[]) =>
    arr.filter((item) => {
      const key = (item.title ?? '').toLowerCase().slice(0, 40)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

  const regular = dedup(globalOther).slice(0, 2)
  const chinese = dedup(chinesePool).slice(0, 4)

  const merged = [...regular, ...chinese]

  if (!merged.length) throw new Error('Товары не найдены. Попробуйте другой запрос.')

  // Помечаем лучшую цену
  let minPrice = Infinity
  let minIdx = 0
  merged.forEach((item, i) => {
    const p = item.extracted_price ?? 0
    if (p > 0 && p < minPrice) { minPrice = p; minIdx = i }
  })
  const products = merged.map((item, i) => {
    const p = mapItem(item, i)
    if (i === minIdx) {
      p.prices[0].best = true
      p.why[2] = 'Лучшая цена среди найденных'
    }
    return p
  })

  const reviews = merged.slice(0, 4).map((item, i) => ({
    id: `review-${i}`,
    author: AUTHOR_POOL[i % AUTHOR_POOL.length],
    initials: INITIALS_POOL[i % INITIALS_POOL.length],
    source: item.source ?? 'Google Shopping',
    text: `${item.title}${item.rating ? `. Рейтинг ${item.rating}★` : ''}${item.price ? `. Цена: ${item.price}` : ''}.`,
    rating: item.rating ?? 5,
  }))

  return { products, reviews }
}
