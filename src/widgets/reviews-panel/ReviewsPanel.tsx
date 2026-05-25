import type { Review } from '@/entities/review'
import styles from './ReviewsPanel.module.css'

interface ReviewsPanelProps {
  reviews: Review[]
}

export function ReviewsPanel({ reviews }: ReviewsPanelProps) {
  return (
    <section className={styles.panel} aria-label="Отзывы покупателей">
      <h3 className={styles.title}>Что говорят люди</h3>
      {reviews.length === 0 && (
        <p className={styles.empty}>Отзывы будут здесь после поиска</p>
      )}
      {reviews.map((r) => (
        <div key={r.id} className={styles.card}>
          <div className={styles.header}>
            <div className={styles.avatar}>{r.initials}</div>
            <div>
              <div className={styles.name}>{r.author}</div>
              <div className={styles.source}>{r.source}</div>
            </div>
          </div>
          <p className={styles.text}>«{r.text}»</p>
          {r.rating && (
            <div className={styles.stars}>
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} style={{ color: i < r.rating! ? '#f59e0b' : '#e5e7eb', fontSize: 12 }}>★</span>
              ))}
            </div>
          )}
        </div>
      ))}
    </section>
  )
}
