import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { authActions, loadFavorites, removeFavorite } from '@/features/auth'
import { Navbar } from '@/widgets/navbar'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'
import styles from './ProfilePage.module.css'

export function ProfilePage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { user, favorites, loading } = useAppSelector((s) => s.auth)

  useEffect(() => {
    if (user) dispatch(loadFavorites(user.id))
  }, [user, dispatch])

  if (!user) {
    return (
      <div className={styles.page}>
        <Navbar />
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>👤</div>
          <h2>Войдите в аккаунт</h2>
          <p>Чтобы сохранять избранные товары</p>
          <button className={styles.loginBtn} onClick={() => dispatch(authActions.openModal('login'))}>
            Войти / Зарегистрироваться
          </button>
        </div>
      </div>
    )
  }

  const initials = user.name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.container}>

        {/* Header — инфо + кнопка выйти отдельным рядом */}
        <div className={styles.header}>
          <div className={styles.headerTop}>
            <div className={styles.avatar}>{initials}</div>
            <div className={styles.userInfo}>
              <div className={styles.name}>{user.name}</div>
              <div className={styles.email}>{user.email}</div>
              <div className={styles.since}>
                С нами с {new Date(user.createdAt).toLocaleDateString('ru-KZ', { month: 'long', year: 'numeric' })}
              </div>
            </div>
          </div>
          <button className={styles.logoutBtn} onClick={() => { dispatch(authActions.logout()); navigate('/') }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
            <span className={styles.statNum}>{favorites.length}</span>
            <span className={styles.statLabel}>В избранном</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNum}>{new Set(favorites.map(f => f.product.brand)).size}</span>
            <span className={styles.statLabel}>Магазинов</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statNum}>
              {new Date(user.createdAt).toLocaleDateString('ru-KZ', { month: 'short', year: '2-digit' })}
            </span>
            <span className={styles.statLabel}>Регистрация</span>
          </div>
        </div>

        {/* Favorites */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="#ef4444" strokeWidth="0">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
              Избранное
            </h2>
            {favorites.length > 0 && (
              <button className={styles.clearBtn} onClick={() => dispatch(authActions.clearFavorites())}>
                Очистить
              </button>
            )}
          </div>

          {loading ? (
            <div className={styles.favLoading}><Spinner size="md" /></div>
          ) : favorites.length === 0 ? (
            <div className={styles.favEmpty}>
              <p className={styles.favEmptyText}>Здесь будут сохранённые товары</p>
              <Button variant="primary" size="sm" onClick={() => navigate('/')}>Начать поиск</Button>
            </div>
          ) : (
            <div className={styles.favGrid}>
              {favorites.map(({ id, product, addedAt }) => {
                const price = product.prices[0]
                return (
                  <div key={id} className={styles.favCard}>
                    {product.image && (
                      <img src={product.image} alt={product.name} className={styles.favImg}
                        onError={e => { e.currentTarget.style.display = 'none' }} />
                    )}
                    <div className={styles.favBody}>
                      <div className={styles.favStore}>{product.brand}</div>
                      <h3 className={styles.favName}>{product.name}</h3>
                      {price && <div className={styles.favPrice}>{price.price}</div>}
                      <div className={styles.favDate}>
                        {new Date(addedAt).toLocaleDateString('ru-KZ', { day: 'numeric', month: 'short' })}
                      </div>
                      <div className={styles.favActions}>
                        {price?.url && price.url !== '#' && (
                          <button className={styles.favGoBtn} onClick={() => window.open(price.url, '_blank')}>
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
                              <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                            </svg>
                            Смотреть
                          </button>
                        )}
                        <button className={styles.favRemoveBtn}
                          onClick={() => dispatch(removeFavorite({ userId: user.id, productId: product.id }))}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
