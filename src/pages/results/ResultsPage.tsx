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
  const { products, reviews, status, error, loadingStep, query: currentQuery } =
    useAppSelector((s) => s.search)

  useEffect(() => {
    if (query && query !== currentQuery) {
      dispatch(fetchProducts(query))
    }
  }, [query, currentQuery, dispatch])

  const handleApplyFilters = () => {
    if (query) dispatch(fetchProducts(query))
  }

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
          <p className={styles.loadingText}>Ищем товары для вас...</p>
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

      {(status === 'succeeded' || status === 'idle') && (
        <div className={styles.body}>
          <div className={styles.sidebarWrap}>
            <FiltersSidebar />
            <button className={styles.applyBtn} onClick={handleApplyFilters}>
              Применить фильтры
            </button>
          </div>

          <main className={styles.main}>
            {status === 'succeeded' && (
              <>
                <div className={styles.mainHeader}>
                  <div>
                    <h2 className={styles.mainTitle}>Лучшие находки для вас</h2>
                    <p className={styles.mainSub}>
                      Найдено {products.length} товара по: «{query}»
                    </p>
                  </div>
                </div>
                <div className={styles.products}>
                  {products.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </>
            )}
          </main>

          <aside className={styles.aside}>
            <ReviewsPanel reviews={reviews} />
          </aside>
        </div>
      )}
    </div>
  )
}
