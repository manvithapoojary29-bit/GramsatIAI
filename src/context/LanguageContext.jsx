import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  LANGUAGES,
  TRANSLATIONS,
  createTranslator,
  pickLang,
  formatMessage,
  formatDistrict,
} from '../i18n';

const STORAGE_KEY = 'gram_sathi_lang';
const SUPPORTED_CODES = LANGUAGES.map((l) => l.code);

const LanguageContext = createContext(null);

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && SUPPORTED_CODES.includes(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  function setLanguage(nextLang) {
    if (!SUPPORTED_CODES.includes(nextLang)) return;
    setLanguageState(nextLang);
    try {
      localStorage.setItem(STORAGE_KEY, nextLang);
    } catch {
      // ignore storage errors
    }
  }

  useEffect(() => {
    const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
    document.documentElement.lang = language;
    if (dict.pageTitle) {
      document.title = dict.pageTitle;
    }
  }, [language]);

  const value = useMemo(() => {
    const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
    const t = createTranslator(language);
    return {
      language,
      setLanguage,
      dict,
      t,
      pickLang: (map) => pickLang(language, map),
      formatMessage,
      formatDistrict: (code) => formatDistrict(code, language),
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    const t = createTranslator('en');
    return {
      language: 'en',
      setLanguage: () => {},
      dict: TRANSLATIONS.en,
      t,
      pickLang: (map) => pickLang('en', map),
      formatMessage,
      formatDistrict: (code) => formatDistrict(code, 'en'),
    };
  }
  return ctx;
}
