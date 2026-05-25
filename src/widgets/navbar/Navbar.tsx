import { Link, useNavigate } from 'react-router-dom'
import styles from './Navbar.module.css'

function LogoIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="34" height="34" rx="9" fill="#5B4FCF"/>
      {/* Shopping bag */}
      <path d="M10 13h14l-1.5 11H11.5L10 13z" fill="white" opacity="0.9"/>
      <path d="M13 13v-2a4 4 0 018 0v2" stroke="white" strokeWidth="1.8" strokeLinecap="round"/>
      {/* Sparkle */}
      <path d="M20.5 8.5l.6 1.2 1.2.6-1.2.6-.6 1.2-.6-1.2-1.2-.6 1.2-.6.6-1.2z" fill="#a78bfa"/>
    </svg>
  )
}

export function Navbar() {
  const navigate = useNavigate()
  return (
    <nav className={styles.nav}>
      <Link to="/" className={styles.logo}>
        <LogoIcon />
        ShopCopilot
      </Link>
      <div className={styles.right}>
        <button className={styles.iconBtn} onClick={() => navigate('/')} title="Поиск" aria-label="Поиск">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
        </button>
        <button className={styles.iconBtn} title="Профиль" aria-label="Профиль">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
        </button>
      </div>
    </nav>
  )
}
