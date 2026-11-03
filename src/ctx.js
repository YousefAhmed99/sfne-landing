import { createContext, useContext } from 'react'
export const Ctx = createContext('ar')
export const Auth = createContext({})
export const useT = () => { const l = useContext(Ctx); return (a) => a[l === 'ar' ? 0 : 1] }
