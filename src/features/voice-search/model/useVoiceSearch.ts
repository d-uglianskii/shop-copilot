import { useState, useRef, useCallback, useEffect } from 'react'

interface SpeechRecognitionAPI extends EventTarget {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onstart:   ((e: Event) => void) | null
  onend:     ((e: Event) => void) | null
  onresult:  ((e: SpeechRecognitionEvent) => void) | null
  onerror:   ((e: SpeechRecognitionErrorEvent) => void) | null
  onnomatch: ((e: Event) => void) | null
}

interface SpeechRecognitionCtor {
  new (): SpeechRecognitionAPI
}

declare global {
  interface Window {
    SpeechRecognition?:       SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
}

export type VoiceStatus = 'idle' | 'listening' | 'processing' | 'error'

interface UseVoiceSearchOptions {
  onResult: (transcript: string) => void
  onError?: (msg: string) => void
}

export function useVoiceSearch({ onResult, onError }: UseVoiceSearchOptions) {
  const [status, setStatus]             = useState<VoiceStatus>('idle')
  const [interim, setInterim]           = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const recRef = useRef<SpeechRecognitionAPI | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Определяем поддержку один раз
  const Ctor: SpeechRecognitionCtor | undefined =
    typeof window !== 'undefined'
      ? (window.SpeechRecognition ?? window.webkitSpeechRecognition)
      : undefined

  const isSupported = !!Ctor

  // Cleanup при размонтировании
  useEffect(() => {
    return () => {
      timeoutRef.current && clearTimeout(timeoutRef.current)
      try { recRef.current?.abort() } catch { /* ignore */ }
    }
  }, [])

  const stop = useCallback(() => {
    timeoutRef.current && clearTimeout(timeoutRef.current)
    try { recRef.current?.stop() } catch { /* ignore */ }
    recRef.current = null
    setStatus('idle')
    setInterim('')
  }, [])

  const start = useCallback(() => {
    if (!Ctor) {
      const msg = 'Голосовой ввод не поддерживается в этом браузере'
      setErrorMessage(msg)
      setStatus('error')
      onError?.(msg)
      return
    }

    // Уже слушаем — стоп
    if (status === 'listening') { stop(); return }

    setErrorMessage('')
    setInterim('')

    let rec: SpeechRecognitionAPI
    try {
      rec = new Ctor()
    } catch (e) {
      const msg = 'Не удалось инициализировать микрофон'
      setErrorMessage(msg)
      setStatus('error')
      onError?.(msg)
      return
    }

    rec.lang            = 'ru-RU'
    rec.interimResults  = true
    rec.continuous      = false
    rec.maxAlternatives = 1

    rec.onstart = () => {
      setStatus('listening')
      // Авто-стоп через 10 сек если молчание
      timeoutRef.current = setTimeout(() => {
        try { rec.stop() } catch { /* ignore */ }
      }, 10000)
    }

    rec.onresult = (e: SpeechRecognitionEvent) => {
      let interimText = ''
      let finalText   = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript
        if (e.results[i].isFinal) finalText += t
        else interimText += t
      }
      setInterim(interimText || finalText)
      if (finalText.trim()) {
        timeoutRef.current && clearTimeout(timeoutRef.current)
        setStatus('processing')
        setInterim('')
        try { rec.stop() } catch { /* ignore */ }
        onResult(finalText.trim())
      }
    }

    rec.onnomatch = () => {
      setStatus('error')
      setErrorMessage('Не удалось распознать речь. Попробуйте ещё раз.')
    }

    rec.onerror = (e: SpeechRecognitionErrorEvent) => {
      timeoutRef.current && clearTimeout(timeoutRef.current)

      // 'aborted' — это мы сами остановили, не ошибка
      if (e.error === 'aborted') { setStatus('idle'); return }

      const messages: Record<string, string> = {
        'not-allowed':       'Нет доступа к микрофону. Разрешите доступ в настройках браузера.',
        'no-speech':         'Речь не обнаружена. Говорите громче или ближе к микрофону.',
        'network':           'Ошибка сети. Проверьте подключение к интернету.',
        'audio-capture':     'Микрофон не найден или занят другим приложением.',
        'service-not-allowed': 'Сервис распознавания речи недоступен.',
      }
      const msg = messages[e.error] ?? `Ошибка: ${e.error}`
      setErrorMessage(msg)
      setStatus('error')
      onError?.(msg)
    }

    rec.onend = () => {
      timeoutRef.current && clearTimeout(timeoutRef.current)
      // Не сбрасываем в idle если processing (результат уже получен)
      setStatus((prev) => prev === 'processing' ? 'idle' : 'idle')
      setInterim('')
      recRef.current = null
    }

    recRef.current = rec
    try {
      rec.start()
    } catch (e) {
      const msg = 'Не удалось запустить микрофон'
      setErrorMessage(msg)
      setStatus('error')
      onError?.(msg)
      recRef.current = null
    }
  }, [Ctor, status, stop, onResult, onError])

  return {
    status,
    interim,
    errorMessage,
    isSupported,
    isListening: status === 'listening',
    start,
    stop,
  }
}
