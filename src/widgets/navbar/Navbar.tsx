import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { authActions } from '@/features/auth'
import { fetchCart } from '@/features/cart'
import styles from './Navbar.module.css'

function LogoIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
      <rect width="34" height="34" rx="9" fill="#5B4FCF"/>
      <path d="M10 13h14l-1.5 11H11.5L10 13z" fill="white" opacity="0.9"/>
      <path d="M13 13v-2a4 4 0 018 0v2" stroke="white" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M20.5 8.5l.6 1.2 1.2.6-1.2.6-.6 1.2-.6-1.2-1.2-.6 1.2-.6.6-1.2z" fill="#a78bfa"/>
    </svg>
  )
}

const NAV_LINKS = [
  { path: '/',          label: 'Главная' },
  { path: '/trending',  label: 'Рекомендации' },
  { path: '/recurring', label: '🔄 Регулярные' },
]

export function Navbar() {
  const dispatch  = useAppDispatch()
  const navigate  = useNavigate()
  const location  = useLocation()
  const user      = useAppSelector((s) => s.auth.user)
  const cartItems = useAppSelector((s) => s.cart.items)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (user) dispatch(fetchCart(user.id))
  }, [user, dispatch])

  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0)
  const isActive  = (path: string) => location.pathname === path
  const close     = () => setMenuOpen(false)

  return (
    <>
      <nav className={styles.nav}>
        <Link to="/" className={styles.logo} onClick={close}>
          <LogoIcon />
          Almex AI Shopping
        </Link>

        <div className={styles.links}>
          {NAV_LINKS.map(({ path, label }) => (
            <Link key={path} to={path}
              className={`${styles.navLink} ${isActive(path) ? styles.navLinkActive : ''}`}>
              {label}
            </Link>
          ))}
        </div>

        <div className={styles.rightDesktop}>
          {/* Корзина с бейджем */}
          <button className={styles.cartIconBtn} onClick={() => navigate('/cart')} title="Корзина">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 01-8 0"/>
            </svg>
            {cartCount > 0 && <span className={styles.cartBadge}>{cartCount > 9 ? '9+' : cartCount}</span>}
          </button>

          <button className={styles.iconBtn} onClick={() => navigate('/')} title="Поиск">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
          </button>

          {user ? (
            <button className={styles.avatarBtn} onClick={() => navigate('/profile')} title={user.name}>
              {user.name.slice(0, 1).toUpperCase()}
            </button>
          ) : (
            <button className={styles.iconBtn} onClick={() => dispatch(authActions.openModal('login'))}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </button>
          )}
        </div>

        <button className={styles.burger} onClick={() => setMenuOpen(v => !v)} aria-expanded={menuOpen}>
          {menuOpen
            ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          }
          {cartCount > 0 && !menuOpen && <span className={styles.burgerBadge}>{cartCount > 9 ? '9+' : cartCount}</span>}
        </button>
      </nav>

      {menuOpen && (
        <>
          <div className={styles.overlay} onClick={close} />
          <div className={styles.mobileMenu}>
            <div className={styles.mobileLinks}>
              {NAV_LINKS.map(({ path, label }) => (
                <Link key={path} to={path}
                  className={`${styles.mobileLink} ${isActive(path) ? styles.mobileLinkActive : ''}`}
                  onClick={close}>{label}</Link>
              ))}
              <Link to="/cart" className={`${styles.mobileLink} ${styles.mobileCartLink}`} onClick={close}>
                🛒 Корзина {cartCount > 0 && <span className={styles.mobileBadge}>{cartCount}</span>}
              </Link>
            </div>
            <div className={styles.mobileDivider} />
            <div className={styles.mobileActions}>
              {user ? (
                <button className={styles.mobileActionBtn} onClick={() => { navigate('/profile'); close() }}>
                  <div className={styles.mobileAvatar}>{user.name.slice(0,1).toUpperCase()}</div>
                  <div>
                    <div className={styles.mobileUserName}>{user.name}</div>
                    <div className={styles.mobileUserEmail}>{user.email}</div>
                  </div>
                </button>
              ) : (
                <button className={styles.mobileLoginBtn} onClick={() => { dispatch(authActions.openModal('login')); close() }}>
                  Войти / Зарегистрироваться
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </>
  )
}
