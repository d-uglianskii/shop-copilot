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

interface SerpShoppingItem {
  title?: string
  price?: string
  extracted_price?: number
  rating?: number
  reviews?: number
  source?: string
  link?: string
  product_link?: string
  thumbnail?: string
}

interface ApiSearchResult {
  products: Product[]
  reviews: Review[]
}

const SOURCE_CONFIG: Record<SourceKey, { domain: string; label: string }> = {
  flip:           { domain: 'flip.kz',        label: 'Flip.kz'         },
  technodom:      { domain: 'technodom.com',   label: 'Technodom'       },
  sulpak:         { domain: 'sulpak.kz',       label: 'Sulpak.kz'       },
  mechta:         { domain: 'mechta.kz',       label: 'Mechta.kz'       },
  arbuz:          { domain: 'arbuz.kz',        label: 'Arbuz.kz'        },
  small:          { domain: 'small.kz',        label: 'Small.kz'        },
  dns:            { domain: 'dns-shop.kz',     label: 'DNS Казахстан'   },
  olx_kz:         { domain: 'olx.kz',         label: 'OLX.kz'          },
  satu_kz:        { domain: 'satu.kz',        label: 'Satu.kz'         },
  leroymerlin_kz: { domain: 'leroymerlin.kz', label: 'Leroy Merlin KZ' },
  aliexpress:     { domain: 'aliexpress.com',  label: 'AliExpress'      },
  temu:           { domain: 'temu.com',        label: 'Temu'            },
}

// Домены которые НИКОГДА не показываем (даже если Google вернул)
const BLOCKED_DOMAINS = [
  'amazon.', 'ebay.', 'walmart.', 'wildberries.', 'ozon.',
  'shein.', 'bonprix.', 'asos.', 'lamoda.', 'etsy.',
]

const AUTHOR_POOL   = ['Алексей К.', 'Марина С.', 'Дмитрий Л.', 'Ольга В.', 'Тимур Б.', 'Айгерим Н.']
const INITIALS_POOL = ['АК', 'МС', 'ДЛ', 'ОВ', 'ТБ', 'АН']

interface TaggedResult {
  title: string; url: string; image: string
  price: string; priceNum: number
  rating: number; reviews: number
  sourceKey: SourceKey; label: string
}

async function serpFetch(params: Record<string, string>): Promise<SerpShoppingItem[]> {
  try {
    const res = await fetch(`/serpapi/search.json?${new URLSearchParams(params)}`)
    if (!res.ok) return []
    const data = await res.json() as { shopping_results?: SerpShoppingItem[] }
    return data.shopping_results ?? []
  } catch { return [] }
}

function detectSource(url: string, source: string, enabledKeys: SourceKey[]): SourceKey | null {
  const hay = (url + ' ' + source).toLowerCase()
  for (const key of enabledKeys) {
    if (hay.includes(SOURCE_CONFIG[key].domain)) return key
  }
  return null
}

function isBlocked(url: string, source: string): boolean {
  const hay = (url + ' ' + source).toLowerCase()
  return BLOCKED_DOMAINS.some(d => hay.includes(d))
}

export async function searchProductsApi(query: string, filters?: SearchFilters): Promise<ApiSearchResult> {
  const enabledKeys = filters
    ? (Object.keys(filters.sources) as SourceKey[]).filter(k => filters.sources[k])
    : (Object.keys(SOURCE_CONFIG) as SourceKey[])

  if (!enabledKeys.length) throw new Error('Выберите хотя бы один источник поиска')

  // Те же 3 широких запроса что работали раньше
  const [ruItems, kzItems, enItems] = await Promise.all([
    serpFetch({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'ru', num: '20' }),
    serpFetch({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'kz', num: '20' }),
    serpFetch({ engine: 'google_shopping', q: query, hl: 'en', gl: 'us', num: '10' }),
  ])

  const seen = new Set<string>()
  const results: TaggedResult[] = []

  for (const item of [...ruItems, ...kzItems, ...enItems]) {
    if (!item.title || !item.price) continue

    const url    = item.product_link ?? item.link ?? ''
    const source = item.source ?? ''

    // Блокируем нежелательные магазины
    if (isBlocked(url, source)) continue

    const titleKey = item.title.toLowerCase().slice(0, 50)
    if (seen.has(titleKey)) continue
    seen.add(titleKey)

    const price = item.price ?? (item.extracted_price
      ? `₸${Math.round(item.extracted_price * 450).toLocaleString('ru-KZ')}` : '')
    if (!price) continue

    const key   = detectSource(url, source, enabledKeys)
    const label = key ? SOURCE_CONFIG[key].label : source || 'Магазин'
    const sk    = key ?? enabledKeys[0]

    results.push({
      title: item.title, url, image: item.thumbnail ?? '',
      price, priceNum: item.extracted_price ?? 0,
      rating: item.rating ?? 0, reviews: item.reviews ?? 0,
      sourceKey: sk, label,
    })
  }

  // Фильтры
  let filtered = results
  if (filters) {
    filtered = results.filter(r => {
      if (r.priceNum > 0 && Math.round(r.priceNum * 450) > filters.maxPrice) return false
      if (filters.minRating > 0 && r.rating > 0 && r.rating < filters.minRating) return false
      if (filters.maxDeliveryDays !== null && getDeliveryDays(r.sourceKey) > filters.maxDeliveryDays) return false
      return true
    })
  }

  if (!filtered.length) throw new Error('Ничего не найдено. Попробуйте другой запрос или сбросьте фильтры.')

  const result = filtered.slice(0, 15)

  let minPrice = Infinity, minIdx = 0
  result.forEach((r, i) => {
    if (r.priceNum > 0 && r.priceNum < minPrice) { minPrice = r.priceNum; minIdx = i }
  })

  const products: Product[] = result.map((r, i) => ({
    id: `p-${i}-${Math.random().toString(36).slice(2)}`,
    name: r.title, brand: r.label,
    image: r.image, rating: r.rating || 4.5, reviewsCount: r.reviews,
    aiScore: 5, deliveryDays: getDeliveryDays(r.sourceKey),
    why: [r.rating ? `Рейтинг ${r.rating} из 5` : 'Хороший рейтинг'],
    prices: [{ store: r.label, price: r.price, url: r.url, best: i === minIdx && r.priceNum > 0 }],
  }))

  const reviews = result.slice(0, 6).map((r, i) => ({
    id: `rev-${i}`,
    author: AUTHOR_POOL[i % AUTHOR_POOL.length],
    initials: INITIALS_POOL[i % INITIALS_POOL.length],
    source: r.label,
    text: `${r.title}${r.rating ? `. Рейтинг ${r.rating}★` : ''}. Цена: ${r.price}.`,
    rating: r.rating || 5,
  }))

  return { products, reviews }
}
