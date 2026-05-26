import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '@/app/providers/hooks'
import { fetchProducts } from '@/features/product-search'
import styles from './TrendingRecommendations.module.css'

const TRENDING = [
  {
    id: 't1',
    category: 'Активный отдых',
    categoryColor: '#ede9fe', categoryText: '#5B4FCF',
    title: 'Лучшие водонепроницаемые куртки для горных походов',
    author: 'Сергей М.', authorInitials: 'СМ', source: 'Проверенный покупатель',
    likes: 248, query: 'водонепроницаемая куртка для горных походов',
    img: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=400&q=80',
  },
  {
    id: 't2',
    category: 'Путешествия',
    categoryColor: '#dbeafe', categoryText: '#1d4ed8',
    title: 'Лучшие рюкзаки для ручной клади — опыт 20 перелётов',
    author: 'Анна К.', authorInitials: 'АК', source: 'Проверенный покупатель',
    likes: 312, query: 'рюкзак для ручной клади в самолёт',
    img: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=400&q=80',
  },
  {
    id: 't3',
    category: 'Электроника',
    categoryColor: '#dcfce7', categoryText: '#15803d',
    title: 'Наушники с шумоподавлением: честный тест 8 моделей',
    author: 'Дмитрий Л.', authorInitials: 'ДЛ', source: 'Эксперт',
    likes: 389, query: 'беспроводные наушники с шумоподавлением',
    img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80',
  },
  {
    id: 't4',
    category: 'Офис',
    categoryColor: '#fef9c3', categoryText: '#a16207',
    title: 'Кресла для работы дома: что реально помогает спине',
    author: 'Мария Т.', authorInitials: 'МТ', source: 'Проверенный покупатель',
    likes: 421, query: 'кресло для офиса при болях в спине',
    img: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?w=400&q=80',
  },
  {
    id: 't5',
    category: 'Смартфоны',
    categoryColor: '#fce7f3', categoryText: '#be185d',
    title: 'iPhone vs Samsung: что выбрать в 2025 году',
    author: 'Тимур Б.', authorInitials: 'ТБ', source: 'Эксперт',
    likes: 574, query: 'смартфон флагман 2025',
    img: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&q=80',
  },
  {
    id: 't6',
    category: 'Умный дом',
    categoryColor: '#e0f2fe', categoryText: '#0369a1',
    title: 'Лучшие роботы-пылесосы: реальный тест на ковре и плитке',
    author: 'Айгерим Н.', authorInitials: 'АН', source: 'Проверенный покупатель',
    likes: 298, query: 'робот пылесос с картографией',
    img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80',
  },
  {
    id: 't7',
    category: 'Ноутбуки',
    categoryColor: '#f3e8ff', categoryText: '#7e22ce',
    title: 'MacBook vs ThinkPad: что брать для работы',
    author: 'Алексей К.', authorInitials: 'АК', source: 'Эксперт',
    likes: 467, query: 'ноутбук для работы и учёбы',
    img: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&q=80',
  },
  {
    id: 't8',
    category: 'Спорт',
    categoryColor: '#fff7ed', categoryText: '#c2410c',
    title: 'Кроссовки для бега: выбираем по типу стопы',
    author: 'Марина С.', authorInitials: 'МС', source: 'Проверенный покупатель',
    likes: 203, query: 'кроссовки для бега мужские',
    img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80',
  },
]

interface Props {
  embedded?: boolean // когда true — убираем внешние отступы секции
}

export function TrendingRecommendations({ embedded = false }: Props) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const handleClick = (query: string) => {
    dispatch(fetchProducts(query))
    navigate(`/results?q=${encodeURIComponent(query)}`)
  }

  return (
    <div className={embedded ? styles.embedded : styles.section}>
      {!embedded && (
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Популярные рекомендации</h2>
            <p className={styles.sub}>Проверенный опыт реальных покупателей</p>
          </div>
        </div>
      )}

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
              <span className={styles.category} style={{ background: item.categoryColor, color: item.categoryText }}>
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
    </div>
  )
}
