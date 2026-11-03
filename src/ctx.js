import { createContext, useContext } from 'react'
import { AuthContext, useAuth } from './context/AuthContext'

export const Ctx = createContext('ar')
export const Auth = AuthContext
export { useAuth }
export const useT = () => { const l = useContext(Ctx); return (a) => a[l === 'ar' ? 0 : 1] }
