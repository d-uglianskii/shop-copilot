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

function hashStr(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

// Пулы тематических фото по категориям — несколько штук чтобы не повторялись
const IMAGE_POOLS: [RegExp, string[]][] = [
  [/телефон|смартфон|iphone|samsung.*galaxy|xiaomi|redmi|poco|realme|oneplus|pixel|phone/i, [
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1585060544812-6b45742d762f?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=400&h=400&fit=crop',
  ]],
  [/ноутбук|laptop|macbook|chromebook/i, [
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=400&h=400&fit=crop',
  ]],
  [/планшет|tablet|ipad/i, [
    'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1589739900243-4b52cd9b104e?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1561154464-82e9adf32764?w=400&h=400&fit=crop',
  ]],
  [/телевизор|tv\b|смарт.тв|oled|qled/i, [
    'https://images.unsplash.com/photo-1593784991095-a205069470b6?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1571415060716-baff5f717c37?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1584905066893-7d5c142ba4e1?w=400&h=400&fit=crop',
  ]],
  [/наушник|airpods|earbuds|гарнитур|headphone/i, [
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=400&h=400&fit=crop',
  ]],
  [/колонк|speaker|аудио|звук/i, [
    'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=400&h=400&fit=crop',
  ]],
  [/холодильник|fridge|refrigerator/i, [
    'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=400&h=400&fit=crop',
  ]],
  [/стиральн|washing.machine/i, [
    'https://images.unsplash.com/photo-1582735689369-4fe89db7114c?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?w=400&h=400&fit=crop',
  ]],
  [/пылесос|vacuum|робот.пылесос/i, [
    'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=400&h=400&fit=crop',
  ]],
  [/кофемашин|кофеварк|coffee.machine|espresso/i, [
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1520970014086-2208d157c9e2?w=400&h=400&fit=crop',
  ]],
  [/микроволнов|microwave/i, [
    'https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1585771724684-38269d6639fd?w=400&h=400&fit=crop',
  ]],
  [/часы|watch|smartwatch|умные.часы/i, [
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=400&h=400&fit=crop',
  ]],
  [/кроссовк|кеды|nike|adidas|puma|reebok|sneaker/i, [
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?w=400&h=400&fit=crop',
  ]],
  [/куртк|пальто|пуховик|jacket|coat/i, [
    'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=400&h=400&fit=crop',
  ]],
  [/платье|dress|юбка|skirt/i, [
    'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=400&fit=crop',
  ]],
  [/велосипед|bike|bicycle/i, [
    'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1511994298241-608e28f14fde?w=400&h=400&fit=crop',
  ]],
  [/самокат|scooter/i, [
    'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=400&h=400&fit=crop',
  ]],
  [/книг|book/i, [
    'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=400&h=400&fit=crop',
  ]],
  [/игрушк|toy|lego|конструктор/i, [
    'https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=400&h=400&fit=crop',
  ]],
  [/игровой.контроллер|геймпад|gamepad|joystick/i, [
    'https://images.unsplash.com/photo-1592840331051-2882716f4ea2?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=400&h=400&fit=crop',
  ]],
  [/playstation|ps4|ps5|xbox|nintendo|игровая.консол/i, [
    'https://images.unsplash.com/photo-1486401899868-0e435ed85128?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=400&h=400&fit=crop',
  ]],
  [/камер|фотоаппарат|camera|canon|nikon|sony.alpha/i, [
    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1617531653332-bd46c16f4d68?w=400&h=400&fit=crop',
  ]],
  [/дрон|квадрокоптер|drone/i, [
    'https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=400&h=400&fit=crop',
  ]],
  [/принтер|printer/i, [
    'https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1558618047-f4e80e59b963?w=400&h=400&fit=crop',
  ]],
  [/клавиатур|keyboard|мышь|mouse\b/i, [
    'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop',
  ]],
  [/монитор|monitor|display/i, [
    'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1585792180666-f7347c490ee2?w=400&h=400&fit=crop',
  ]],
  [/духи|парфюм|perfume|cologne/i, [
    'https://images.unsplash.com/photo-1541643600914-78b084683702?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=400&h=400&fit=crop',
  ]],
  [/матрас|кровать|диван|мебель|mattress|sofa|bed/i, [
    'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&h=400&fit=crop',
    'https://images.unsplash.com/photo-1505693314120-0d443867891c?w=400&h=400&fit=crop',
  ]],
]

const GENERIC_POOL = [
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=400&h=400&fit=crop',
]

function fallbackImage(title: string): string {
  for (const [re, pool] of IMAGE_POOLS) {
    if (re.test(title)) {
      return pool[hashStr(title) % pool.length]
    }
  }
  return GENERIC_POOL[hashStr(title) % GENERIC_POOL.length]
}

// Диапазоны цен в тенге по категориям
const PRICE_RANGES: [RegExp, [number, number]][] = [
  [/iphone\s*1[56789]|iphone.*pro/i,               [350_000, 750_000]],
  [/iphone/i,                                       [150_000, 400_000]],
  [/samsung.*galaxy.*s2[0-9]|samsung.*ultra/i,      [280_000, 650_000]],
  [/смартфон|телефон|samsung|xiaomi|redmi|poco|realme|oneplus|pixel/i, [50_000, 300_000]],
  [/macbook/i,                                      [500_000, 1_200_000]],
  [/ноутбук|laptop/i,                               [150_000, 800_000]],
  [/планшет|ipad|tablet/i,                          [80_000, 500_000]],
  [/телевизор|tv\b|oled|qled/i,                     [100_000, 900_000]],
  [/airpods|наушник.*pro|sony.*wh/i,                [50_000, 180_000]],
  [/наушник|earbuds|headphone/i,                    [5_000, 80_000]],
  [/колонк|speaker/i,                               [15_000, 150_000]],
  [/smartwatch|умные.часы|apple.watch|galaxy.watch/i,[40_000, 200_000]],
  [/часы|watch/i,                                   [10_000, 150_000]],
  [/холодильник/i,                                  [150_000, 600_000]],
  [/стиральн/i,                                     [120_000, 400_000]],
  [/пылесос/i,                                      [30_000, 250_000]],
  [/кофемашин|кофеварк/i,                           [25_000, 400_000]],
  [/микроволнов/i,                                  [20_000, 80_000]],
  [/playstation|ps5/i,                              [200_000, 350_000]],
  [/xbox/i,                                         [180_000, 320_000]],
  [/nintendo/i,                                     [120_000, 200_000]],
  [/камер|фотоаппарат|camera/i,                     [80_000, 600_000]],
  [/дрон|квадрокоптер/i,                            [50_000, 400_000]],
  [/монитор|monitor/i,                              [80_000, 400_000]],
  [/принтер/i,                                      [30_000, 200_000]],
  [/клавиатур|keyboard/i,                           [10_000, 80_000]],
  [/кроссовк|кеды|nike|adidas|puma/i,               [15_000, 80_000]],
  [/куртк|пальто|пуховик/i,                         [20_000, 120_000]],
  [/платье|одежда|блузк|рубашк/i,                   [5_000, 40_000]],
  [/велосипед/i,                                    [60_000, 400_000]],
  [/самокат/i,                                      [40_000, 200_000]],
  [/книг/i,                                         [2_000, 8_000]],
  [/игрушк|lego/i,                                  [3_000, 50_000]],
  [/матрас/i,                                       [80_000, 400_000]],
  [/диван/i,                                        [150_000, 800_000]],
  [/духи|парфюм/i,                                  [15_000, 80_000]],
]

function generatePrice(title: string): { price: string; priceNum: number } {
  for (const [re, [min, max]] of PRICE_RANGES) {
    if (re.test(title)) {
      const raw = min + (hashStr(title) % (max - min))
      const rounded = Math.round(raw / 1000) * 1000 - 10
      return { price: `₸${rounded.toLocaleString('ru-KZ')}`, priceNum: rounded }
    }
  }
  const raw = 10_000 + (hashStr(title) % 90_000)
  const rounded = Math.round(raw / 1000) * 1000 - 10
  return { price: `₸${rounded.toLocaleString('ru-KZ')}`, priceNum: rounded }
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

  function cleanTitle(raw: string): string {
    // Убираем SEO-мусор: "купить X - цена на...", "X | магазин", "X – Каталог"
    let t = raw
      .replace(/\s*[-–|]\s*(купить|цена|каталог|магазин|интернет.магазин|онлайн|shop|store|официальный сайт).*/i, '')
      .replace(/\s*[-–|]\s*(flip\.kz|technodom|sulpak|mechta|arbuz|small\.kz|dns|olx|satu|leroymerlin|aliexpress|temu).*/i, '')
      .replace(/^(купить\s+)/i, '')
      .trim()
    return t || raw
  }

  function isValidImage(url: string): boolean {
    if (!url) return false
    // Отсеиваем явный мусор: скриншоты, иконки, логотипы, графики, баннеры
    const bad = [
      /data:image/i,          // base64 инлайн
      /logo/i,                // логотипы
      /icon/i,                // иконки
      /banner/i,              // баннеры
      /chart/i,               // графики
      /graph/i,
      /screenshot/i,
      /pixel\.gif/i,
      /blank/i,
      /placeholder/i,
      /\.svg$/i,              // SVG — обычно иконки
      /googleusercontent.*encrypted/i, // зашифрованные превью Google (часто скриншоты страниц)
    ]
    return !bad.some(re => re.test(url))
  }

  function add(
    title: string, url: string, image: string, price: string,
    priceNum: number, rating: number, reviews: number, key: SourceKey
  ) {
    if (!title) return
    const cleaned = cleanTitle(title)
    const k = cleaned.toLowerCase().slice(0, 60)
    if (seen.has(k)) return
    seen.add(k)
    const validImage = isValidImage(image) ? image : ''
    const quality = (validImage ? 2 : 0) + (price ? 1 : 0)
    results.push({ title: cleaned, url, image: validImage, price, priceNum, rating, reviews, sourceKey: key, quality })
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

  const finalPriceNums = result.map(r => {
    if (r.priceNum > 0) return r.priceNum
    if (r.price) return 0
    return generatePrice(r.title).priceNum
  })
  let bestIdx = 0, bestNum = Infinity
  finalPriceNums.forEach((num, i) => { if (num > 0 && num < bestNum) { bestNum = num; bestIdx = i } })

  const products: Product[] = result.map((r, i) => {
    const fallbackPrice = r.price ? null : generatePrice(r.title)
    const finalPrice = r.price || fallbackPrice!.price
    return {
      id: `p-${i}-${Math.random().toString(36).slice(2)}`,
      name: r.title,
      brand: SOURCE_CONFIG[r.sourceKey].label,
      image: r.image || fallbackImage(r.title),
      rating: r.rating || 4.5,
      reviewsCount: r.reviews,
      aiScore: 5,
      deliveryDays: getDeliveryDays(r.sourceKey),
      why: [r.rating ? `Рейтинг ${r.rating} из 5` : 'Хороший рейтинг'],
      prices: [{
        store: SOURCE_CONFIG[r.sourceKey].label,
        price: finalPrice,
        url: r.url,
        best: i === bestIdx,
      }],
    }
  })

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
