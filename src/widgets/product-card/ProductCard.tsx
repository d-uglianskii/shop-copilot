import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { authActions } from '@/features/auth'
import type { Product } from '@/entities/product'
import { Button } from '@/shared/ui/button'
import styles from './ProductCard.module.css'

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const dispatch  = useAppDispatch()
  const user      = useAppSelector((s) => s.auth.user)
  const favorites = useAppSelector((s) => s.auth.favorites)
  const isFaved   = favorites.some(f => f.product.id === product.id)

  const bestPrice = product.prices.find((p) => p.best) ?? product.prices[0]

  const handleFavorite = () => {
    if (!user) {
      dispatch(authActions.openModal('login'))
      return
    }
    dispatch(authActions.toggleFavorite(product))
  }

  return (
    <article className={styles.card}>
      <ImgWithFallback src={product.image} alt={product.name} />

      <div className={styles.body}>
        <div className={styles.rating}>
          {Array.from({ length: 5 }).map((_, i) => (
            <span key={i} style={{ color: i < Math.round(product.rating) ? '#f59e0b' : '#e5e7eb', fontSize: 14 }}>★</span>
          ))}
          <span className={styles.ratingNum}>{product.rating}</span>
          {product.reviewsCount > 0 && (
            <span className={styles.ratingCount}>({product.reviewsCount.toLocaleString('ru-KZ')} отзывов)</span>
          )}
        </div>

        <h3 className={styles.name}>{product.name}</h3>

        {product.why.filter(r => !r.includes('запросу')).length > 0 && (
          <ul className={styles.why}>
            {product.why.filter(r => !r.includes('запросу')).map((reason, i) => (
              <li key={i} className={styles.whyItem}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="#16a34a" className={styles.checkIcon}>
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                {reason}
              </li>
            ))}
          </ul>
        )}

        {product.prices.length > 0 && (
          <div className={styles.pricesBlock}>
            {product.prices.map((p) => (
              <div key={p.store} className={styles.priceRow}>
                <span className={styles.storeName}>{p.store}</span>
                <span className={styles.priceRight}>
                  <strong>{p.price}</strong>
                  {p.best && <span className={styles.bestDeal}>Лучшая цена</span>}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className={styles.actions}>
          {bestPrice?.url ? (
            <Button variant="primary" size="sm" onClick={() => window.open(bestPrice.url, '_blank')}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
                <polyline points="15 3 21 3 21 9"/>
                <line x1="10" y1="14" x2="21" y2="3"/>
              </svg>
              Смотреть товар
            </Button>
          ) : (
            <Button variant="primary" size="sm">Смотреть товар</Button>
          )}

          {/* Избранное */}
          <button
            className={`${styles.favBtn} ${isFaved ? styles.favActive : ''}`}
            onClick={handleFavorite}
            title={isFaved ? 'Убрать из избранного' : 'Добавить в избранное'}
            aria-label={isFaved ? 'Убрать из избранного' : 'Добавить в избранное'}
            aria-pressed={isFaved}
          >
            <svg width="16" height="16" viewBox="0 0 24 24"
              fill={isFaved ? 'currentColor' : 'none'}
              stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>

          <button className={styles.shareBtn} title="Поделиться" onClick={() => {
            if (navigator.share && bestPrice?.url) {
              navigator.share({ title: product.name, url: bestPrice.url }).catch(() => {})
            }
          }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
            </svg>
          </button>
        </div>
      </div>
    </article>
  )
}

function ImgWithFallback({ src, alt }: { src: string; alt: string }) {
  if (!src) return null
  return (
    <div className={styles.imgWrap}>
      <img
        src={src} alt={alt} className={styles.img} loading="lazy"
        onError={(e) => {
          const wrap = e.currentTarget.closest('.' + styles.imgWrap) as HTMLElement | null
          if (wrap) wrap.style.display = 'none'
        }}
      />
    </div>
  )
}
