import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { fetchCart, updateQuantity, removeFromCart, clearCart } from '@/features/cart'
import { authActions } from '@/features/auth'
import { Navbar } from '@/widgets/navbar'
import { Spinner } from '@/shared/ui/spinner'
import styles from './CartPage.module.css'

export function CartPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const user     = useAppSelector((s) => s.auth.user)
  const { items, loading } = useAppSelector((s) => s.cart)

  useEffect(() => {
    if (user) dispatch(fetchCart(user.id))
  }, [user, dispatch])

  const total = items.reduce((sum, item) => {
    const raw = item.product.prices[0]?.price ?? ''
    const num = parseFloat(raw.replace(/[^\d.]/g, ''))
    return sum + (isNaN(num) ? 0 : num * item.quantity)
  }, 0)

  const totalStr = total > 0
    ? `₸${Math.round(total).toLocaleString('ru-KZ')}`
    : null

  if (!user) {
    return (
      <div className={styles.page}>
        <Navbar />
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>🛒</div>
          <h2>Войдите в аккаунт</h2>
          <p>Чтобы добавлять товары в корзину</p>
          <button className={styles.loginBtn} onClick={() => dispatch(authActions.openModal('login'))}>
            Войти / Зарегистрироваться
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.container}>

        <div className={styles.pageHeader}>
          <div>
            <h1 className={styles.title}>Корзина</h1>
            <p className={styles.sub}>{items.length === 0 ? 'Пусто' : `${items.length} ${plural(items.length, 'товар', 'товара', 'товаров')}`}</p>
          </div>
          {items.length > 0 && (
            <button className={styles.clearBtn} onClick={() => dispatch(clearCart(user.id))}>
              Очистить корзину
            </button>
          )}
        </div>

        {loading && <div className={styles.loaderWrap}><Spinner size="md" /></div>}

        {!loading && items.length === 0 && (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}>🛒</div>
            <h2>Корзина пуста</h2>
            <p>Добавляйте товары из результатов поиска</p>
            <button className={styles.loginBtn} onClick={() => navigate('/')}>Найти товары</button>
          </div>
        )}

        {!loading && items.length > 0 && (
          <div className={styles.layout}>
            <div className={styles.itemsList}>
              {items.map(item => {
                const price = item.product.prices[0]
                return (
                  <div key={item.id} className={styles.cartItem}>
                    {item.product.image && (
                      <img src={item.product.image} alt={item.product.name} className={styles.itemImg}
                        onError={e => { e.currentTarget.style.display = 'none' }} />
                    )}
                    <div className={styles.itemBody}>
                      <div className={styles.itemStore}>{item.product.brand}</div>
                      <h3 className={styles.itemName}>{item.product.name}</h3>
                      {price && (
                        <div className={styles.itemPrice}>{price.price}</div>
                      )}
                      {item.product.deliveryDays && (
                        <div className={styles.itemDelivery}>
                          {item.product.deliveryDays === 1 ? '⚡' : '📍'} Доставка {item.product.deliveryDays === 1 ? 'за 1 день' : `~${item.product.deliveryDays} дней`}
                        </div>
                      )}
                    </div>
                    <div className={styles.itemRight}>
                      <div className={styles.qtyControl}>
                        <button className={styles.qtyBtn}
                          onClick={() => dispatch(updateQuantity({ userId: user.id, id: item.id, quantity: item.quantity - 1 }))}>
                          –
                        </button>
                        <span className={styles.qtyNum}>{item.quantity}</span>
                        <button className={styles.qtyBtn}
                          onClick={() => dispatch(updateQuantity({ userId: user.id, id: item.id, quantity: item.quantity + 1 }))}>
                          +
                        </button>
                      </div>
                      <button className={styles.removeBtn}
                        onClick={() => dispatch(removeFromCart({ userId: user.id, id: item.id }))}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"/>
                          <path d="M19 6l-1 14H6L5 6"/>
                          <path d="M10 11v6M14 11v6"/>
                          <path d="M9 6V4h6v2"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Итог */}
            <div className={styles.summary}>
              <h3 className={styles.summaryTitle}>Итого</h3>
              <div className={styles.summaryRows}>
                <div className={styles.summaryRow}>
                  <span>Товаров</span>
                  <span>{items.reduce((s, i) => s + i.quantity, 0)} шт.</span>
                </div>
                {totalStr && (
                  <div className={styles.summaryRow}>
                    <span>Сумма</span>
                    <strong>{totalStr}</strong>
                  </div>
                )}
              </div>
              <p className={styles.summaryNote}>
                Оформить заказ можно на сайте магазина. Нажмите на товар чтобы перейти.
              </p>
              <div className={styles.summaryLinks}>
                {items.map(item => {
                  const price = item.product.prices[0]
                  if (!price?.url || price.url === '#') return null
                  return (
                    <a key={item.id} href={price.url} target="_blank" rel="noopener noreferrer"
                      className={styles.summaryLink}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
                        <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                      </svg>
                      {item.product.name.slice(0, 30)}{item.product.name.length > 30 ? '…' : ''} → {item.product.brand}
                    </a>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function plural(n: number, one: string, few: string, many: string) {
  if (n % 10 === 1 && n % 100 !== 11) return one
  if ([2,3,4].includes(n % 10) && ![12,13,14].includes(n % 100)) return few
  return many
}
