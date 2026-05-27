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

const AUTHOR_POOL   = ['Алексей К.', 'Марина С.', 'Дмитрий Л.', 'Ольга В.', 'Тимур Б.', 'Айгерим Н.']
const INITIALS_POOL = ['АК', 'МС', 'ДЛ', 'ОВ', 'ТБ', 'АН']

interface TaggedResult {
  title: string; url: string; image: string
  price: string; priceNum: number
  rating: number; reviews: number; sourceKey: SourceKey
}

async function serpFetch(params: Record<string, string>): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(`/serpapi/search.json?${new URLSearchParams(params)}`)
    if (!res.ok) return {}
    return await res.json() as Record<string, unknown>
  } catch { return {} }
}

function detectSourceKey(url: string): SourceKey | null {
  const u = url.toLowerCase()
  for (const [key, cfg] of Object.entries(SOURCE_CONFIG) as [SourceKey, { domain: string; label: string }][]) {
    if (u.includes(cfg.domain)) return key
  }
  return null
}

export async function searchProductsApi(query: string, filters?: SearchFilters): Promise<ApiSearchResult> {
  const enabledKeys = filters
    ? (Object.keys(filters.sources) as SourceKey[]).filter(k => filters.sources[k])
    : (Object.keys(SOURCE_CONFIG) as SourceKey[])

  if (!enabledKeys.length) throw new Error('Выберите хотя бы один источник поиска')

  const enabledDomains = enabledKeys.map(k => SOURCE_CONFIG[k].domain)

  // Один широкий shopping запрос на русском — берём всё что есть
  // Второй на английском для Temu/AliExpress
  const kzEnabled   = enabledKeys.filter(k => !['aliexpress','temu'].includes(k))
  const cnEnabled   = enabledKeys.filter(k => ['aliexpress','temu'].includes(k))

  const requests: Promise<Record<string, unknown>>[] = []

  // KZ запросы — русский, несколько страниц
  if (kzEnabled.length) {
    requests.push(serpFetch({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'ru', num: '20' }))
    requests.push(serpFetch({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'kz', num: '20' }))
  }

  // CN запросы — английский
  if (cnEnabled.length) {
    requests.push(serpFetch({ engine: 'google_shopping', q: query, hl: 'en', gl: 'us', num: '20' }))
  }

  const responses = await Promise.all(requests)

  // Собираем все товары, фильтруем по включённым доменам
  const all: TaggedResult[] = []
  const seen = new Set<string>()

  for (const data of responses) {
    const items = (data.shopping_results as SerpShoppingItem[] | undefined) ?? []
    for (const item of items) {
      const url = item.product_link ?? item.link ?? ''
      const sourceUrl = url || (item.source ?? '')
      const key = detectSourceKey(sourceUrl)

      // Только из включённых источников
      if (!key || !enabledDomains.includes(SOURCE_CONFIG[key].domain)) continue

      const price = item.price ?? (item.extracted_price
        ? `₸${Math.round(item.extracted_price * 450).toLocaleString('ru-KZ')}`
        : '')
      if (!price) continue // без цены не показываем

      const titleKey = (item.title ?? '').toLowerCase().slice(0, 50)
      if (!titleKey || seen.has(titleKey)) continue
      seen.add(titleKey)

      all.push({
        title:    item.title ?? '',
        url:      url || '#',
        image:    item.thumbnail ?? '',
        price,
        priceNum: item.extracted_price ?? 0,
        rating:   item.rating ?? 0,
        reviews:  item.reviews ?? 0,
        sourceKey: key,
      })
    }
  }

  // Если результатов мало — пробуем органику для KZ источников
  if (all.length < 5 && kzEnabled.length) {
    const orgData = await serpFetch({
      engine: 'google',
      q: query,
      hl: 'ru',
      gl: 'ru',
      num: '20',
    })
    const organic = (orgData.organic_results as Array<{
      title?: string; link?: string; thumbnail?: string; price?: string; rating?: number; reviews?: number
    }> | undefined) ?? []

    for (const item of organic) {
      const url = item.link ?? ''
      const key = detectSourceKey(url)
      if (!key || !enabledDomains.includes(SOURCE_CONFIG[key].domain)) continue
      const price = item.price ?? ''
      if (!price) continue
      const titleKey = (item.title ?? '').toLowerCase().slice(0, 50)
      if (!titleKey || seen.has(titleKey)) continue
      seen.add(titleKey)
      all.push({
        title:    item.title ?? '',
        url,
        image:    item.thumbnail ?? '',
        price,
        priceNum: 0,
        rating:   item.rating ?? 0,
        reviews:  item.reviews ?? 0,
        sourceKey: key,
      })
    }
  }

  // Применяем фильтры
  let filtered = all
  if (filters) {
    filtered = all.filter(r => {
      if (r.priceNum > 0 && Math.round(r.priceNum * 450) > filters.maxPrice) return false
      if (filters.minRating > 0 && r.rating > 0 && r.rating < filters.minRating) return false
      if (filters.maxDeliveryDays !== null && getDeliveryDays(r.sourceKey) > filters.maxDeliveryDays) return false
      return true
    })
  }

  if (!filtered.length) throw new Error('Ничего не найдено. Попробуйте другой запрос или сбросьте фильтры.')

  // Интерлив по источникам
  const bySource = new Map<SourceKey, TaggedResult[]>()
  for (const r of filtered) {
    if (!bySource.has(r.sourceKey)) bySource.set(r.sourceKey, [])
    bySource.get(r.sourceKey)!.push(r)
  }

  const interleaved: TaggedResult[] = []
  const maxRounds = 5
  for (let i = 0; i < maxRounds; i++) {
    for (const items of bySource.values()) {
      if (items[i]) interleaved.push(items[i])
    }
  }

  const result = interleaved.slice(0, 15)

  let minPrice = Infinity, minIdx = 0
  result.forEach((r, i) => {
    if (r.priceNum > 0 && r.priceNum < minPrice) { minPrice = r.priceNum; minIdx = i }
  })

  const products: Product[] = result.map((r, i) => ({
    id:           `p-${i}-${Math.random().toString(36).slice(2)}`,
    name:         r.title,
    brand:        SOURCE_CONFIG[r.sourceKey].label,
    image:        r.image,
    rating:       r.rating || 4.5,
    reviewsCount: r.reviews,
    aiScore:      5,
    deliveryDays: getDeliveryDays(r.sourceKey),
    why:          [r.rating ? `Рейтинг ${r.rating} из 5` : 'Хороший рейтинг'],
    prices: [{ store: SOURCE_CONFIG[r.sourceKey].label, price: r.price, url: r.url, best: i === minIdx && r.priceNum > 0 }],
  }))

  const reviews = result.slice(0, 6).map((r, i) => ({
    id: `rev-${i}`,
    author: AUTHOR_POOL[i % AUTHOR_POOL.length],
    initials: INITIALS_POOL[i % INITIALS_POOL.length],
    source: SOURCE_CONFIG[r.sourceKey].label,
    text: `${r.title}${r.rating ? `. Рейтинг ${r.rating}★` : ''}. Цена: ${r.price}.`,
    rating: r.rating || 5,
  }))

  return { products, reviews }
}
