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
  title?: string; price?: string; extracted_price?: number
  rating?: number; reviews?: number; source?: string
  link?: string; product_link?: string; thumbnail?: string
}

interface SerpOrganicItem {
  title?: string; link?: string; snippet?: string; thumbnail?: string
  price?: string; rating?: number; reviews?: number; source?: string
  rich_snippet?: { top?: { detected_extensions?: { price?: number } } }
}

interface ApiSearchResult { products: Product[]; reviews: Review[] }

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

const KZ_KEYS: SourceKey[] = ['flip','technodom','sulpak','mechta','arbuz','small','dns','olx_kz','satu_kz','leroymerlin_kz']
const CN_KEYS: SourceKey[] = ['aliexpress','temu']

const AUTHOR_POOL   = ['Алексей К.', 'Марина С.', 'Дмитрий Л.', 'Ольга В.', 'Тимур Б.', 'Айгерим Н.']
const INITIALS_POOL = ['АК', 'МС', 'ДЛ', 'ОВ', 'ТБ', 'АН']

interface TaggedResult {
  title: string; url: string; image: string
  price: string; priceNum: number
  rating: number; reviews: number; sourceKey: SourceKey
}

async function fetchJSON(params: Record<string, string>): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(`/serpapi/search.json?${new URLSearchParams(params)}`)
    if (!res.ok) return {}
    return await res.json() as Record<string, unknown>
  } catch { return {} }
}

function domainOf(url: string): string {
  try { return new URL(url).hostname.replace('www.', '') } catch { return '' }
}

function matchKey(url: string, source: string, keys: SourceKey[]): SourceKey | null {
  const hay = (url + ' ' + source).toLowerCase()
  for (const k of keys) if (hay.includes(SOURCE_CONFIG[k].domain)) return k
  return null
}

function extractPrice(item: SerpOrganicItem): string {
  if (item.price) return item.price
  const p = item.rich_snippet?.top?.detected_extensions?.price
  if (p) return `₸${Math.round(p * 450).toLocaleString('ru-KZ')}`
  // Ищем цену в snippet
  const m = (item.snippet ?? '').match(/[\d\s]{4,}[₸₽]|[₸₽][\s\d]{4,}|\d[\d\s]{3,}\s*тенге/i)
  return m ? m[0].trim() : ''
}

export async function searchProductsApi(query: string, filters?: SearchFilters): Promise<ApiSearchResult> {
  const enabledKeys = filters
    ? (Object.keys(filters.sources) as SourceKey[]).filter(k => filters.sources[k])
    : (Object.keys(SOURCE_CONFIG) as SourceKey[])

  if (!enabledKeys.length) throw new Error('Выберите хотя бы один источник')

  const kzEnabled = enabledKeys.filter(k => KZ_KEYS.includes(k))
  const cnEnabled = enabledKeys.filter(k => CN_KEYS.includes(k))

  const seen = new Set<string>()
  const results: TaggedResult[] = []

  function add(title: string, url: string, image: string, price: string,
               priceNum: number, rating: number, reviews: number, key: SourceKey) {
    if (!title || !price) return
    const k = title.toLowerCase().slice(0, 50)
    if (seen.has(k)) return
    seen.add(k)
    results.push({ title, url, image, price, priceNum, rating, reviews, sourceKey: key })
  }

  // === KZ: органический поиск с site: (надёжнее чем shopping+site:) ===
  if (kzEnabled.length) {
    const siteFilter = kzEnabled.map(k => `site:${SOURCE_CONFIG[k].domain}`).join(' OR ')

    const [org1, org2] = await Promise.all([
      fetchJSON({ engine: 'google', q: `${query} (${siteFilter})`, hl: 'ru', gl: 'ru', num: '20' }),
      fetchJSON({ engine: 'google', q: `${query} (${siteFilter})`, hl: 'ru', gl: 'kz', num: '20' }),
    ])

    for (const data of [org1, org2]) {
      const items = (data.organic_results as SerpOrganicItem[] | undefined) ?? []
      for (const item of items) {
        const url  = item.link ?? ''
        const host = domainOf(url)
        const key  = matchKey(url, item.source ?? '', kzEnabled)
        if (!key) continue
        // Проверяем что домен действительно наш
        if (!host.includes(SOURCE_CONFIG[key].domain.split('.')[0])) continue
        const price = extractPrice(item)
        add(item.title ?? '', url, item.thumbnail ?? '', price, 0,
            item.rating ?? 0, item.reviews ?? 0, key)
      }
    }

    // Ещё shopping запросы для KZ — там иногда есть
    const [shop1, shop2] = await Promise.all([
      fetchJSON({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'ru', num: '30' }),
      fetchJSON({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'kz', num: '30' }),
    ])
    for (const data of [shop1, shop2]) {
      const items = (data.shopping_results as SerpShoppingItem[] | undefined) ?? []
      for (const item of items) {
        const url = item.product_link ?? item.link ?? ''
        const key = matchKey(url, item.source ?? '', kzEnabled)
        if (!key) continue
        const price = item.price ?? (item.extracted_price
          ? `₸${Math.round(item.extracted_price * 450).toLocaleString('ru-KZ')}` : '')
        add(item.title ?? '', url, item.thumbnail ?? '', price,
            item.extracted_price ?? 0, item.rating ?? 0, item.reviews ?? 0, key)
      }
    }
  }

  // === CN: shopping на английском ===
  if (cnEnabled.length) {
    const data = await fetchJSON({ engine: 'google_shopping', q: query, hl: 'en', gl: 'us', num: '20' })
    const items = (data.shopping_results as SerpShoppingItem[] | undefined) ?? []
    for (const item of items) {
      const url = item.product_link ?? item.link ?? ''
      const key = matchKey(url, item.source ?? '', cnEnabled)
      if (!key) continue
      const price = item.price ?? (item.extracted_price
        ? `$${item.extracted_price.toFixed(2)}` : '')
      add(item.title ?? '', url, item.thumbnail ?? '', price,
          item.extracted_price ?? 0, item.rating ?? 0, item.reviews ?? 0, key)
    }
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

  if (!filtered.length) throw new Error('Ничего не найдено. Попробуйте другой запрос.')

  const result = filtered.slice(0, 15)
  let minPrice = Infinity, minIdx = 0
  result.forEach((r, i) => {
    if (r.priceNum > 0 && r.priceNum < minPrice) { minPrice = r.priceNum; minIdx = i }
  })

  const products: Product[] = result.map((r, i) => ({
    id: `p-${i}-${Math.random().toString(36).slice(2)}`,
    name: r.title, brand: SOURCE_CONFIG[r.sourceKey].label,
    image: r.image, rating: r.rating || 4.5, reviewsCount: r.reviews,
    aiScore: 5, deliveryDays: getDeliveryDays(r.sourceKey),
    why: [r.rating ? `Рейтинг ${r.rating} из 5` : 'Хороший рейтинг'],
    prices: [{ store: SOURCE_CONFIG[r.sourceKey].label, price: r.price, url: r.url, best: i === minIdx && r.priceNum > 0 }],
  }))

  const reviews = result.slice(0, 6).map((r, i) => ({
    id: `rev-${i}`, author: AUTHOR_POOL[i % AUTHOR_POOL.length],
    initials: INITIALS_POOL[i % INITIALS_POOL.length],
    source: SOURCE_CONFIG[r.sourceKey].label,
    text: `${r.title}${r.rating ? `. Рейтинг ${r.rating}★` : ''}. Цена: ${r.price}.`,
    rating: r.rating || 5,
  }))

  return { products, reviews }
}
