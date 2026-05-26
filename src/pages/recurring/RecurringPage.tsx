import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { fetchRecurring, addRecurring, markBought, deleteRecurring, FREQ_LABELS } from '@/features/recurring'
import type { Frequency, RecurringItem } from '@/features/recurring'
import { authActions } from '@/features/auth'
import { fetchProducts } from '@/features/product-search'
import { Navbar } from '@/widgets/navbar'
import { Spinner } from '@/shared/ui/spinner'
import styles from './RecurringPage.module.css'

const FREQ_OPTIONS: Frequency[] = ['weekly', 'biweekly', 'monthly', 'quarterly']

const SUGGESTIONS = [
  { name: 'Корм для кота',      query: 'корм для кошек',           emoji: '🐱', frequency: 'monthly'   as Frequency },
  { name: 'Витамины',           query: 'витамины комплекс',         emoji: '💊', frequency: 'monthly'   as Frequency },
  { name: 'Стиральный порошок', query: 'стиральный порошок',        emoji: '🧺', frequency: 'monthly'   as Frequency },
  { name: 'Шампунь',            query: 'шампунь для волос',         emoji: '🧴', frequency: 'monthly'   as Frequency },
  { name: 'Кофе',               query: 'кофе в зернах',             emoji: '☕', frequency: 'biweekly'  as Frequency },
  { name: 'Фильтры для воды',   query: 'фильтр для воды картридж',  emoji: '💧', frequency: 'quarterly' as Frequency },
]

function daysUntil(ts: number) { return Math.ceil((ts - Date.now()) / 86400000) }
function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString('ru-KZ', { day: 'numeric', month: 'long' })
}

