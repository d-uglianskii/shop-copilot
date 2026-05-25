import { useState, useRef, useCallback } from 'react'

interface SpeechRecognitionAPI extends EventTarget {
  lang: string
  interimResults: boolean
  continuous: boolean
  start(): void
  abort(): void
  onstart: ((e: Event) => void) | null
  onresult: ((e: SpeechRecognitionEvent) => void) | null
  onerror: ((e: SpeechRecognitionErrorEvent) => void) | null
  onend: ((e: Event) => void) | null
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionAPI
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
}

interface UseVoiceSearchOptions {
  onResult: (transcript: string) => void
  onError?: (error: string) => void
}

export function useVoiceSearch({ onResult, onError }: UseVoiceSearchOptions) {
  const [isListening, setIsListening] = useState(false)
  const [interimTranscript, setInterimTranscript] = useState('')
  const recognitionRef = useRef<SpeechRecognitionAPI | null>(null)

  const isSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)

  const start = useCallback(() => {
    if (!isSupported) {
      onError?.('Голосовой ввод не поддерживается в этом браузере. Используйте Chrome.')
      return
    }

    const API = (window.SpeechRecognition ?? window.webkitSpeechRecognition)!
    const recognition = new API()
    recognition.lang = 'ru-RU'
    recognition.interimResults = true
    recognition.continuous = false

    recognition.onstart = () => setIsListening(true)

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      let interim = ''
      let final = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += e.results[i][0].transcript
        else interim += e.results[i][0].transcript
      }
      setInterimTranscript(interim || final)
      if (final) {
        onResult(final.trim())
        setInterimTranscript('')
      }
    }

    recognition.onerror = (e: SpeechRecognitionErrorEvent) => {
      setIsListening(false)
      setInterimTranscript('')
      if (e.error !== 'aborted') onError?.(e.error)
    }

    recognition.onend = () => {
      setIsListening(false)
      setInterimTranscript('')
    }

    recognitionRef.current = recognition
    recognition.start()
  }, [isSupported, onResult, onError])

  const stop = useCallback(() => {
    recognitionRef.current?.abort()
    setIsListening(false)
    setInterimTranscript('')
  }, [])

  return { isListening, interimTranscript, isSupported, start, stop }
}
