import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '@/app/providers/hooks'
import { fetchProducts } from '@/features/product-search'
import styles from './CategoryGrid.module.css'

const CATEGORIES = [
  { label: 'Активный отдых', query: 'снаряжение для активного отдыха и туризма', img: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=400&q=80' },
  { label: 'Мода и одежда', query: 'модная одежда и обувь', img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80' },
  { label: 'Техника', query: 'гаджеты и электроника', img: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&q=80' },
  { label: 'Дом и интерьер', query: 'товары для дома и интерьера', img: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&q=80' },
  { label: 'Питомцы', query: 'товары для домашних животных', img: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=400&q=80' },
  { label: 'Путешествия', query: 'товары для путешествий', img: 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=400&q=80' },
  { label: 'Красота', query: 'косметика и уход за собой', img: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&q=80' },
  { label: 'Спорт', query: 'спортивный инвентарь и экипировка', img: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400&q=80' },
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
