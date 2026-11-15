import {createContext, useContext, useEffect, useState, type ReactNode} from 'react';
import {es} from './es';
import {campaignSpanish} from '../campaigns/congressional-leadership/translations/es';
import {oregonSpanish} from '../data/states/oregon.es';
export type Language = 'en' | 'es';
export const languageKey = 'dear-representative.language';
export const catalogs: Record<Language, Record<string, string>> = {en:{}, es:{...es, ...campaignSpanish, ...oregonSpanish}};

// English source text is the fallback. Never interpolate by repeated replacement:
// visitor text may itself contain placeholder-like strings.
export function translator(language: Language) {
  return (source: string, values: Record<string, string | number | undefined> = {}): string => {
    const key = source.trim();
    const translated = catalogs[language][key];
    const text = translated === undefined ? source : source.slice(0, source.indexOf(key)) + translated + source.slice(source.indexOf(key) + key.length);
    return text.replace(/\{(\w+)\}/g, (match, name: string) => Object.hasOwn(values, name) ? String(values[name] ?? '') : match);
  };
}
const defaultContext = {language:'en' as Language, setLanguage: (_: Language) => {}, t:translator('en')};
const LanguageContext = createContext(defaultContext);
export function LanguageProvider({children}: {children: ReactNode}) {
  const [language, updateLanguage] = useState<Language>(() => {
    try {return localStorage.getItem(languageKey) === 'es' ? 'es' : 'en';} catch {return 'en';}
  });
  useEffect(() => {
    document.documentElement.lang = language;
    const t = translator(language);
    document.title = t('Oregon Civic Contact');
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('Find Oregon congressional contact channels, prepare your own message, and browse public petitions.'));
  }, [language]);
  function setLanguage(next: Language) {
    updateLanguage(next);
    try {localStorage.setItem(languageKey, next);} catch { /* Storage may be blocked; in-memory switching still works. */ }
  }
  return <LanguageContext.Provider value={{language, setLanguage, t:translator(language)}}>{children}</LanguageContext.Provider>;
}
export const useI18n = () => useContext(LanguageContext);
