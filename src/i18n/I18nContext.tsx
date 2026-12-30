import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { en, type TranslationDict } from './en';
import { bn } from './bn';

export type Lang = 'bn' | 'en';

interface I18nContextValue {
  lang: Lang;
  t: TranslationDict;
  toggleLang: () => void;
  setLang: (lang: Lang) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = 'smartchukti_lang';

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
      return saved === 'bn' || saved === 'en' ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const t = lang === 'bn' ? bn : en;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.body.classList.toggle('lang-bn', lang === 'bn');
    document.body.classList.toggle('lang-en', lang === 'en');
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage quota/privacy mode failures
    }
  }, [lang]);

  const setLang = (next: Lang) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'en' ? 'bn' : 'en'));

  return (
    <I18nContext.Provider value={{ lang, t, toggleLang, setLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
