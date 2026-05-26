import { useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { authActions } from '@/features/auth'
import { fetchProducts } from '@/features/product-search'
import { Navbar } from '@/widgets/navbar'
import styles from './ProfilePage.module.css'

function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const min  = Math.floor(diff / 60000)
  const hr   = Math.floor(diff / 3600000)
  const day  = Math.floor(diff / 86400000)
  if (min < 1)  return 'только что'
  if (min < 60) return `${min} мин назад`
  if (hr  < 24) return `${hr} ч назад`
  return `${day} дн назад`
}

export function ProfilePage() {
  const dispatch  = useAppDispatch()
  const navigate  = useNavigate()
  const { user, searchHistory } = useAppSelector((s) => s.auth)

  if (!user) {
    return (
      <div className={styles.page}>
        <Navbar />
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>👤</div>
          <h2>Войдите в аккаунт</h2>
          <p>Чтобы видеть историю поиска и сохранённые товары</p>
          <button
            className={styles.loginBtn}
            onClick={() => dispatch(authActions.openModal('login'))}
          >
            Войти / Зарегистрироваться
          </button>
        </div>
      </div>
    )
  }

  const handleRepeat = (query: string) => {
    dispatch(fetchProducts(query))
    navigate(`/results?q=${encodeURIComponent(query)}`)
  }

  const initials = user.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className={styles.page}>
      <Navbar />

      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.avatar}>{initials}</div>
          <div>
            <h1 className={styles.name}>{user.name}</h1>
            <p className={styles.email}>{user.email}</p>
            <p className={styles.since}>
              С нами с {new Date(user.createdAt).toLocaleDateString('ru-KZ', { month: 'long', year: 'numeric' })}
            </p>
          </div>
          <button className={styles.logoutBtn} onClick={() => {
            dispatch(authActions.logout())
            navigate('/')
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Выйти
          </button>
        </div>

        {/* Stats */}
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statNum}>{searchHistory.length}</span>
            <span className={styles.statLabel}>Поисков</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNum}>
              {new Set(searchHistory.map((h) => h.query.split(' ')[0])).size}
            </span>
            <span className={styles.statLabel}>Категорий</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNum}>
              {searchHistory.reduce((s, h) => s + h.resultsCount, 0)}
            </span>
            <span className={styles.statLabel}>Товаров найдено</span>
          </div>
        </div>

        {/* History */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>История поиска</h2>
            {searchHistory.length > 0 && (
              <button
                className={styles.clearBtn}
                onClick={() => dispatch(authActions.clearHistory())}
              >
                Очистить
              </button>
            )}
          </div>

          {searchHistory.length === 0 ? (
            <div className={styles.historyEmpty}>
              <p>История поиска пуста</p>
              <button className={styles.searchBtn} onClick={() => navigate('/')}>
                Начать поиск
              </button>
            </div>
          ) : (
            <div className={styles.historyList}>
              {searchHistory.map((item) => (
                <div key={item.id} className={styles.historyItem}>
                  <div className={styles.historyIcon}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
                    </svg>
                  </div>
                  <div className={styles.historyBody}>
                    <span className={styles.historyQuery}>{item.query}</span>
                    <span className={styles.historyMeta}>
                      {item.resultsCount} товаров · {timeAgo(item.timestamp)}
                    </span>
                  </div>
                  <div className={styles.historyActions}>
                    <button
                      className={styles.repeatBtn}
                      onClick={() => handleRepeat(item.query)}
                      title="Повторить поиск"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="1 4 1 10 7 10"/>
                        <path d="M3.51 15a9 9 0 102.13-9.36L1 10"/>
                      </svg>
                    </button>
                    <button
                      className={styles.deleteBtn}
                      onClick={() => dispatch(authActions.removeFromHistory(item.id))}
                      title="Удалить"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
