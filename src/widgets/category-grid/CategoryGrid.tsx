import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '@/app/providers/hooks'
import { fetchProducts } from '@/features/product-search'
import styles from './CategoryGrid.module.css'

const CATEGORIES = [
  { label: 'Смартфоны',      query: 'смартфон флагман',                   img: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&q=80' },
  { label: 'Ноутбуки',       query: 'ноутбук для работы',                  img: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&q=80' },
  { label: 'Наушники',       query: 'беспроводные наушники',               img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80' },
  { label: 'Умный дом',      query: 'умный дом гаджеты',                   img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80' },
  { label: 'Мода',           query: 'модная одежда',                       img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80' },
  { label: 'Спорт',          query: 'спортивный инвентарь',                img: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&q=80' },
  { label: 'Дом и кухня',    query: 'товары для дома и кухни',             img: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80' },
  { label: 'Красота',        query: 'косметика уход за собой',             img: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&q=80' },
  { label: 'Активный отдых', query: 'снаряжение туризм кемпинг',          img: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=400&q=80' },
  { label: 'Питомцы',        query: 'товары для домашних животных',        img: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=400&q=80' },
  { label: 'Детям',          query: 'игрушки и товары для детей',          img: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400&q=80' },
  { label: 'Путешествия',    query: 'товары для путешествий',              img: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=400&q=80' },
] as const

export function CategoryGrid() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const handleClick = (query: string) => {
    dispatch(fetchProducts(query))
    navigate(`/results?q=${encodeURIComponent(query)}`)
  }

  return (
    <div className={styles.grid}>
      {CATEGORIES.map((cat) => (
        <button key={cat.label} className={styles.card} onClick={() => handleClick(cat.query)}>
          <img src={cat.img} alt={cat.label} loading="lazy" />
          <span className={styles.label}>{cat.label}</span>
        </button>
      ))}
    </div>
  )
}
