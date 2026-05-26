import { useState, useRef, KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch } from '@/app/providers/hooks'
import { fetchProducts } from '@/features/product-search'
import { useVoiceSearch } from '@/features/voice-search'
import { Button } from '@/shared/ui/button'
import { cn } from '@/shared/lib/cn'
import styles from './SearchBar.module.css'

interface SearchBarProps {
  compact?:      boolean
  initialValue?: string
}

export function SearchBar({ compact = false, initialValue = '' }: SearchBarProps) {
  const [value, setValue]         = useState(initialValue)
  const [voiceError, setVoiceErr] = useState('')
  const inputRef                  = useRef<HTMLInputElement>(null)
  const dispatch                  = useAppDispatch()
  const navigate                  = useNavigate()

  const doSearch = (q: string) => {
    const trimmed = q.trim()
    if (!trimmed) return
    setValue(trimmed)
    dispatch(fetchProducts(trimmed))
    navigate(`/results?q=${encodeURIComponent(trimmed)}`)
  }

  const handleKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter') doSearch(value)
  }

  const { status, interim, isSupported, start, stop } = useVoiceSearch({
    onResult: (transcript) => {
      setVoiceErr('')
      doSearch(transcript)
    },
    onError: (msg) => setVoiceErr(msg),
  })

  const isListening = status === 'listening'
  const displayValue = isListening && interim ? interim : value

  return (
    <div className={cn(styles.wrap, compact && styles.compact)}>
      <div className={cn(styles.box, isListening && styles.active)}>
        <svg className={styles.searchIcon} width="18" height="18" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
        </svg>

        <input
          ref={inputRef}
          type="text"
          value={displayValue}
          onChange={(e) => { if (!isListening) setValue(e.target.value) }}
          onKeyDown={handleKey}
          placeholder={compact ? 'Новый поиск...' : 'Что вы ищете?'}
          className={styles.input}
          readOnly={isListening}
          aria-label="Поисковый запрос"
        />

        {isSupported && (
          <button
            type="button"
            className={cn(styles.micBtn, isListening && styles.micActive)}
            onClick={isListening ? stop : start}
            title={isListening ? 'Остановить' : 'Голосовой поиск'}
            aria-label={isListening ? 'Остановить голосовой ввод' : 'Голосовой поиск'}
            aria-pressed={isListening}
          >
            {isListening ? (
              /* Анимированный стоп */
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <rect x="6" y="6" width="12" height="12" rx="2"/>
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <line x1="12" y1="19" x2="12" y2="23"/>
                <line x1="8"  y1="23" x2="16" y2="23"/>
              </svg>
            )}
          </button>
        )}

        <Button onClick={() => doSearch(value)} size={compact ? 'sm' : 'md'} disabled={isListening}>
          Найти
        </Button>
      </div>

      {/* Подсказка об ошибке микрофона */}
      {voiceError && (
        <p className={styles.voiceError}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          {voiceError}
        </p>
      )}

      {/* Индикатор прослушивания */}
      {isListening && (
        <p className={styles.listeningHint}>
          <span className={styles.dot} /> Говорите...
          {interim && <em> «{interim}»</em>}
        </p>
      )}

      {!compact && !voiceError && !isListening && (
        <p className={styles.hint}>
          Нажмите <kbd>Enter</kbd> для поиска
          {isSupported && ' или используйте микрофон'}
        </p>
      )}
    </div>
  )
}
