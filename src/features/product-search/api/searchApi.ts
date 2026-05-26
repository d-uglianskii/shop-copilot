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

interface SerpItem {
  title?: string
  price?: string
  extracted_price?: number
  rating?: number
  reviews?: number
  source?: string
  link?: string
  product_link?: string
  thumbnail?: string
  snippet?: string
}

interface ApiSearchResult {
  products: Product[]
  reviews: Review[]
}

const SOURCE_CONFIG: Record<SourceKey, { domain: string; label: string; lang: string; gl: string }> = {
  flip:           { domain: 'flip.kz',         label: 'Flip.kz',         lang: 'ru', gl: 'ru' },
  technodom:      { domain: 'technodom.com',    label: 'Technodom',       lang: 'ru', gl: 'ru' },
  sulpak:         { domain: 'sulpak.kz',        label: 'Sulpak.kz',       lang: 'ru', gl: 'ru' },
  mechta:         { domain: 'mechta.kz',        label: 'Mechta.kz',       lang: 'ru', gl: 'ru' },
  arbuz:          { domain: 'arbuz.kz',         label: 'Arbuz.kz',        lang: 'ru', gl: 'ru' },
  small:          { domain: 'small.kz',         label: 'Small.kz',        lang: 'ru', gl: 'ru' },
  dns:            { domain: 'dns-shop.kz',      label: 'DNS Казахстан',   lang: 'ru', gl: 'ru' },
  olx_kz:         { domain: 'olx.kz',          label: 'OLX.kz',          lang: 'ru', gl: 'ru' },
  satu_kz:        { domain: 'satu.kz',         label: 'Satu.kz',         lang: 'ru', gl: 'ru' },
  leroymerlin_kz: { domain: 'leroymerlin.kz',  label: 'Leroy Merlin KZ', lang: 'ru', gl: 'ru' },
  aliexpress:     { domain: 'aliexpress.com',   label: 'AliExpress',      lang: 'en', gl: 'us' },
  temu:           { domain: 'temu.com',         label: 'Temu',            lang: 'en', gl: 'us' },
  shein:          { domain: 'shein.com',        label: 'Shein',           lang: 'en', gl: 'us' },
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

async function searchSource(query: string, key: SourceKey): Promise<TaggedResult[]> {
  const cfg = SOURCE_CONFIG[key]
  const results: TaggedResult[] = []

  // Попытка 1: google_shopping без site: (фильтруем по домену сами)
  const shopData = await serpFetch({
    engine: 'google_shopping',
    q: query,
    hl: cfg.lang,
    gl: cfg.gl,
    num: '8',
  })

  const shopItems = (shopData.shopping_results as SerpItem[] | undefined) ?? []
  const domainKey = cfg.domain.split('.')[0]

  shopItems.forEach(i => {
    const url = (i.product_link ?? i.link ?? i.source ?? '').toLowerCase()
    if (!url.includes(domainKey)) return
    results.push({
      title:    i.title ?? '',
      url:      i.product_link ?? i.link ?? '#',
      image:    i.thumbnail ?? '',
      price:    i.price ?? (i.extracted_price ? `₸${Math.round(i.extracted_price * 450).toLocaleString('ru-KZ')}` : ''),
      priceNum: i.extracted_price ?? 0,
      rating:   i.rating ?? 0,
      reviews:  i.reviews ?? 0,
      sourceKey: key,
    })
  })

  // Попытка 2: органика с site: (работает надёжнее чем shopping+site:)
  if (results.length < 2) {
    const orgData = await serpFetch({
      engine: 'google',
      q: `${query} site:${cfg.domain}`,
      hl: cfg.lang,
      gl: cfg.gl,
      num: '5',
    })
    const organic = (orgData.organic_results as SerpItem[] | undefined) ?? []
    organic.forEach(i => {
      const url = (i.link ?? '').toLowerCase()
      if (!url.includes(domainKey)) return
      results.push({
        title:    i.title ?? '',
        url:      i.link ?? '#',
        image:    i.thumbnail ?? '',
        price:    i.price ?? '',
        priceNum: 0,
        rating:   i.rating ?? 0,
        reviews:  i.reviews ?? 0,
        sourceKey: key,
      })
    })
  }

  return results.slice(0, 4)
}

export async function searchProductsApi(query: string, filters?: SearchFilters): Promise<ApiSearchResult> {
  const enabledKeys = filters
    ? (Object.keys(filters.sources) as SourceKey[]).filter(k => filters.sources[k])
    : (Object.keys(SOURCE_CONFIG) as SourceKey[])

  if (!enabledKeys.length) throw new Error('Выберите хотя бы один источник поиска')

  const batches = await Promise.all(enabledKeys.map(key => searchSource(query, key)))

  // Интерлив — чередуем источники
  const interleaved: TaggedResult[] = []
  for (let i = 0; i < 4; i++) {
    for (const batch of batches) {
      if (batch[i]) interleaved.push(batch[i])
    }
  }

  // Дедупликация
  const seen = new Set<string>()
  let deduped = interleaved.filter(r => {
    const k = r.title.toLowerCase().slice(0, 50)
    if (!k || seen.has(k)) return false
    seen.add(k)
    return true
  })

  // Фильтры
  if (filters) {
    deduped = deduped.filter(r => {
      if (r.priceNum > 0 && Math.round(r.priceNum * 450) > filters.maxPrice) return false
      if (filters.minRating > 0 && r.rating > 0 && r.rating < filters.minRating) return false
      if (filters.maxDeliveryDays !== null && getDeliveryDays(r.sourceKey) > filters.maxDeliveryDays) return false
      return true
    })
  }

  if (!deduped.length) throw new Error('Ничего не найдено. Попробуйте другой запрос или сбросьте фильтры.')

  const result = deduped.slice(0, 15)

  let minPrice = Infinity, minIdx = 0
  result.forEach((r, i) => {
    if (r.priceNum > 0 && r.priceNum < minPrice) { minPrice = r.priceNum; minIdx = i }
  })

  const products: Product[] = result.map((r, i) => ({
    id:           `p-${i}-${Math.random().toString(36).slice(2)}`,
    name:         r.title || 'Без названия',
    brand:        SOURCE_CONFIG[r.sourceKey].label,
    image:        r.image,
    rating:       r.rating || 4.5,
    reviewsCount: r.reviews,
    aiScore:      5,
    deliveryDays: getDeliveryDays(r.sourceKey),
    why:          [r.rating ? `Рейтинг ${r.rating} из 5` : 'Хороший рейтинг'],
    prices: [{
      store: SOURCE_CONFIG[r.sourceKey].label,
      price: r.price || 'Смотреть цену',
      url:   r.url,
      best:  i === minIdx && r.priceNum > 0,
    }],
  }))

  const reviews = result.slice(0, 6).map((r, i) => ({
    id: `rev-${i}`,
    author: AUTHOR_POOL[i % AUTHOR_POOL.length],
    initials: INITIALS_POOL[i % INITIALS_POOL.length],
    source: SOURCE_CONFIG[r.sourceKey].label,
    text: `${r.title}${r.rating ? `. Рейтинг ${r.rating}★` : ''}${r.price ? `. Цена: ${r.price}` : ''}.`,
    rating: r.rating || 5,
  }))

  return { products, reviews }
}
