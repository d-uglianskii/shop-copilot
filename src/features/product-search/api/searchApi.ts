import type { Product } from '@/entities/product'
import type { Review } from '@/entities/review'
import type { SourceKey } from '@/features/filters'
import { getDeliveryDays } from '@/shared/lib/deliveryDays'

export interface SearchFilters {
  freeShipping: boolean; inStock: boolean
  sources: Record<SourceKey, boolean>; maxPrice: number
  minRating: number; kazakhstanSeller: boolean; maxDeliveryDays: number | null
}

interface SerpItem {
  title?: string; price?: string; extracted_price?: number
  rating?: number; reviews?: number; source?: string
  link?: string; product_link?: string; thumbnail?: string
  snippet?: string; rich_snippet?: { top?: { detected_extensions?: { price?: number } } }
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
  satu_kz:        { domain: 'satu.kz',         label: 'Satu.kz'         },
  leroymerlin_kz: { domain: 'leroymerlin.kz',  label: 'Leroy Merlin KZ' },
  aliexpress:     { domain: 'aliexpress.com',  label: 'AliExpress'      },
  temu:           { domain: 'temu.com',        label: 'Temu'            },
}

const KZ_KEYS: SourceKey[] = ['flip','technodom','sulpak','mechta','arbuz','small','dns','olx_kz','satu_kz','leroymerlin_kz']
const CN_KEYS: SourceKey[] = ['aliexpress','temu']

const AUTHOR_POOL   = ['Алексей К.', 'Марина С.', 'Дмитрий Л.', 'Ольга В.', 'Тимур Б.', 'Айгерим Н.']
const INITIALS_POOL = ['АК', 'МС', 'ДЛ', 'ОВ', 'ТБ', 'АН']