function ItemCard({ item, userId, onSearch }: { item: RecurringItem; userId: string; onSearch: (i: RecurringItem) => void }) {
  const dispatch  = useAppDispatch()
  const days      = daysUntil(item.nextDue)
  const isOverdue = days <= 0
  const isSoon    = days > 0 && days <= 3
  const freqLabel = FREQ_LABELS[item.frequency as Frequency] ?? item.frequency

  return (
    <div className={`${styles.itemCard} ${isOverdue ? styles.itemOverdue : isSoon ? styles.itemSoon : ''}`}>
      <div className={styles.itemEmoji}>{item.emoji}</div>
      <div className={styles.itemBody}>
        <div className={styles.itemName}>{item.name}</div>
        <div className={styles.itemMeta}>
          {freqLabel} ·{' '}
          {isOverdue
            ? <span className={styles.overdueBadge}>Просрочено на {Math.abs(days)} дн.</span>
            : isSoon
            ? <span className={styles.soonBadge}>Через {days} дн. ({formatDate(item.nextDue)})</span>
            : <span>До {formatDate(item.nextDue)}</span>}
        </div>
        {item.note && <div className={styles.itemNote}>{item.note}</div>}
      </div>
      <div className={styles.itemActions}>
        <button className={styles.searchItemBtn} onClick={() => onSearch(item)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          Найти
        </button>
        <button className={styles.boughtBtn} onClick={() => dispatch(markBought({ userId, id: item.id }))}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          Купил
        </button>
        <button className={styles.deleteBtn} onClick={() => dispatch(deleteRecurring({ userId, id: item.id }))}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

export function RecurringPage() {
  const dispatch  = useAppDispatch()
  const navigate  = useNavigate()
  const user      = useAppSelector((s) => s.auth.user)
  const { items, loading } = useAppSelector((s) => s.recurring)

  const [showForm, setShowForm]   = useState(false)
  const [name, setName]           = useState('')
  const [query, setQuery]         = useState('')
  const [emoji, setEmoji]         = useState('🛒')
  const [frequency, setFrequency] = useState<Frequency>('monthly')
  const [note, setNote]           = useState('')

  useEffect(() => {
    if (user) dispatch(fetchRecurring(user.id))
  }, [user, dispatch])

  if (!user) {
    return (
      <div className={styles.page}>
        <Navbar />
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>🔄</div>
          <h2>Войдите в аккаунт</h2>
          <p>Чтобы отслеживать регулярные покупки</p>
          <button className={styles.addBtn} style={{ marginTop: 8 }}
            onClick={() => dispatch(authActions.openModal('login'))}>
            Войти / Зарегистрироваться
          </button>
        </div>
      </div>
    )
  }

  const handleAdd = () => {
    if (!name.trim()) return
    dispatch(addRecurring({ userId: user.id, item: { name: name.trim(), query: query.trim() || name.trim(), emoji, frequency, note: note.trim() } }))
    setName(''); setQuery(''); setEmoji('🛒'); setFrequency('monthly'); setNote('')
    setShowForm(false)
  }

  const handleSearch = (item: RecurringItem) => {
    dispatch(fetchProducts(item.query))
    navigate(`/results?q=${encodeURIComponent(item.query)}`)
  }

  const addSuggestion = (s: typeof SUGGESTIONS[0]) => {
    dispatch(addRecurring({ userId: user.id, item: { name: s.name, query: s.query, emoji: s.emoji, frequency: s.frequency, note: '' } }))
  }

  const sorted   = [...items].sort((a, b) => a.nextDue - b.nextDue)
  const overdue  = sorted.filter(i => daysUntil(i.nextDue) <= 0)
  const upcoming = sorted.filter(i => daysUntil(i.nextDue) > 0)

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.pageHeader}>
          <div>
            <h1 className={styles.title}>Регулярные покупки</h1>
            <p className={styles.sub}>Не забывайте покупать нужное вовремя</p>
          </div>
          <button className={styles.addBtn} onClick={() => setShowForm(v => !v)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Добавить
          </button>
        </div>

        {showForm && (
          <div className={styles.form}>
            <h3 className={styles.formTitle}>Новая регулярная покупка</h3>
            <div className={styles.formRow}>
              <input className={styles.emojiInput} value={emoji} onChange={e => setEmoji(e.target.value)} maxLength={2} />
              <input className={styles.input} placeholder="Название" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <input className={styles.input} placeholder="Поисковый запрос (необязательно)" value={query} onChange={e => setQuery(e.target.value)} />
            <select className={styles.select} value={frequency} onChange={e => setFrequency(e.target.value as Frequency)}>
              {FREQ_OPTIONS.map(k => <option key={k} value={k}>{FREQ_LABELS[k]}</option>)}
            </select>
            <input className={styles.input} placeholder="Заметка (необязательно)" value={note} onChange={e => setNote(e.target.value)} />
            <div className={styles.formActions}>
              <button className={styles.saveBtn} onClick={handleAdd}>Сохранить</button>
              <button className={styles.cancelBtn} onClick={() => setShowForm(false)}>Отмена</button>
            </div>
          </div>
        )}

        {loading && <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><Spinner size="md" /></div>}

        {!loading && overdue.length > 0 && (
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}><span className={styles.dot} style={{ background: '#ef4444' }} /> Нужно купить</h2>
            {overdue.map(item => <ItemCard key={item.id} item={item} userId={user.id} onSearch={handleSearch} />)}
          </div>
        )}

        {!loading && upcoming.length > 0 && (
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}><span className={styles.dot} style={{ background: '#5B4FCF' }} /> Предстоящие</h2>
            {upcoming.map(item => <ItemCard key={item.id} item={item} userId={user.id} onSearch={handleSearch} />)}
          </div>
        )}

        {!loading && items.length === 0 && (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>🔄</div>
            <h2>Нет регулярных покупок</h2>
            <p>Добавьте товары, которые покупаете регулярно</p>
            <div className={styles.suggestions}>
              {SUGGESTIONS.map(s => (
                <button key={s.name} className={styles.suggestionChip} onClick={() => addSuggestion(s)}>
                  {s.emoji} {s.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {!loading && items.length > 0 && items.length < 4 && (
          <div className={styles.suggestionsRow}>
            <p className={styles.suggestionsTitle}>Добавить быстро:</p>
            <div className={styles.chips}>
              {SUGGESTIONS.filter(s => !items.find(i => i.name === s.name)).slice(0, 4).map(s => (
                <button key={s.name} className={styles.suggestionChip} onClick={() => addSuggestion(s)}>
                  {s.emoji} {s.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
