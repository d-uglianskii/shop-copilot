import { useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/providers/hooks'
import { authActions, register, loginUser } from '@/features/auth'
import styles from './AuthModal.module.css'

export function AuthModal() {
  const dispatch = useAppDispatch()
  const { isModalOpen, modalTab } = useAppSelector((s) => s.auth)

  const [name, setName]       = useState('')
  const [email, setEmail]     = useState('')
  const [password, setPass]   = useState('')
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  if (!isModalOpen) return null

  const reset = () => { setName(''); setEmail(''); setPass(''); setError('') }

  const switchTab = (tab: 'login' | 'register') => {
    dispatch(authActions.setModalTab(tab))
    reset()
  }

  const handleSubmit = async () => {
    setError('')
    if (!email || !password) { setError('Заполните все поля'); return }
    if (modalTab === 'register' && !name) { setError('Введите имя'); return }
    if (password.length < 6) { setError('Пароль минимум 6 символов'); return }

    setLoading(true)
    try {
      const user = modalTab === 'register'
        ? register(name, email, password)
        : loginUser(email, password)
      dispatch(authActions.login(user))
      reset()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.overlay} onClick={() => dispatch(authActions.closeModal())}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.close} onClick={() => dispatch(authActions.closeModal())} aria-label="Закрыть">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>

        <div className={styles.logo}>
          <div className={styles.logoIcon}>
            <svg width="20" height="20" viewBox="0 0 34 34" fill="none">
              <path d="M6 9h22l-3 16H9L6 9z" fill="white" opacity="0.9"/>
              <path d="M11 9V7a6 6 0 0112 0v2" stroke="white" strokeWidth="2" strokeLinecap="round" fill="none"/>
            </svg>
          </div>
          ShopCopilot
        </div>

        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${modalTab === 'login' ? styles.tabActive : ''}`}
            onClick={() => switchTab('login')}
          >Войти</button>
          <button
            className={`${styles.tab} ${modalTab === 'register' ? styles.tabActive : ''}`}
            onClick={() => switchTab('register')}
          >Регистрация</button>
        </div>

        <div className={styles.form}>
          {modalTab === 'register' && (
            <div className={styles.field}>
              <label className={styles.label}>Имя</label>
              <input
                className={styles.input}
                type="text"
                placeholder="Как вас зовут?"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.label}>Email</label>
            <input
              className={styles.input}
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Пароль</label>
            <input
              className={styles.input}
              type="password"
              placeholder="Минимум 6 символов"
              value={password}
              onChange={(e) => setPass(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <button
            className={styles.submitBtn}
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? '...' : modalTab === 'login' ? 'Войти' : 'Создать аккаунт'}
          </button>

          <p className={styles.switchText}>
            {modalTab === 'login' ? 'Нет аккаунта? ' : 'Уже есть аккаунт? '}
            <button
              className={styles.switchBtn}
              onClick={() => switchTab(modalTab === 'login' ? 'register' : 'login')}
            >
              {modalTab === 'login' ? 'Зарегистрироваться' : 'Войти'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
