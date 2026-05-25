import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { fetchProducts } from '@/features/product-search'
import { Navbar } from '@/widgets/navbar'
import { SearchBar } from '@/widgets/search-bar'
import { FiltersSidebar } from '@/widgets/filters-sidebar'
import { ProductCard } from '@/widgets/product-card'
import { ReviewsPanel } from '@/widgets/reviews-panel'
import { Spinner } from '@/shared/ui/spinner'
import styles from './ResultsPage.module.css'

export function ResultsPage() {
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const dispatch = useAppDispatch()
  const { products, reviews, status, error, loadingStep, query: currentQuery } = useAppSelector((s) => s.search)

  useEffect(() => {
    if (query && query !== currentQuery) {
      dispatch(fetchProducts(query))
    }
  }, [query, currentQuery, dispatch])

  return (
    <div className={styles.page}>
      <Navbar />

      <div className={styles.searchBar}>
        <div className={styles.searchBarInner}>
          <SearchBar compact initialValue={query} />
        </div>
      </div>

      {status === 'loading' && (
        <div className={styles.loading} role="status" aria-live="polite">
          <Spinner size="lg" />
          <p className={styles.loadingText}>AI ищет товары для вас...</p>
          {loadingStep && <p className={styles.loadingStep}>{loadingStep}</p>}
        </div>
      )}

      {status === 'failed' && (
        <div className={styles.error} role="alert">
          <strong>Ошибка:</strong> {error}
          <br />
          <button className={styles.retryBtn} onClick={() => dispatch(fetchProducts(query))}>
            Попробовать снова
          </button>
        </div>
      )}

      {status === 'succeeded' && (
        <div className={styles.body}>
          <FiltersSidebar />

          <main className={styles.main}>
            <div className={styles.mainHeader}>
              <div>
                <h2 className={styles.mainTitle}>Лучшие находки для вас</h2>
                <p className={styles.mainSub}>AI подобрал {products.length} результата по: «{query}»</p>
              </div>
              <button className={styles.sortBtn}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>
                </svg>
                Сортировка
              </button>
            </div>

            <div className={styles.products}>
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </main>

          <aside className={styles.aside}>
            <ReviewsPanel reviews={reviews} />
          </aside>
        </div>
      )}
    </div>
  )
}
