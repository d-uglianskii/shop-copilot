import type { Product } from '@/entities/product'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { IconButton } from '@/shared/ui/icon-button'
import styles from './ProductCard.module.css'

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const bestPrice = product.prices.find((p) => p.best) ?? product.prices[0]

  return (
    <article className={styles.card}>
      <div className={styles.imgWrap}>
        {product.image ? (
          <>
            <img
              src={product.image}
              alt={product.name}
              className={styles.img}
              loading="lazy"
              onError={(e) => {
                const t = e.currentTarget
                t.style.display = 'none'
                const placeholder = t.nextElementSibling as HTMLElement | null
                placeholder?.removeAttribute('hidden')
              }}
            />
            <div className={styles.imgPlaceholder} hidden>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#c4b5fd" strokeWidth="1.5">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 01-8 0"/>
              </svg>
            </div>
          </>
        ) : (
          <div className={styles.imgPlaceholder}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#c4b5fd" strokeWidth="1.5">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 01-8 0"/>
            </svg>
          </div>
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.topRow}>
          <Badge variant="ai">✦ AI оценка: {product.aiScore}/5</Badge>
        </div>

        <div className={styles.rating}>
          {Array.from({ length: 5 }).map((_, i) => (
            <span key={i} style={{ color: i < Math.round(product.rating) ? '#f59e0b' : '#e5e7eb', fontSize: 14 }}>★</span>
          ))}
          <span className={styles.ratingNum}>{product.rating}</span>
          <span className={styles.ratingCount}>({product.reviewsCount.toLocaleString('ru-RU')} отзывов)</span>
        </div>

        <h3 className={styles.name}>{product.name}</h3>

        {product.why.length > 0 && (
          <ul className={styles.why}>
            {product.why.map((reason, i) => (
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
            <p className={styles.pricesLabel}>Сравнение цен</p>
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
          <Button variant="outline" size="sm">Сравнить</Button>
          <IconButton title="Сохранить" aria-label="Сохранить">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/>
            </svg>
          </IconButton>
          <IconButton title="Поделиться" aria-label="Поделиться">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
            </svg>
          </IconButton>
        </div>
      </div>
    </article>
  )
}