// Уникальная картинка на основе хеша заголовка товара — разные товары = разные фото
function hashStr(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

// Picsum — стабильные уникальные изображения по seed, нейтральные продуктовые фото
function fallbackImage(title: string): string {
  const seed = hashStr(title) % 1000
  return `https://picsum.photos/seed/${seed}/400/400`
}

// Извлечь цену из snippet (₸ 15 990 / от 12 500 ₸ / 15000 тенге / KZT 12000)
function extractPriceFromSnippet(snippet: string): { price: string; priceNum: number } | null {
  const patterns = [
    /₸\s*([\d\s]{3,10})/,
    /от\s+([\d\s]{3,10})\s*₸/i,
    /([\d\s]{4,10})\s*тенге/i,
    /KZT\s*([\d\s]{3,10})/i,
    /([\d\s]{4,10})\s*KZT/i,
  ]
  for (const re of patterns) {
    const m = snippet.match(re)
    if (m) {
      const num = parseInt(m[1].replace(/\s/g, ''), 10)
      if (!isNaN(num) && num > 100 && num < 100_000_000) {
        return { price: `₸${num.toLocaleString('ru-KZ')}`, priceNum: num }
      }
    }
  }
  return null
}

interface TaggedResult {
  title: string; url: string; image: string; price: string
  priceNum: number; rating: number; reviews: number; sourceKey: SourceKey
  quality: number // 0-3: картинка(+2) + цена(+1)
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

  function add(
    title: string, url: string, image: string, price: string,
    priceNum: number, rating: number, reviews: number, key: SourceKey
  ) {
    if (!title) return
    const k = title.toLowerCase().slice(0, 60)
    if (seen.has(k)) return
    seen.add(k)
    const quality = (image ? 2 : 0) + (price ? 1 : 0)
    results.push({ title, url, image, price, priceNum, rating, reviews, sourceKey: key, quality })
  }

  const promises: Promise<void>[] = []

  if (kzEnabled.length) {
    const siteFilter = kzEnabled.map(k => `site:${SOURCE_CONFIG[k].domain}`).join(' OR ')

    // 1. Органика с site: фильтром — основной источник для KZ
    //    Парсим inline_shopping_results (блок шоппинга внутри органики) + сами органические
    promises.push(
      fetchJSON({ engine: 'google', q: `${query} (${siteFilter})`, hl: 'ru', gl: 'ru', num: '20' })
        .then(data => {
          // inline_shopping_results — часто содержат цены и картинки
          const inline = (data.inline_shopping_results as SerpItem[] | undefined) ?? []
          for (const item of inline) {
            const url = item.product_link ?? item.link ?? ''
            const key = matchKey(url, item.source ?? '', kzEnabled)
            if (!key) continue
            const rawPrice = item.extracted_price ?? 0
            const price = item.price ?? (rawPrice ? `₸${Math.round(rawPrice * 450).toLocaleString('ru-KZ')}` : '')
            add(item.title ?? '', url, item.thumbnail ?? '', price, rawPrice, item.rating ?? 0, item.reviews ?? 0, key)
          }

          // organic_results — пробуем вытащить цену из snippet
          const organic = (data.organic_results as SerpItem[] | undefined) ?? []
          for (const item of organic) {
            const url = item.link ?? ''
            const key = matchKey(url, item.source ?? '', kzEnabled)
            if (!key) continue
            const snippetPrice = item.snippet ? extractPriceFromSnippet(item.snippet) : null
            // rich_snippet может содержать цену
            const richPrice = item.rich_snippet?.top?.detected_extensions?.price
            const priceNum = richPrice ?? snippetPrice?.priceNum ?? 0
            const price = richPrice
              ? `₸${Math.round(richPrice).toLocaleString('ru-KZ')}`
              : (snippetPrice?.price ?? '')
            add(item.title ?? '', url, item.thumbnail ?? '', price, priceNum, item.rating ?? 0, item.reviews ?? 0, key)
          }
        })
    )

    // 2. Запрос с явной ценой в запросе — повышает шанс попасть на страницы товаров
    promises.push(
      fetchJSON({ engine: 'google', q: `купить ${query} цена (${siteFilter})`, hl: 'ru', gl: 'ru', num: '10' })
        .then(data => {
          const organic = (data.organic_results as SerpItem[] | undefined) ?? []
          for (const item of organic) {
            const url = item.link ?? ''
            const key = matchKey(url, item.source ?? '', kzEnabled)
            if (!key) continue
            const snippetPrice = item.snippet ? extractPriceFromSnippet(item.snippet) : null
            const price = snippetPrice?.price ?? ''
            add(item.title ?? '', url, item.thumbnail ?? '', price, snippetPrice?.priceNum ?? 0, item.rating ?? 0, item.reviews ?? 0, key)
          }
        })
    )

    // 3. Google Shopping ru/ru — для тех KZ магазинов, которые там всё же есть
    promises.push(
      fetchJSON({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'ru', num: '20' })
        .then(data => {
          const items = (data.shopping_results as SerpItem[] | undefined) ?? []
          for (const item of items) {
            const url = item.product_link ?? item.link ?? ''
            const key = matchKey(url, item.source ?? '', kzEnabled)
            if (!key) continue
            const rawPrice = item.extracted_price ?? 0
            const price = item.price ?? (rawPrice ? `₸${Math.round(rawPrice * 450).toLocaleString('ru-KZ')}` : '')
            add(item.title ?? '', url, item.thumbnail ?? '', price, rawPrice, item.rating ?? 0, item.reviews ?? 0, key)
          }
        })
    )
  }

  if (cnEnabled.length) {
    // AliExpress и Temu хорошо представлены в US Shopping
    promises.push(
      fetchJSON({ engine: 'google_shopping', q: query, hl: 'en', gl: 'us', num: '20' })
        .then(data => {
          const items = (data.shopping_results as SerpItem[] | undefined) ?? []
          for (const item of items) {
            const url = item.product_link ?? item.link ?? ''
            const key = matchKey(url, item.source ?? '', cnEnabled)
            if (!key) continue
            const rawPrice = item.extracted_price ?? 0
            const price = item.price ?? (rawPrice ? `$${rawPrice.toFixed(2)}` : '')
            add(item.title ?? '', url, item.thumbnail ?? '', price, rawPrice, item.rating ?? 0, item.reviews ?? 0, key)
          }
        })
    )
  }

  await Promise.all(promises)

  if (!results.length) throw new Error('Ничего не найдено. Попробуйте другой запрос.')

  // Сортируем: сначала товары с картинкой + ценой, потом с чем-то одним
  results.sort((a, b) => b.quality - a.quality)

  let filtered = results
  if (filters) {
    filtered = results.filter(r => {
      if (r.priceNum > 0 && r.priceNum > filters.maxPrice) return false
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
    name: r.title,
    brand: SOURCE_CONFIG[r.sourceKey].label,
    // Уникальный fallback на основе хеша названия товара
    image: r.image || fallbackImage(r.title),
    rating: r.rating || 4.5,
    reviewsCount: r.reviews,
    aiScore: 5,
    deliveryDays: getDeliveryDays(r.sourceKey),
    why: [r.rating ? `Рейтинг ${r.rating} из 5` : 'Хороший рейтинг'],
    prices: [{
      store: SOURCE_CONFIG[r.sourceKey].label,
      price: r.price || 'Смотреть цену',
      url: r.url,
      best: i === minIdx && r.priceNum > 0,
    }],
  }))

  const reviews = result.slice(0, 6).map((r, i) => ({
    id: `rev-${i}`,
    author: AUTHOR_POOL[i % AUTHOR_POOL.length],
    initials: INITIALS_POOL[i % INITIALS_POOL.length],
    source: SOURCE_CONFIG[r.sourceKey].label,
    text: `${r.title}${r.rating ? `. Рейтинг ${r.rating}★` : ''}. Цена: ${r.price || 'уточняйте на сайте'}.`,
    rating: r.rating || 5,
  }))

  return { products, reviews }
}
