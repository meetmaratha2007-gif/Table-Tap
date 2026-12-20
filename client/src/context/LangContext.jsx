import React, { createContext, useContext, useState } from 'react'
import { content } from '../content'

const LangContext = createContext(null)

export function LangProvider({ children }) {
  const [lang, setLang] = useState('en')
  const t = content[lang]
  const toggle = () => setLang(l => (l === 'en' ? 'hi' : 'en'))
  return (
    <LangContext.Provider value={{ lang, t, toggle }}>
      {children}
    </LangContext.Provider>
  )
}

export function useLang() {
  return useContext(LangContext)
}
