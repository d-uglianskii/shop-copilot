import { useEffect, useState } from 'react'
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
  const [checkoutDone, setCheckoutDone] = useState(false)

  useEffect(() => {
    if (user) dispatch(fetchCart(user.id))
  }, [user, dispatch])

  const total = items.reduce((sum, item) => {
    const num = parseFloat((item.product.prices[0]?.price ?? '').replace(/[^\d.]/g, ''))
    return sum + (isNaN(num) ? 0 : num * item.quantity)
  }, 0)

  const totalStr = total > 0 ? `₸${Math.round(total).toLocaleString('ru-KZ')}` : null
  const itemsCount = items.reduce((s, i) => s + i.quantity, 0)

  const handleCheckout = () => {
    // Открываем каждый товар в новой вкладке
    items.forEach(item => {
      const url = item.product.prices[0]?.url
      if (url && url !== '#') window.open(url, '_blank')
    })
    setCheckoutDone(true)
  }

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
            <p className={styles.sub}>
              {items.length === 0 ? 'Пусто' : `${itemsCount} ${plural(itemsCount, 'товар', 'товара', 'товаров')}`}
            </p>
          </div>
          {items.length > 0 && (
            <button className={styles.clearBtn} onClick={() => dispatch(clearCart(user.id))}>
              Очистить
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
            {/* Список товаров */}
            <div className={styles.itemsList}>
              {items.map(item => {
                const price = item.product.prices[0]
                return (
                  <div key={item.id} className={styles.cartItem}>
                    {item.product.image && (
                      <img src={item.product.image} alt={item.product.name}
                        className={styles.itemImg}
                        onError={e => { e.currentTarget.style.display = 'none' }} />
                    )}
                    <div className={styles.itemBody}>
                      <div className={styles.itemStore}>{item.product.brand}</div>
                      <h3 className={styles.itemName}>{item.product.name}</h3>
                      {price && <div className={styles.itemPrice}>{price.price}</div>}
                      {item.product.deliveryDays && (
                        <div className={styles.itemDelivery}>
                          {item.product.deliveryDays === 1 ? '⚡' : '📍'}
                          {' '}Доставка {item.product.deliveryDays === 1
                            ? 'за 1 день'
                            : `~${item.product.deliveryDays} дней`}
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
                          <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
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
                  <span>{itemsCount} шт.</span>
                </div>
                <div className={styles.summaryRow}>
                  <span>Магазинов</span>
                  <span>{new Set(items.map(i => i.product.brand)).size}</span>
                </div>
                {totalStr && (
                  <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
                    <span>Сумма</span>
                    <strong>{totalStr}</strong>
                  </div>
                )}
              </div>

              {/* Кнопка оформления */}
              {checkoutDone ? (
                <div className={styles.checkoutDone}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  Магазины открыты в новых вкладках
                </div>
              ) : (
                <button className={styles.checkoutBtn} onClick={handleCheckout}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                  Оформить заказ
                </button>
              )}

              <p className={styles.checkoutNote}>
                Товары из разных магазинов — каждый откроется в отдельной вкладке
              </p>

              {/* Прямые ссылки на каждый товар */}
              <div className={styles.storeLinks}>
                {items.map(item => {
                  const price = item.product.prices[0]
                  if (!price?.url || price.url === '#') return null
                  return (
                    <a key={item.id} href={price.url} target="_blank" rel="noopener noreferrer"
                      className={styles.storeLink}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
                        <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                      </svg>
                      <span>{item.product.name.slice(0, 28)}{item.product.name.length > 28 ? '…' : ''}</span>
                      <span className={styles.storeLinkBrand}>{item.product.brand}</span>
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
