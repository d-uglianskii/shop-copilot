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

  // Бесконечный скролл — просто циклим уже загруженные 15 товаров
  const [visibleProducts, setVisibleProducts] = useState<Product[]>([])
  const [, setPage] = useState(0)
  const loaderRef = useRef<HTMLDivElement>(null)
  const ITEMS_PER_PAGE = 5

  useEffect(() => {
    if (query && query !== currentQuery) {
      dispatch(fetchProducts(query))
      setPage(0)
      setVisibleProducts([])
    }
  }, [query, currentQuery, dispatch])

  // Когда пришли новые продукты — показываем первую порцию
  useEffect(() => {
    if (products.length > 0) {
      setPage(0)
      setVisibleProducts(products.slice(0, ITEMS_PER_PAGE))
    }
  }, [products])

  // IntersectionObserver для бесконечного скролла
  const loadMore = useCallback(() => {
    if (!products.length) return
    setVisibleProducts((prev) => {
      const nextPage = Math.floor(prev.length / products.length) // сколько полных циклов прошло
      const start = prev.length % products.length
      const end = Math.min(start + ITEMS_PER_PAGE, products.length)
      const chunk = products.slice(start, end)
      // Переименовываем id чтобы React не ругался на дубли
      const cycle = nextPage + 1
      const renamed = chunk.map((p) => ({ ...p, id: `${p.id}-c${cycle}-${start}` }))
      return [...prev, ...renamed]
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
      setPage(0)
      setVisibleProducts([])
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
                      Найдено {products.length} товаров по: «{query}»
                    </p>
                  </div>
                </div>

                <div className={styles.products}>
                  {visibleProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>

                {/* Триггер бесконечного скролла */}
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
