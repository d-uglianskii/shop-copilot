import type { Product } from '@/entities/product'
import type { Review } from '@/entities/review'
import type { SourceKey } from '@/features/filters'
import { getDeliveryDays } from '@/shared/lib/deliveryDays'

export interface SearchFilters {
  freeShipping: boolean; inStock: boolean
  sources: Record<SourceKey, boolean>; maxPrice: number
  minRating: number; kazakhstanSeller: boolean; maxDeliveryDays: number | null
}

interface SerpShoppingItem {
  title?: string; price?: string; extracted_price?: number
  rating?: number; reviews?: number; source?: string
  link?: string; product_link?: string; thumbnail?: string
}
interface SerpOrganicItem {
  title?: string; link?: string; thumbnail?: string
  price?: string; rating?: number; reviews?: number; source?: string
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

  const results: TaggedResult[] = []
  const seen = new Set<string>()

  function dedup(title: string): boolean {
    const k = title.toLowerCase().slice(0, 50)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  }

  // ── Шаг 1: Органика — находим URL товаров на KZ сайтах ──────────────
  interface OrgResult { title: string; url: string; sourceKey: SourceKey }
  const orgResults: OrgResult[] = []

  if (kzEnabled.length) {
    const siteFilter = kzEnabled.map(k => `site:${SOURCE_CONFIG[k].domain}`).join(' OR ')
    const orgData = await fetchJSON({
      engine: 'google', q: `купить ${query} (${siteFilter})`,
      hl: 'ru', gl: 'ru', num: '20',
    })
    const organic = (orgData.organic_results as SerpOrganicItem[] | undefined) ?? []
    for (const item of organic) {
      if (!item.title || !item.link) continue
      const key = matchKey(item.link, item.source ?? '', kzEnabled)
      if (!key) continue
      orgResults.push({ title: item.title, url: item.link, sourceKey: key })
    }
  }

  // ── Шаг 2: Shopping по названиям найденных товаров — получаем цены и картинки ──
  if (orgResults.length > 0) {
    // Берём уникальные короткие названия для shopping запросов
    const titles = [...new Set(orgResults.map(r => r.title.slice(0, 60)))]

    // Один shopping запрос с расширенным num для максимального охвата
    // Параллельно по батчам из 5 названий
    const batchSize = 5
    const batches: string[][] = []
    for (let i = 0; i < Math.min(titles.length, 15); i += batchSize) {
      batches.push(titles.slice(i, i + batchSize))
    }

    // Запускаем батчи параллельно + один общий запрос
    const shopResponses = await Promise.all([
      fetchJSON({ engine: 'google_shopping', q: query, hl: 'ru', gl: 'ru', num: '40' }),
      ...batches.map(batch =>
        fetchJSON({ engine: 'google_shopping', q: batch[0], hl: 'ru', gl: 'ru', num: '5' })
      ),
    ])

    // Индекс shopping результатов по нормализованному названию
    const shopIndex = new Map<string, SerpShoppingItem>()
    for (const resp of shopResponses) {
      const items = (resp.shopping_results as SerpShoppingItem[] | undefined) ?? []
      for (const item of items) {
        if (item.title) {
          shopIndex.set(item.title.toLowerCase().slice(0, 50), item)
        }
      }
    }

    // Мержим органику с данными из shopping
    for (const org of orgResults) {
      if (!dedup(org.title)) continue

      const orgKey = org.title.toLowerCase().slice(0, 50)

      // Ищем совпадение в shopping по похожести названия
      let shopMatch: SerpShoppingItem | undefined
      for (const [shopTitle, shopItem] of shopIndex) {
        const overlap = orgKey.split(' ').filter(w => w.length > 3 && shopTitle.includes(w)).length
        const totalWords = orgKey.split(' ').filter(w => w.length > 3).length
        if (totalWords > 0 && overlap / totalWords > 0.4) {
          shopMatch = shopItem
          break
        }
      }

      const price = shopMatch?.price
        ?? (shopMatch?.extracted_price
          ? `₸${Math.round(shopMatch.extracted_price * 450).toLocaleString('ru-KZ')}` : '')
      const image   = shopMatch?.thumbnail ?? ''
      const rating  = shopMatch?.rating ?? 0
      const reviews = shopMatch?.reviews ?? 0
      const priceNum = shopMatch?.extracted_price ?? 0

      // Показываем только если есть цена или это явная товарная страница
      if (!price && !image) continue

      results.push({
        title: org.title, url: org.url, image, price: price || 'Смотреть цену',
        priceNum, rating, reviews, sourceKey: org.sourceKey,
      })
    }
  }

  // ── Шаг 3: AliExpress / Temu через Shopping ─────────────────────────
  if (cnEnabled.length) {
    const cnData = await fetchJSON({
      engine: 'google_shopping', q: query, hl: 'en', gl: 'us', num: '20',
    })
    const items = (cnData.shopping_results as SerpShoppingItem[] | undefined) ?? []
    for (const item of items) {
      if (!item.title) continue
      const url = item.product_link ?? item.link ?? ''
      const key = matchKey(url, item.source ?? '', cnEnabled)
      if (!key) continue
      if (!dedup(item.title)) continue
      const price = item.price ?? (item.extracted_price ? `$${item.extracted_price.toFixed(2)}` : '')
      if (!price) continue
      results.push({
        title: item.title, url, image: item.thumbnail ?? '',
        price, priceNum: item.extracted_price ?? 0,
        rating: item.rating ?? 0, reviews: item.reviews ?? 0, sourceKey: key,
      })
    }
  }

  // ── Фильтры ──────────────────────────────────────────────────────────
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
    prices: [{
      store: SOURCE_CONFIG[r.sourceKey].label, price: r.price,
      url: r.url, best: i === minIdx && r.priceNum > 0,
    }],
  }))

  const reviews = result.slice(0, 6).map((r, i) => ({
    id: `rev-${i}`, author: AUTHOR_POOL[i % AUTHOR_POOL.length],
    initials: INITIALS_POOL[i % INITIALS_POOL.length],
    source: SOURCE_CONFIG[r.sourceKey].label,
    text: `${r.title}${r.rating ? `. Рейтинг ${r.rating}★` : ''}${r.price !== 'Смотреть цену' ? `. Цена: ${r.price}` : ''}.`,
    rating: r.rating || 5,
  }))

  return { products, reviews }
}
