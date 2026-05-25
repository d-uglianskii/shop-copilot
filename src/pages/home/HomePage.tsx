import { Navbar } from '@/widgets/navbar'
import { SearchBar } from '@/widgets/search-bar'
import { CategoryGrid } from '@/widgets/category-grid'
import { TrendingRecommendations } from '@/widgets/trending'
import { Chip } from '@/shared/ui/chip'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '@/app/providers/hooks'
import { fetchProducts } from '@/features/product-search'
import styles from './HomePage.module.css'

const QUICK_CHIPS = [
  'водонепроницаемая куртка для горных походов',
  'белые кроссовки для ежедневной носки',
  'кресло для офиса при болях в спине',
  'рюкзак для ручной клади в самолёт',
  'беспроводные наушники с шумоподавлением',
]

export function HomePage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const handleChip = (text: string) => {
    dispatch(fetchProducts(text))
    navigate(`/results?q=${encodeURIComponent(text)}`)
  }

  return (
    <div className={styles.page}>
      <Navbar />
      <main>
        <section className={styles.hero}>
          <h1 className={styles.headline}>
            Найдите нужный товар,<br />а не просто результаты поиска
          </h1>
          <p className={styles.sub}>
            Опишите что вам нужно — AI найдёт лучшие варианты<br />
            с разных маркетплейсов, магазинов и проверенных отзывов
          </p>
          <div className={styles.badge}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="#5B4FCF">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            ShopCopilot
          </div>

          <div className={styles.searchWrap}>
            <SearchBar />
          </div>

          <div className={styles.chips}>
            {QUICK_CHIPS.map((chip) => (
              <Chip key={chip} label={chip} onClick={() => handleChip(chip)} />
            ))}
          </div>
        </section>

        <section className={styles.categories}>
          <CategoryGrid />
        </section>

        <TrendingRecommendations />
      </main>
    </div>
  )
}
