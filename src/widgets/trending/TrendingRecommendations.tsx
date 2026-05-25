import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '@/app/providers/hooks'
import { fetchProducts } from '@/features/product-search'
import styles from './TrendingRecommendations.module.css'

const TRENDING = [
  {
    id: 't1',
    category: 'Активный отдых',
    categoryColor: '#ede9fe',
    categoryText: '#5B4FCF',
    title: 'Лучшие водонепроницаемые куртки, протестированные в горах',
    author: 'Сергей М.',
    authorInitials: 'СМ',
    source: 'Проверенный покупатель',
    likes: 248,
    query: 'водонепроницаемая куртка для горных походов',
    img: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=300&q=80',
  },
  {
    id: 't2',
    category: 'Путешествия',
    categoryColor: '#dbeafe',
    categoryText: '#1d4ed8',
    title: 'Лучшие рюкзаки для ручной клади — опыт 20 перелётов',
    author: 'Анна К.',
    authorInitials: 'АК',
    source: 'Проверенный покупатель',
    likes: 312,
    query: 'рюкзак для ручной клади в самолёт',
    img: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=300&q=80',
  },
  {
    id: 't3',
    category: 'Техника',
    categoryColor: '#dcfce7',
    categoryText: '#15803d',
    title: 'Наушники с шумоподавлением: честный сравнительный тест',
    author: 'Дмитрий Л.',
    authorInitials: 'ДЛ',
    source: 'Эксперт',
    likes: 189,
    query: 'беспроводные наушники с шумоподавлением',
    img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&q=80',
  },
  {
    id: 't4',
    category: 'Офис',
    categoryColor: '#fef9c3',
    categoryText: '#a16207',
    title: 'Кресла для работы дома: что реально помогает спине',
    author: 'Мария Т.',
    authorInitials: 'МТ',
    source: 'Проверенный покупатель',
    likes: 421,
    query: 'кресло для офиса при болях в спине',
    img: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=300&q=80',
  },
]

export function TrendingRecommendations() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const handleClick = (query: string) => {
    dispatch(fetchProducts(query))
    navigate(`/results?q=${encodeURIComponent(query)}`)
  }

  return (
    <section className={styles.section}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Популярные рекомендации</h2>
          <p className={styles.sub}>Проверенный опыт реальных покупателей</p>
        </div>
        <button className={styles.viewAll}>
          Смотреть все
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </button>
      </div>

      <div className={styles.grid}>
        {TRENDING.map((item) => (
          <article
            key={item.id}
            className={styles.card}
            onClick={() => handleClick(item.query)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleClick(item.query)}
          >
            <img src={item.img} alt={item.title} className={styles.img} loading="lazy" />
            <div className={styles.body}>
              <span
                className={styles.category}
                style={{ background: item.categoryColor, color: item.categoryText }}
              >
                {item.category}
              </span>
              <h3 className={styles.cardTitle}>{item.title}</h3>
              <div className={styles.footer}>
                <div className={styles.author}>
                  <div className={styles.avatar}>{item.authorInitials}</div>
                  <div>
                    <div className={styles.authorName}>{item.author}</div>
                    <div className={styles.authorRole}>{item.source}</div>
                  </div>
                </div>
                <div className={styles.likes}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14z"/>
                    <path d="M7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"/>
                  </svg>
                  {item.likes}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
