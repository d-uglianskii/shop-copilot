import { Navbar } from '@/widgets/navbar'
import { SearchBar } from '@/widgets/search-bar'
import { CategoryGrid } from '@/widgets/category-grid'
import { Chip } from '@/shared/ui/chip'
import { useNavigate, Link } from 'react-router-dom'
import { useAppDispatch } from '@/app/providers/hooks'
import { fetchProducts } from '@/features/product-search'
import styles from './HomePage.module.css'

const QUICK_CHIPS = [
  'кроссовки Nike мужские',
  'айфон 15 про макс',
  'робот пылесос недорогой',
  'зимняя куртка женская',
  'наушники беспроводные',
  'детские игрушки Lego',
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
            Описывайте своими словами — ShopCopilot найдёт лучшие варианты<br />
            на Kaspi.kz, AliExpress, Temu, Flip.kz и других площадках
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

        {/* Ссылка на страницу рекомендаций */}
        <div className={styles.trendingLink}>
          <Link to="/trending" className={styles.trendingCard}>
            <div>
              <h3 className={styles.trendingTitle}>Популярные рекомендации</h3>
              <p className={styles.trendingSub}>Проверенный опыт реальных покупателей</p>
            </div>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5B4FCF" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </Link>
        </div>
      </main>
    </div>
  )
}
