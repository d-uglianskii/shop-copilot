import type { Product } from '@/entities/product'
import type { Review } from '@/entities/review'
import type { SourceKey } from '@/features/filters'
import { getDeliveryDays } from '@/shared/lib/deliveryDays'

export interface SearchFilters {
  freeShipping: boolean
  inStock: boolean
  sources: Record<SourceKey, boolean>
  maxPrice: number
  minRating: number
  kazakhstanSeller: boolean
  maxDeliveryDays: number | null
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

const SOURCE_CONFIG: Record<SourceKey, { domain: string; label: string; lang: string; gl: string }> = {
  kaspi:      { domain: 'kaspi.kz',       label: 'Kaspi.kz',      lang: 'ru', gl: 'ru' },
  flip:       { domain: 'flip.kz',         label: 'Flip.kz',       lang: 'ru', gl: 'ru' },
  technodom:  { domain: 'technodom.com',   label: 'Technodom',     lang: 'ru', gl: 'ru' },
  sulpak:     { domain: 'sulpak.kz',       label: 'Sulpak.kz',     lang: 'ru', gl: 'ru' },
  mechta:     { domain: 'mechta.kz',       label: 'Mechta.kz',     lang: 'ru', gl: 'ru' },
  arbuz:      { domain: 'arbuz.kz',        label: 'Arbuz.kz',      lang: 'ru', gl: 'ru' },
  small:      { domain: 'small.kz',        label: 'Small.kz',      lang: 'ru', gl: 'ru' },
  kz_market:  { domain: 'market.kz',       label: 'Market.kz',     lang: 'ru', gl: 'ru' },
  chocolife:  { domain: 'chocolife.me',    label: 'Chocolife.me',  lang: 'ru', gl: 'ru' },
  dns:        { domain: 'dns-shop.kz',     label: 'DNS Казахстан', lang: 'ru', gl: 'ru' },
  aliexpress: { domain: 'aliexpress.com',  label: 'AliExpress',    lang: 'en', gl: 'us' },
  temu:       { domain: 'temu.com',        label: 'Temu',          lang: 'en', gl: 'us' },
  shein:      { domain: 'shein.com',       label: 'Shein',         lang: 'en', gl: 'us' },
  amazon:     { domain: 'amazon.com',      label: 'Amazon',        lang: 'en', gl: 'us' },
}

const AUTHOR_POOL   = ['Алексей К.', 'Марина С.', 'Дмитрий Л.', 'Ольга В.', 'Тимур Б.', 'Айгерим Н.']
const INITIALS_POOL = ['АК', 'МС', 'ДЛ', 'ОВ', 'ТБ', 'АН']

function mapItem(item: SerpShoppingResult, i: number, sourceKey: SourceKey): Product {
  const cfg = SOURCE_CONFIG[sourceKey]
  const priceKzt = item.extracted_price
    ? `₸${Math.round(item.extracted_price * 450).toLocaleString('ru-KZ')}`
    : item.price ?? 'Цена не указана'
  const deliveryDays = getDeliveryDays(sourceKey)

  return {
    id: `p-${i}-${Math.random().toString(36).slice(2)}`,
    name: item.title ?? 'Без названия',
    brand: cfg.label,
    image: item.thumbnail ?? '',
    rating: item.rating ?? 4.5,
    reviewsCount: item.reviews ?? 0,
    aiScore: 5,
    deliveryDays,
    why: [
      item.rating ? `Рейтинг ${item.rating} из 5` : 'Хороший рейтинг',
    ],
    prices: [{
      store: cfg.label,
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
  } catch { return [] }
}

function chunkSources(keys: SourceKey[]): SourceKey[][] {
  const chunks: SourceKey[][] = []
  for (let i = 0; i < keys.length; i += 3) chunks.push(keys.slice(i, i + 3))
  return chunks
}

export async function searchProductsApi(
  query: string,
  filters?: SearchFilters,
): Promise<ApiSearchResult> {
  const enabledKeys = filters
    ? (Object.keys(filters.sources) as SourceKey[]).filter(k => filters.sources[k])
    : (Object.keys(SOURCE_CONFIG) as SourceKey[])

  if (!enabledKeys.length) throw new Error('Выберите хотя бы один источник')

  const chunks = chunkSources(enabledKeys)

  const results = await Promise.all(
    chunks.map(chunk => {
      const siteFilter = chunk.map(k => `site:${SOURCE_CONFIG[k].domain}`).join(' OR ')
      const cfg = SOURCE_CONFIG[chunk[0]]
      return serpFetch({ engine: 'google_shopping', q: `${query} ${siteFilter}`, hl: cfg.lang, gl: cfg.gl, num: '10' })
    })
  )

  const allItems: Array<{ item: SerpShoppingResult; sourceKey: SourceKey }> = []
  results.forEach((batch, chunkIdx) => {
    batch.forEach(item => {
      const link = (item.product_link ?? item.link ?? item.source ?? '').toLowerCase()
      const matchedKey = chunks[chunkIdx].find(k => link.includes(SOURCE_CONFIG[k].domain.split('.')[0])) ?? chunks[chunkIdx][0]
      allItems.push({ item, sourceKey: matchedKey })
    })
  })

  const seen = new Set<string>()
  let filtered = allItems.filter(({ item }) => {
    const key = (item.title ?? '').toLowerCase().slice(0, 50)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })

  if (filters) {
    filtered = filtered.filter(({ item, sourceKey }) => {
      if (item.extracted_price && Math.round(item.extracted_price * 450) > filters.maxPrice) return false
      if (filters.minRating > 0 && (item.rating ?? 0) < filters.minRating) return false
      if (filters.maxDeliveryDays !== null && getDeliveryDays(sourceKey) > filters.maxDeliveryDays) return false
      return true
    })
  }

  if (!filtered.length) throw new Error('По выбранным фильтрам ничего не найдено. Попробуйте сбросить фильтры.')

  const result = filtered.slice(0, 15)

  let minPrice = Infinity, minIdx = 0
  result.forEach(({ item }, i) => {
    const p = item.extracted_price ?? 0
    if (p > 0 && p < minPrice) { minPrice = p; minIdx = i }
  })

  const products = result.map(({ item, sourceKey }, i) => {
    const p = mapItem(item, i, sourceKey)
    if (i === minIdx) p.prices[0].best = true
    return p
  })

  const reviews = result.slice(0, 6).map(({ item, sourceKey }, i) => ({
    id: `review-${i}`,
    author: AUTHOR_POOL[i % AUTHOR_POOL.length],
    initials: INITIALS_POOL[i % INITIALS_POOL.length],
    source: SOURCE_CONFIG[sourceKey].label,
    text: `${item.title}${item.rating ? `. Рейтинг ${item.rating}★` : ''}${item.price ? `. Цена: ${item.price}` : ''}.`,
    rating: item.rating ?? 5,
  }))

  return { products, reviews }
}
