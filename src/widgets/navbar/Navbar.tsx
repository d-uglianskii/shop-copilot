import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { authActions } from '@/features/auth'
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
  const dispatch       = useAppDispatch()
  const navigate       = useNavigate()
  const location       = useLocation()
  const user           = useAppSelector((s) => s.auth.user)
  const [menuOpen, setMenuOpen] = useState(false)

  const isActive = (path: string) => location.pathname === path

  const closeMenu = () => setMenuOpen(false)

  return (
    <>
      <nav className={styles.nav}>
        <Link to="/" className={styles.logo} onClick={closeMenu}>
          <LogoIcon />
          ShopCopilot
        </Link>

        {/* Десктоп навигация */}
        <div className={styles.links}>
          {NAV_LINKS.map(({ path, label }) => (
            <Link
              key={path}
              to={path}
              className={`${styles.navLink} ${isActive(path) ? styles.navLinkActive : ''}`}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Десктоп правые кнопки */}
        <div className={styles.rightDesktop}>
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
            <button className={styles.iconBtn} onClick={() => dispatch(authActions.openModal('login'))} title="Войти">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </button>
          )}
        </div>

        {/* Мобильный бургер */}
        <button
          className={styles.burger}
          onClick={() => setMenuOpen(v => !v)}
          aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="3" y1="6" x2="21" y2="6"/>
              <line x1="3" y1="12" x2="21" y2="12"/>
              <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
          )}
        </button>
      </nav>

      {/* Мобильное меню */}
      {menuOpen && (
        <>
          <div className={styles.overlay} onClick={closeMenu} />
          <div className={styles.mobileMenu}>
            <div className={styles.mobileLinks}>
              {NAV_LINKS.map(({ path, label }) => (
                <Link
                  key={path}
                  to={path}
                  className={`${styles.mobileLink} ${isActive(path) ? styles.mobileLinkActive : ''}`}
                  onClick={closeMenu}
                >
                  {label}
                </Link>
              ))}
            </div>

            <div className={styles.mobileDivider} />

            <div className={styles.mobileActions}>
              {user ? (
                <>
                  <button className={styles.mobileActionBtn} onClick={() => { navigate('/profile'); closeMenu() }}>
                    <div className={styles.mobileAvatar}>{user.name.slice(0, 1).toUpperCase()}</div>
                    <div>
                      <div className={styles.mobileUserName}>{user.name}</div>
                      <div className={styles.mobileUserEmail}>{user.email}</div>
                    </div>
                  </button>
                </>
              ) : (
                <button
                  className={styles.mobileLoginBtn}
                  onClick={() => { dispatch(authActions.openModal('login')); closeMenu() }}
                >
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
