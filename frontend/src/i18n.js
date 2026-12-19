import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";
import ta from "./locales/ta.json";

export const LANGUAGES = [
  { code: "ta", label: "தமிழ்", english: "Tamil" },
  { code: "en", label: "English", english: "English" },
];

const STORAGE_KEY = "agri_lang";

function initialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "ta" || saved === "en") return saved;
  } catch {
    // localStorage can be unavailable in private mode; fall back to Tamil.
  }
  // Tamil is the default language for new visitors.
  return "ta";
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ta: { translation: ta },
  },
  lng: initialLanguage(),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
  returnNull: false,
});

export function applyDocumentLanguage(lang) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang;
  }
}

i18n.on("languageChanged", (lang) => {
  applyDocumentLanguage(lang);
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage failures.
  }
});

applyDocumentLanguage(i18n.language);

export default i18n;
