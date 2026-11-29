import { createContext, useContext, useEffect, useRef } from 'react'
import { AuthContext, useAuth } from './context/AuthContext'

export const Ctx = createContext('ar')
export const Auth = AuthContext
export { useAuth }
export const useT = () => { const l = useContext(Ctx); return (a) => a[l === 'ar' ? 0 : 1] }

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
