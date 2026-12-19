import { useTranslation } from "react-i18next";
import { Languages } from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function LanguageToggle({ compact = false, light = false }) {
  const { i18n, t } = useTranslation();
  const { saveLanguage, isAuthenticated } = useAuth();
  const current = i18n.language === "en" ? "en" : "ta";

  const choose = (lang) => {
    if (lang === current) return;
    if (isAuthenticated) {
      saveLanguage(lang);
    } else {
      i18n.changeLanguage(lang);
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full p-1 text-xs font-semibold ${
        light ? "bg-white/15 text-white" : "bg-leaf-100 text-leaf-700"
      }`}
      role="group"
      aria-label={t("common.language")}
    >
      {!compact && <Languages className="ml-1.5 h-4 w-4 opacity-80" />}
      <button
        type="button"
        onClick={() => choose("ta")}
        className={`rounded-full px-2.5 py-1 transition-colors ${
          current === "ta"
            ? light
              ? "bg-white text-leaf-800"
              : "bg-white text-leaf-800 shadow-sm"
            : light
            ? "hover:bg-white/20"
            : "hover:bg-white/60"
        }`}
        aria-pressed={current === "ta"}
      >தமிழ்</button>
      <button
        type="button"
        onClick={() => choose("en")}
        className={`rounded-full px-2.5 py-1 transition-colors ${
          current === "en"
            ? light
              ? "bg-white text-leaf-800"
              : "bg-white text-leaf-800 shadow-sm"
            : light
            ? "hover:bg-white/20"
            : "hover:bg-white/60"
        }`}
        aria-pressed={current === "en"}
      >
        English
      </button>
    </div>
  );
}


