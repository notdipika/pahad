'use client'
import { useState, useEffect, useCallback } from 'react'
import en from '@/i18n/en.json'
import ne from '@/i18n/ne.json'

type Lang = 'en' | 'ne'
const TRANSLATIONS = { en, ne }

function get(obj: Record<string, unknown>, path: string): string {
  return path.split('.').reduce((acc: unknown, key) => {
    if (typeof acc === 'object' && acc !== null) return (acc as Record<string, unknown>)[key]
    return ''
  }, obj) as string
}

export function useI18n() {
  const [lang, setLang] = useState<Lang>('en')

  useEffect(() => {
    const stored = localStorage.getItem('pahad_lang') as Lang | null
    if (stored === 'en' || stored === 'ne') setLang(stored)
  }, [])

  const toggleLang = useCallback(() => {
    setLang(prev => {
      const next = prev === 'en' ? 'ne' : 'en'
      localStorage.setItem('pahad_lang', next)
      return next
    })
  }, [])

  const t = useCallback((path: string): string => {
    return get(TRANSLATIONS[lang] as unknown as Record<string, unknown>, path) || path
  }, [lang])

  return { t, lang, toggleLang }
}
