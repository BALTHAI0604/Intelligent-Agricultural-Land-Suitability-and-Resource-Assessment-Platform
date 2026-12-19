import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Settings as SettingsIcon,
  Languages,
  Check,
  Palette,
  Database,
  LogOut,
  ShieldAlert,
  LandPlot,
  User,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const LANGUAGES = [
  { code: "ta", label: "தமிழ்", english: "Tamil", note: "ta" },
  { code: "en", label: "English", english: "English", note: "en" },
];

export default function Settings() {
  const { t, i18n } = useTranslation();
  const { saveLanguage } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  const current = i18n.language === "en" ? "en" : "ta";

  const choose = async (code) => {
    if (code === current) return;
    setSaving(true);
    await saveLanguage(code);
    success(t("settings.saved"));
    setSaving(false);
  };

  const { logout } = useAuth();

  return (
    <div className="space-y-6">
      <PageHeader icon={SettingsIcon} title={t("settings.title")} subtitle={t("settings.subtitle")} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
            <Languages className="h-5 w-5 text-leaf-600" />
            {t("settings.language")}
          </h2>
          <p className="mt-1 text-xs text-leaf-500">{t("settings.languageHint")}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {LANGUAGES.map((language) => {
              const active = current === language.code;
              return (
                <button
                  key={language.code}
                  type="button"
                  onClick={() => choose(language.code)}
                  disabled={saving}
                  className={`flex items-center justify-between rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? "border-leaf-500 bg-leaf-50"
                      : "border-leaf-100 bg-white hover:border-leaf-300"
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-leaf-900">{language.label}</p>
                    {language.english !== language.label && (
                      <p className="text-xs text-leaf-500">{language.english}</p>
                    )}
                  </div>
                  {active && (
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-leaf-600 text-white">
                      <Check className="h-4 w-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="card">
          <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
            <Palette className="h-5 w-5 text-leaf-600" />
            {t("settings.appearance")}
          </h2>
          <p className="mt-2 rounded-xl bg-leaf-50 p-3 text-sm text-leaf-600">
            {t("settings.appearanceLight")}
          </p>
          <div className="mt-4 flex items-center gap-2">
            <span className="h-8 w-8 rounded-full bg-leaf-600" />
            <span className="h-8 w-8 rounded-full bg-leaf-300" />
            <span className="h-8 w-8 rounded-full bg-sun" />
            <span className="h-8 w-8 rounded-full bg-soil-400" />
            <span className="h-8 w-8 rounded-full bg-cream ring-1 ring-leaf-200" />
          </div>
        </section>

        <section className="card">
          <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
            <Database className="h-5 w-5 text-leaf-600" />
            {t("settings.aboutData")}
          </h2>
          <p className="mt-2 text-sm text-leaf-600">{t("settings.aboutDataText")}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Link to="/lands" className="btn-secondary !py-2 text-xs">
              <LandPlot className="h-4 w-4" />
              {t("nav.lands")}
            </Link>
            <Link to="/profile" className="btn-secondary !py-2 text-xs">
              <User className="h-4 w-4" />
              {t("nav.profile")}
            </Link>
          </div>
        </section>

        <section className="card border-red-100">
          <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
            <ShieldAlert className="h-5 w-5 text-red-500" />
            {t("settings.dangerZone")}
          </h2>
          <p className="mt-2 text-sm text-leaf-600">{t("settings.dataNote")}</p>
          <button
            type="button"
            className="btn mt-4 w-full bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-100"
            onClick={() => {
              logout();
              navigate("/login", { replace: true });
            }}
          >
            <LogOut className="h-4 w-4" />
            {t("settings.logoutAll")}
          </button>
        </section>
      </div>
    </div>
  );
}
