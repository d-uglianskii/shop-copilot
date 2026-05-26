import { useEffect, useRef, useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { fetchProducts } from '@/features/product-search'
import { Navbar } from '@/widgets/navbar'
import { SearchBar } from '@/widgets/search-bar'
import { FiltersSidebar } from '@/widgets/filters-sidebar'
import { ProductCard } from '@/widgets/product-card'
import { ReviewsPanel } from '@/widgets/reviews-panel'
import { Spinner } from '@/shared/ui/spinner'
import type { Product } from '@/entities/product'
import styles from './ResultsPage.module.css'

export function ResultsPage() {
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const dispatch = useAppDispatch()
  const { products, reviews, status, error, loadingStep, query: currentQuery } =
    useAppSelector((s) => s.search)

  const [visibleProducts, setVisibleProducts] = useState<Product[]>([])
  const [filtersOpen, setFiltersOpen] = useState(false)
  const loaderRef = useRef<HTMLDivElement>(null)
  const ITEMS_PER_PAGE = 5

  useEffect(() => {
    if (query && query !== currentQuery) {
      dispatch(fetchProducts(query))
      setVisibleProducts([])
    }
  }, [query, currentQuery, dispatch])

  useEffect(() => {
    if (products.length > 0) {
      setVisibleProducts(products.slice(0, ITEMS_PER_PAGE))
    }
  }, [products])

  const loadMore = useCallback(() => {
    if (!products.length) return
    setVisibleProducts((prev) => {
      const start = prev.length % products.length
      const end = Math.min(start + ITEMS_PER_PAGE, products.length)
      const cycle = Math.floor(prev.length / products.length) + 1
      const chunk = products.slice(start, end).map((p) => ({
        ...p,
        id: `${p.id}-c${cycle}-${start}`,
      }))
      return [...prev, ...chunk]
    })
  }, [products])

  useEffect(() => {
    const el = loaderRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore() },
      { threshold: 0.1 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [loadMore])

  const handleApplyFilters = () => {
    if (query) {
      setVisibleProducts([])
      setFiltersOpen(false)
      dispatch(fetchProducts(query))
    }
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
        <div className={styles.loading}>
          <Spinner size="lg" />
          <p className={styles.loadingText}>Ищем товары для вас...</p>
          {loadingStep && <p className={styles.loadingStep}>{loadingStep}</p>}
        </div>
      )}

      {status === 'failed' && (
        <div className={styles.error}>
          <strong>Ошибка:</strong> {error}
          <br />
          <button className={styles.retryBtn} onClick={() => dispatch(fetchProducts(query))}>
            Попробовать снова
          </button>
        </div>
      )}

      {(status === 'succeeded' || status === 'idle') && (
        <div className={styles.body}>

          {/* Десктоп сайдбар */}
          <div className={styles.sidebarDesktop}>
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
                    <p className={styles.mainSub}>Найдено {products.length} товаров по: «{query}»</p>
                  </div>
                  {/* Кнопка фильтров на мобилке */}
                  <button
                    className={styles.filterToggle}
                    onClick={() => setFiltersOpen((v) => !v)}
                    aria-expanded={filtersOpen}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="4" y1="6" x2="20" y2="6"/>
                      <line x1="8" y1="12" x2="20" y2="12"/>
                      <line x1="12" y1="18" x2="20" y2="18"/>
                    </svg>
                    Фильтры
                  </button>
                </div>

                {/* Мобильный дровер с фильтрами */}
                {filtersOpen && (
                  <div className={styles.mobileFilters}>
                    <FiltersSidebar />
                    <button className={styles.applyBtn} onClick={handleApplyFilters}>
                      Применить фильтры
                    </button>
                    <button className={styles.closeFilters} onClick={() => setFiltersOpen(false)}>
                      Закрыть
                    </button>
                  </div>
                )}

                <div className={styles.products}>
                  {visibleProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>

                <div ref={loaderRef} className={styles.infiniteLoader}>
                  <Spinner size="sm" />
                  <span>Загружаем ещё...</span>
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
