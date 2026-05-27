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

// Unsplash fallback — берём первые 2 слова запроса как тему изображения
function unsplashFallback(query: string): string {
  const topic = encodeURIComponent(query.split(' ').slice(0, 3).join(' '))
  // Детерминированный seed на основе запроса — разные товары получают разные картинки
  const seed = Math.abs(query.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 1000
  return `https://images.unsplash.com/photo-${seed}?w=400&h=400&fit=crop&auto=format&q=60&sig=${seed}&topic=${topic}`
}

// Набор нейтральных product-плейсхолдеров по категориям ключевых слов
const CATEGORY_IMAGES: [RegExp, string][] = [
  [/телефон|смартфон|iphone|samsung|xiaomi|phone/i, 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&h=400&fit=crop&auto=format&q=60'],
  [/ноутбук|laptop|macbook|компьютер|pc/i,          'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop&auto=format&q=60'],
  [/телевизор|tv|смарт.тв/i,                        'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&h=400&fit=crop&auto=format&q=60'],
  [/наушник|airpods|гарнитур/i,                     'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop&auto=format&q=60'],
  [/холодильник|fridge/i,                           'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=400&h=400&fit=crop&auto=format&q=60'],
  [/стиральн|washing/i,                             'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400&h=400&fit=crop&auto=format&q=60'],
  [/кроссовк|обувь|nike|adidas|shoe/i,              'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop&auto=format&q=60'],
  [/одежда|куртка|пальто|платье|shirt|jacket/i,     'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=400&h=400&fit=crop&auto=format&q=60'],
  [/игрушк|toys|lego/i,                             'https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=400&h=400&fit=crop&auto=format&q=60'],
  [/книг|book/i,                                    'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=400&fit=crop&auto=format&q=60'],
  [/кофемашин|кофе|coffee/i,                        'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop&auto=format&q=60'],
  [/велосипед|bike|bicycle/i,                       'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=400&h=400&fit=crop&auto=format&q=60'],
  [/часы|watch/i,                                   'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop&auto=format&q=60'],
  [/планшет|tablet|ipad/i,                          'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&h=400&fit=crop&auto=format&q=60'],
  [/пылесос|vacuum/i,                               'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=400&h=400&fit=crop&auto=format&q=60'],
]

function getFallbackImage(title: string, query: string): string {
  const haystack = title + ' ' + query
  for (const [re, url] of CATEGORY_IMAGES) {
    if (re.test(haystack)) return url
  }
  // Общий product-плейсхолдер
  return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop&auto=format&q=60'
}

// Извлечь цену из snippet органики (напр. "от 15 990 ₸" / "₸12 500" / "12 500 тенге")
function extractPriceFromSnippet(snippet: string): { price: string; priceNum: number } | null {
  const patterns = [
    // ₸ 15 990 или ₸15990
    /₸\s*([\d\s]{3,})/,
    // от 15 990 ₸ или от 15990₸
    /от\s+([\d\s]{3,})\s*₸/i,
    // 15 990 тенге
    /([\d\s]{4,})\s*тенге/i,
    // 15 990 KZT
    /([\d\s]{4,})\s*KZT/i,
  ]
  for (const re of patterns) {
    const m = snippet.match(re)
    if (m) {
      const raw = m[1].replace(/\s/g, '')
      const num = parseInt(raw, 10)
      if (!isNaN(num) && num > 100) {
        return { price: `₸${num.toLocaleString('ru-KZ')}`, priceNum: num }
      }
    }
  }
  return null
}

interface TaggedResult {
  title: string; url: string; image: string; price: string
  priceNum: number; rating: number; reviews: number; sourceKey: SourceKey
  hasRealImage: boolean; hasRealPrice: boolean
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
    priceNum: number, rating: number, reviews: number, key: SourceKey,
    hasRealImage: boolean, hasRealPrice: boolean
  ) {
    if (!title) return
    const k = title.toLowerCase().slice(0, 50)
    if (seen.has(k)) return
    seen.add(k)
    results.push({ title, url, image, price, priceNum, rating, reviews, sourceKey: key, hasRealImage, hasRealPrice })
  }

  const promises: Promise<void>[] = []

  if (kzEnabled.length) {
    // 1. Google Shopping ru/ru — лучший источник цен и картинок для KZ магазинов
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
            const hasImg = !!item.thumbnail
            const hasPrice = !!price
            add(item.title ?? '', url, item.thumbnail ?? '', price,
                rawPrice, item.rating ?? 0, item.reviews ?? 0, key, hasImg, hasPrice)
          }
        })
    )

    // 2. Google Shopping en/us — некоторые KZ магазины индексируются здесь лучше
    promises.push(
      fetchJSON({ engine: 'google_shopping', q: query, hl: 'en', gl: 'us', num: '20' })
        .then(data => {
          const items = (data.shopping_results as SerpItem[] | undefined) ?? []
          for (const item of items) {
            const url = item.product_link ?? item.link ?? ''
            const key = matchKey(url, item.source ?? '', kzEnabled)
            if (!key) continue
            const rawPrice = item.extracted_price ?? 0
            const price = item.price ?? (rawPrice ? `₸${Math.round(rawPrice * 450).toLocaleString('ru-KZ')}` : '')
            const hasImg = !!item.thumbnail
            const hasPrice = !!price
            add(item.title ?? '', url, item.thumbnail ?? '', price,
                rawPrice, item.rating ?? 0, item.reviews ?? 0, key, hasImg, hasPrice)
          }
        })
    )

    // 3. Органика — дополнение, извлекаем цену из snippet
    const siteFilter = kzEnabled.map(k => `site:${SOURCE_CONFIG[k].domain}`).join(' OR ')
    promises.push(
      fetchJSON({ engine: 'google', q: `${query} (${siteFilter})`, hl: 'ru', gl: 'ru', num: '20' })
        .then(data => {
          const items = (data.organic_results as SerpItem[] | undefined) ?? []
          for (const item of items) {
            const url = item.link ?? ''
            const key = matchKey(url, item.source ?? '', kzEnabled)
            if (!key) continue
            const thumbnail = item.thumbnail ?? ''
            // Пробуем извлечь цену из snippet
            const snippetPrice = item.snippet ? extractPriceFromSnippet(item.snippet) : null
            const price = item.price ?? snippetPrice?.price ?? ''
            const priceNum = snippetPrice?.priceNum ?? 0
            const hasImg = !!thumbnail
            const hasPrice = !!price
            add(item.title ?? '', url, thumbnail, price,
                priceNum, item.rating ?? 0, item.reviews ?? 0, key, hasImg, hasPrice)
          }
        })
    )
  }

  if (cnEnabled.length) {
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
            const hasImg = !!item.thumbnail
            const hasPrice = !!price
            add(item.title ?? '', url, item.thumbnail ?? '', price,
                rawPrice, item.rating ?? 0, item.reviews ?? 0, key, hasImg, hasPrice)
          }
        })
    )
  }

  await Promise.all(promises)

  if (!results.length) throw new Error('Ничего не найдено. Попробуйте другой запрос.')

  // Сортируем: сначала те, у кого есть и картинка, и цена — потом только цена/картинка — потом остальные
  results.sort((a, b) => {
    const scoreA = (a.hasRealImage ? 2 : 0) + (a.hasRealPrice ? 1 : 0)
    const scoreB = (b.hasRealImage ? 2 : 0) + (b.hasRealPrice ? 1 : 0)
    return scoreB - scoreA
  })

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
    name: r.title,
    brand: SOURCE_CONFIG[r.sourceKey].label,
    // Если нет реальной картинки — ставим тематический fallback
    image: r.image || getFallbackImage(r.title, query),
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
