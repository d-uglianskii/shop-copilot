import type { Product } from '@/entities/product'
import type { Review } from '@/entities/review'
import type { SourceKey } from '@/features/filters'
import { getDeliveryDays } from '@/shared/lib/deliveryDays'

// Извлекаем цену из snippet органики
function extractPriceFromSnippet(snippet: string): string {
  // Ищем паттерны цен в тексте
  const patterns = [
    /(\d[\d\s]{2,})\s*[₸тТ](?:енге|г)?/,
    /[₸]\s*(\d[\d\s]{2,})/,
    /(\d[\d\s]{2,})\s*руб/i,
    /цена[:\s]+(\d[\d\s]{2,})/i,
    /от\s+(\d[\d\s]{2,})/i,
    /(\d{4,})/,
  ]
  for (const p of patterns) {
    const m = snippet.match(p)
    if (m) {
      const num = parseInt((m[1] || m[0]).replace(/\s/g, ''))
      if (num >= 1000 && num <= 99999999) {
        // Если число маленькое (< 50000) — скорее всего в рублях, конвертируем в тенге
        const tenge = num < 50000 ? Math.round(num * 5.5) : num
        return `₸${tenge.toLocaleString('ru-KZ')}`
      }
    }
  }
  return ''
}

// Картинка с Unsplash по ключевым словам
function unsplashImage(query: string): string {
  const keywords = query.toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 2)
    .slice(0, 2)
    .join(',')
  const seed = Math.abs(query.split('').reduce((a, c) => a + c.charCodeAt(0), 0))
  return `https://source.unsplash.com/400x300/?${encodeURIComponent(keywords)}&sig=${seed}`
}


export interface SearchFilters {
  freeShipping: boolean; inStock: boolean
  sources: Record<SourceKey, boolean>; maxPrice: number
  minRating: number; kazakhstanSeller: boolean; maxDeliveryDays: number | null
}

interface SerpItem {
  title?: string; price?: string; extracted_price?: number
  rating?: number; reviews?: number; source?: string
  link?: string; product_link?: string; thumbnail?: string
  snippet?: string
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
  title: string; url: string; image: string; price: string
  priceNum: number; rating: number; reviews: number; sourceKey: SourceKey
}

async function fetchJSON(params: Record<string, string>): Promise<Record<string, unknown>> {
  try {
    const res = await fetch(`/serpapi/search.json?${new URLSearchParams(params)}`)
    if (!res.ok) return {}
    return await res.json() as Record<string, unknown>
  } catch { return {} }
}

function matchKey(url: string, source: string, keys: SourceKey[]): SourceKey | null {
  const hay = (url + ' ' + source).toLowerCase()
  for (const k of keys) if (hay.includes(SOURCE_CONFIG[k].domain)) return k
  return null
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
    if (!title) return
    const k = title.toLowerCase().slice(0, 50)
    if (seen.has(k)) return
    seen.add(k)
    results.push({ title, url, image, price: price || "Смотреть цену", priceNum, rating, reviews, sourceKey: key })
  }

  const promises: Promise<void>[] = []

  // KZ: один запрос органики с site: OR — gl=ru, hl=ru
  if (kzEnabled.length) {
    const siteFilter = kzEnabled.map(k => `site:${SOURCE_CONFIG[k].domain}`).join(' OR ')
    promises.push(
      fetchJSON({ engine: 'google', q: `${query} (${siteFilter})`, hl: 'ru', gl: 'ru', num: '20' })
        .then(data => {
          const items = (data.organic_results as SerpItem[] | undefined) ?? []
          for (const item of items) {
            const url = item.link ?? ''
            const key = matchKey(url, item.source ?? '', kzEnabled)
            if (!key) continue
            const orgPrice = item.price || extractPriceFromSnippet(item.snippet ?? '')
          const orgImage = item.thumbnail || unsplashImage(query)
          add(item.title ?? '', url, orgImage, orgPrice,
                0, item.rating ?? 0, item.reviews ?? 0, key)
          }
        })
    )

    // KZ shopping — русский запрос, русский регион
    promises.push(
      fetchJSON({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'ru', num: '20' })
        .then(data => {
          const items = (data.shopping_results as SerpItem[] | undefined) ?? []
          for (const item of items) {
            const url = item.product_link ?? item.link ?? ''
            const key = matchKey(url, item.source ?? '', kzEnabled)
            if (!key) continue
            const price = item.price ?? (item.extracted_price
              ? `₸${Math.round(item.extracted_price * 450).toLocaleString('ru-KZ')}` : '')
            add(item.title ?? '', url, item.thumbnail || unsplashImage(query), price,
                item.extracted_price ?? 0, item.rating ?? 0, item.reviews ?? 0, key)
          }
        })
    )
  }

  // CN: AliExpress и Temu — русский запрос работает лучше на en+us
  if (cnEnabled.length) {
    // Пробуем и русский и английский
    const enQuery = query // SerpAPI сам переводит для shopping
    promises.push(
      fetchJSON({ engine: 'google_shopping', q: enQuery, hl: 'en', gl: 'us', num: '20' })
        .then(data => {
          const items = (data.shopping_results as SerpItem[] | undefined) ?? []
          for (const item of items) {
            const url = item.product_link ?? item.link ?? ''
            const key = matchKey(url, item.source ?? '', cnEnabled)
            if (!key) continue
            const price = item.price ?? (item.extracted_price ? `$${item.extracted_price.toFixed(2)}` : '')
            add(item.title ?? '', url, item.thumbnail || unsplashImage(query), price,
                item.extracted_price ?? 0, item.rating ?? 0, item.reviews ?? 0, key)
          }
        })
    )
  }

  await Promise.all(promises)

  if (!results.length) throw new Error('Ничего не найдено. Попробуйте другой запрос.')

  let filtered = results
  if (filters) {
    filtered = results.filter(r => {
      if (r.priceNum > 0 && Math.round(r.priceNum * 450) > filters.maxPrice) return false
      if (filters.minRating > 0 && r.rating > 0 && r.rating < filters.minRating) return false
      if (filters.maxDeliveryDays !== null && getDeliveryDays(r.sourceKey) > filters.maxDeliveryDays) return false
      return true
    })
  }

  if (!filtered.length) throw new Error('Ничего не найдено.')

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
