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

export function Navbar() {
  const dispatch  = useAppDispatch()
  const navigate  = useNavigate()
  const location  = useLocation()
  const user      = useAppSelector((s) => s.auth.user)

  const isActive = (path: string) => location.pathname === path

  return (
    <nav className={styles.nav}>
      <Link to="/" className={styles.logo}>
        <LogoIcon />
        ShopCopilot
      </Link>

      <div className={styles.links}>
        <Link to="/" className={`${styles.navLink} ${isActive('/') ? styles.navLinkActive : ''}`}>
          Главная
        </Link>
        <Link to="/trending" className={`${styles.navLink} ${isActive('/trending') ? styles.navLinkActive : ''}`}>
          Рекомендации
        </Link>
      </div>

      <div className={styles.right}>
        <button className={styles.iconBtn} onClick={() => navigate('/')} title="Поиск" aria-label="Поиск">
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
    </nav>
  )
}
