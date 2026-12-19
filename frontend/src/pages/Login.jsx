import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mail, Lock, Eye, EyeOff, LogIn, Sprout, ShieldCheck } from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { errorMessage, normalizeError } from "../services/api";
import LanguageToggle from "../components/LanguageToggle";

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.email.trim()) next.email = t("errors.requiredField");
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) next.email = t("errors.invalidEmail");
    if (!form.password) next.password = t("errors.requiredField");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      success(t("auth.loginSuccess"));
      navigate(location.state?.from || "/dashboard", { replace: true });
    } catch (err) {
      const normalized = normalizeError(err);
      if (normalized.status === 401) toastError(t("auth.invalidCredentials"));
      else if (normalized.code === "NETWORK") toastError(t("errors.network"));
      else toastError(normalized.message || t("errors.generic"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl items-stretch gap-0 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16">
      <div className="relative hidden overflow-hidden rounded-l-3xl lg:block">
        <img src="/images/soil-hands.jpg" alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-leaf-900/90 via-leaf-900/40 to-transparent" />
        <div className="absolute bottom-8 left-8 right-8 text-white">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/30">
            <ShieldCheck className="h-4 w-4 text-sun" /> {t("brand.short")}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold">{t("home.heroTitle")}</h2>
          <p className="mt-2 text-sm text-leaf-100">{t("auth.demoNote")}</p>
        </div>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-leaf-100 sm:p-10 lg:rounded-l-none">
        <div className="mb-6 flex items-center justify-between">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-leaf-600 text-white">
            <Sprout className="h-6 w-6" />
          </span>
          <LanguageToggle />
        </div>
        <h1 className="text-2xl font-extrabold text-leaf-900">{t("auth.loginTitle")}</h1>
        <p className="mt-1 text-sm text-leaf-600">{t("auth.loginSubtitle")}</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label className="label" htmlFor="email">{t("auth.email")}</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-leaf-400" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                className={`input pl-9 ${errors.email ? "border-red-400 ring-2 ring-red-100" : ""}`}
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder="farmer@example.com"
              />
            </div>
            {errors.email && <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>}
          </div>

          <div>
            <label className="label" htmlFor="password">{t("auth.password")}</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-leaf-400" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                className={`input px-9 ${errors.password ? "border-red-400 ring-2 ring-red-100" : ""}`}
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-leaf-500 hover:bg-leaf-50"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={t("auth.showPassword")}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="mt-1 text-xs font-medium text-red-600">{errors.password}</p>}
          </div>

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? t("common.loading") : (
              <>
                <LogIn className="h-4 w-4" /> {t("auth.login")}
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-leaf-600">
          {t("auth.noAccount")}{" "}
          <Link className="link" to="/register">{t("auth.register")}</Link>
        </p>
      </div>
    </div>
  );
}


