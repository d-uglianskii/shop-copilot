import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { authActions, toggleFavorite } from '@/features/auth'
import { addToCart } from '@/features/cart'
import { formatDelivery, deliveryEmoji } from '@/shared/lib/deliveryDays'
import type { Product } from '@/entities/product'
import { Button } from '@/shared/ui/button'
import styles from './ProductCard.module.css'

interface ProductCardProps { product: Product }

export function ProductCard({ product }: ProductCardProps) {
  const dispatch   = useAppDispatch()
  const user       = useAppSelector((s) => s.auth.user)
  const favorites  = useAppSelector((s) => s.auth.favorites)
  const cartItems  = useAppSelector((s) => s.cart.items)
  const isFaved    = favorites.some(f => f.product.id === product.id)
  const inCart     = cartItems.some(i => i.product.id === product.id)
  const bestPrice  = product.prices.find(p => p.best) ?? product.prices[0]
  const delivText  = formatDelivery(product.deliveryDays ?? null)
  const emoji      = deliveryEmoji(product.deliveryDays ?? null)
  const isExpress  = product.deliveryDays === 1

  const handleFavorite = () => {
    if (!user) { dispatch(authActions.openModal('login')); return }
    dispatch(toggleFavorite({ userId: user.id, product }))
  }

  const handleCart = () => {
    if (!user) { dispatch(authActions.openModal('login')); return }
    dispatch(addToCart({ userId: user.id, product }))
  }

  return (
    <article className={styles.card}>
      <ImgWithFallback src={product.image} alt={product.name} />
      <div className={styles.body}>

        <div className={`${styles.delivery} ${isExpress ? styles.deliveryExpress : ''}`}>
          <span>{emoji}</span>{delivText}
        </div>

        <div className={styles.rating}>
          {Array.from({ length: 5 }).map((_, i) => (
            <span key={i} style={{ color: i < Math.round(product.rating) ? '#f59e0b' : '#e5e7eb', fontSize: 13 }}>★</span>
          ))}
          <span className={styles.ratingNum}>{product.rating}</span>
          {product.reviewsCount > 0 && (
            <span className={styles.ratingCount}>({product.reviewsCount.toLocaleString('ru-KZ')} отз.)</span>
          )}
        </div>

        <h3 className={styles.name}>{product.name}</h3>

        {product.why.filter(r => !r.includes('запросу')).map((r, i) => (
          <div key={i} className={styles.whyItem}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="#16a34a">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            {r}
          </div>
        ))}

        {product.prices.length > 0 && (
          <div className={styles.pricesBlock}>
            {product.prices.map(p => (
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
          {/* Основное CTA — в корзину */}
          <button
            className={`${styles.cartBtn} ${inCart ? styles.cartBtnActive : ''}`}
            onClick={handleCart}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 01-8 0"/>
            </svg>
            {inCart ? 'В корзине' : 'В корзину'}
          </button>

          {/* Смотреть товар */}
          {bestPrice?.url && (
            <Button variant="outline" size="sm" onClick={() => window.open(bestPrice.url, '_blank')}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
                <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
              </svg>
              Смотреть
            </Button>
          )}

          <button className={`${styles.favBtn} ${isFaved ? styles.favActive : ''}`}
            onClick={handleFavorite} aria-label="Избранное">
            <svg width="15" height="15" viewBox="0 0 24 24"
              fill={isFaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>

          <button className={styles.shareBtn} onClick={() => {
            if (navigator.share && bestPrice?.url) navigator.share({ title: product.name, url: bestPrice.url }).catch(() => {})
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
            </svg>
          </button>
        </div>
      </div>
    </article>
  )
}

function ImgWithFallback({ src, alt }: { src: string; alt: string }) {
  // Fallback на нейтральный серый placeholder SVG
  const placeholder = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='170' viewBox='0 0 180 170'%3E%3Crect width='180' height='170' fill='%23f3f4f6'/%3E%3Ctext x='90' y='92' font-family='sans-serif' font-size='13' fill='%239ca3af' text-anchor='middle'%3EФото%3C/text%3E%3C/svg%3E`
  return (
    <div className={styles.imgWrap}>
      <img
        src={src || placeholder}
        alt={alt}
        className={styles.img}
        loading="lazy"
        onError={e => { e.currentTarget.src = placeholder }}
      />
    </div>
  )
}
