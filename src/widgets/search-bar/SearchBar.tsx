import { useState, useRef, KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '@/app/providers/hooks'
import { fetchProducts } from '@/features/product-search'
import { useVoiceSearch } from '@/features/voice-search'
import { Button } from '@/shared/ui/button'
import styles from './SearchBar.module.css'
import { cn } from '@/shared/lib/cn'

interface SearchBarProps {
  compact?: boolean
  initialValue?: string
}

export function SearchBar({ compact = false, initialValue = '' }: SearchBarProps) {
  const [value, setValue] = useState(initialValue)
  const inputRef = useRef<HTMLInputElement>(null)
  const dispatch = useAppDispatch()
  const navigate = useNavigate()

  const handleSearch = () => {
    const q = value.trim()
    if (!q) return
    dispatch(fetchProducts(q))
    navigate(`/results?q=${encodeURIComponent(q)}`)
  }

  const handleKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch()
  }

  const { isListening, interimTranscript, isSupported, start, stop } = useVoiceSearch({
    onResult: (transcript) => {
      setValue(transcript)
      dispatch(fetchProducts(transcript))
      navigate(`/results?q=${encodeURIComponent(transcript)}`)
    },
    onError: (err) => alert('Ошибка голосового ввода: ' + err),
  })

  return (
    <div className={cn(styles.wrap, compact && styles.compact)}>
      <div className={cn(styles.box, isListening && styles.listening)}>
        <svg className={styles.searchIcon} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
        </svg>
        <input
          ref={inputRef}
          type="text"
          value={isListening ? interimTranscript || value : value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKey}
          placeholder={compact ? 'Новый поиск...' : 'Что вы ищете?'}
          className={styles.input}
          aria-label="Поисковый запрос"
        />
        {isSupported && (
          <button
            className={cn(styles.micBtn, isListening && styles.micActive)}
            onClick={isListening ? stop : start}
            title={isListening ? 'Остановить' : 'Голосовой поиск'}
            aria-label={isListening ? 'Остановить голосовой ввод' : 'Начать голосовой ввод'}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              <line x1="12" y1="19" x2="12" y2="23"/>
              <line x1="8" y1="23" x2="16" y2="23"/>
            </svg>
          </button>
        )}
        <Button onClick={handleSearch} size={compact ? 'sm' : 'md'}>
          Найти
        </Button>
      </div>
      {!compact && (
        <p className={styles.hint}>
          Нажмите <kbd>Enter</kbd> для поиска
        </p>
      )}
    </div>
  )
}
