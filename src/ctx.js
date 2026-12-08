import { createContext, useContext, useEffect, useRef } from 'react'
import { AuthContext, useAuth } from './context/AuthContext'

export const Ctx = createContext('ar')
export const Auth = AuthContext
export { useAuth }
export const useT = () => {
  const l = useContext(Ctx)
  return (a) => {
    if (Array.isArray(a) && a.length >= 2) return a[l === 'ar' ? 0 : 1]
    if (typeof a === 'string') return a
    if (import.meta.env?.DEV) {
      console.warn('Missing i18n key/pair:', a)
    }
    return ''
  }
}

/**
 * Calls `reset` when the interface language changes (not on first render).
 * Used to drop messages that were already localized in the previous language.
 */
export function useLangChangeReset(reset) {
  const lang = useContext(Ctx)
  const previous = useRef(lang)

  useEffect(() => {
    if (previous.current !== lang) {
      previous.current = lang
      reset()
    }
  }, [lang, reset])
}
