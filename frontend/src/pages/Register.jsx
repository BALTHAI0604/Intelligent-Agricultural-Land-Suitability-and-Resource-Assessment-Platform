import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  Sprout,
  ChevronDown,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { errorMessage, normalizeError, metaApi } from "../services/api";
import LanguageToggle from "../components/LanguageToggle";

const FALLBACK_DISTRICTS = [
  "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri",
  "Dindigul", "Erode", "Kallakurichi", "Kanchipuram", "Kanyakumari", "Karur",
  "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam", "Namakkal",
  "Nilgiris", "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet",
  "Salem", "Sivaganga", "Tenkasi", "Thanjavur", "Theni", "Thoothukudi",
  "Tiruchirappalli", "Tirunelveli", "Tirupathur", "Tiruppur", "Tiruvallur",
  "Tiruvannamalai", "Tiruvarur", "Vellore", "Viluppuram", "Virudhunagar",
];

const initialForm = {
  full_name: "",
  email: "",
  mobile_number: "",
  state: "Tamil Nadu",
  district: "",
  village: "",
  password: "",
  confirm_password: "",
  preferred_language: "ta",
};

export default function Register() {
  const { t, i18n } = useTranslation();
  const { register } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [districts, setDistricts] = useState(FALLBACK_DISTRICTS);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    metaApi
      .get()
      .then((response) => {
        if (Array.isArray(response.data?.districts) && response.data.districts.length) {
          setDistricts(response.data.districts);
        }
      })
      .catch(() => {
        // Fallback list already loaded.
      });
  }, []);

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const validate = () => {
    const next = {};
    if (!form.full_name.trim()) next.full_name = t("errors.requiredField");
    else if (form.full_name.trim().length < 2) next.full_name = t("errors.minLength");
    if (!form.email.trim()) next.email = t("errors.requiredField");
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) next.email = t("errors.invalidEmail");
    const digits = form.mobile_number.replace(/\D/g, "");
    if (!form.mobile_number) next.mobile_number = t("errors.requiredField");
    else if (digits.length < 10 || digits.length > 15) next.mobile_number = t("auth.mobileHint");
    if (!form.state.trim()) next.state = t("errors.requiredField");
    else if (form.state.trim().length < 2) next.state = t("errors.minLength");
    if (!form.district) next.district = t("errors.requiredField");
    if (!form.village.trim()) next.village = t("errors.requiredField");
    else if (form.village.trim().length < 2) next.village = t("errors.minLength");
    if (!form.password) next.password = t("errors.requiredField");
    else if (form.password.length < 8) next.password = t("auth.passwordHint");
    else if (
      !/[A-Z]/.test(form.password) ||
      !/[a-z]/.test(form.password) ||
      !/[0-9]/.test(form.password)
    ) {
      next.password = t("auth.passwordRule");
    }
    if (form.password !== form.confirm_password) next.confirm_password = t("errors.passwordMismatch");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const serverFieldErrors = (normalized) => {
    const mapped = {};
    const items = Array.isArray(normalized.errors) ? normalized.errors : [];
    for (const item of items) {
      const field = item.field || "";
      const message = (item.message || "").toLowerCase();
      if (field === "email") mapped.email = t("errors.invalidEmail");
      else if (field === "mobile_number") mapped.mobile_number = t("auth.mobileHint");
      else if (field === "password") {
        mapped.password = /upper|lower|digit/i.test(message)
          ? t("auth.passwordRule")
          : t("auth.passwordHint");
      } else if (field === "confirm_password") mapped.confirm_password = t("errors.passwordMismatch");
      else if (field === "full_name") mapped.full_name = t("errors.minLength");
      else if (field === "state") mapped.state = t("errors.minLength");
      else if (field === "district") mapped.district = t("errors.requiredField");
      else if (field === "village") mapped.village = t("errors.minLength");
      else if (field === "preferred_language") mapped.preferred_language = t("errors.generic");
      else if (/password/i.test(message)) mapped.confirm_password = t("errors.passwordMismatch");
    }
    return mapped;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await register({
        ...form,
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        mobile_number: form.mobile_number.replace(/\D/g, ""),
        village: form.village.trim(),
      });
      i18n.changeLanguage(form.preferred_language);
      success(t("auth.registerSuccess"));
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const normalized = normalizeError(err);
      if (normalized.status === 409) toastError(t("auth.emailExists"));
      else if (normalized.code === "NETWORK") toastError(t("errors.network"));
      else if (normalized.status === 422) {
        const fieldErrors = serverFieldErrors(normalized);
        setErrors((current) => ({ ...current, ...fieldErrors }));
        const firstMessage = Object.values(fieldErrors)[0] || t("errors.validation");
        toastError(firstMessage);
      } else toastError(normalized.message || t("errors.generic"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-6xl items-stretch px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16">
      <div className="relative hidden overflow-hidden rounded-l-3xl lg:block">
        <img src="/images/sprout.jpg" alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-leaf-900/90 via-leaf-900/40 to-transparent" />
        <div className="absolute bottom-8 left-8 right-8 text-white">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold ring-1 ring-white/30">
            <Sprout className="h-4 w-4 text-sun" /> {t("brand.short")}
          </span>
          <h2 className="mt-3 text-2xl font-extrabold">{t("auth.registerTitle")}</h2>
          <p className="mt-2 text-sm text-leaf-100">{t("auth.registerSubtitle")}</p>
        </div>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-soft ring-1 ring-leaf-100 sm:p-10 lg:rounded-l-none">
        <div className="mb-6 flex items-center justify-between">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-leaf-600 text-white">
            <Sprout className="h-6 w-6" />
          </span>
          <LanguageToggle />
        </div>
        <h1 className="text-2xl font-extrabold text-leaf-900">{t("auth.registerTitle")}</h1>
        <p className="mt-1 text-sm text-leaf-600">{t("auth.registerSubtitle")}</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <Field label={t("auth.fullName")} error={errors.full_name} icon={User}>
            <input
              className="input pl-9"
              value={form.full_name}
              onChange={(event) => update("full_name", event.target.value)}
              placeholder={t("auth.fullName")}
              autoComplete="name"
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("auth.email")} error={errors.email} icon={Mail}>
              <input
                type="email"
                className="input pl-9"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="farmer@example.com"
                autoComplete="email"
              />
            </Field>
            <Field label={t("auth.mobile")} error={errors.mobile_number} icon={Phone}>
              <input
                className="input pl-9"
                value={form.mobile_number}
                onChange={(event) => update("mobile_number", event.target.value)}
                placeholder="98xxxxxxxx"
                autoComplete="tel"
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("auth.state")} error={errors.state}>
              <input
                className="input"
                value={form.state}
                onChange={(event) => update("state", event.target.value)}
              />
            </Field>
            <Field label={t("auth.district")} error={errors.district}>
              <div className="relative">
                <select
                  className="select pr-9"
                  value={form.district}
                  onChange={(event) => update("district", event.target.value)}
                >
                  <option value="">{t("auth.selectDistrict")}—</option>
                  {districts.map((district) => (
                    <option key={district} value={district}>{district}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-leaf-400" />
              </div>
            </Field>
          </div>

          <Field label={t("auth.village")} error={errors.village} icon={MapPin}>
            <input
              className="input pl-9"
              value={form.village}
              onChange={(event) => update("village", event.target.value)}
              placeholder={t("auth.village")}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("auth.password")} error={errors.password} icon={Lock}>
              <input
                type={showPassword ? "text" : "password"}
                className="input pl-9 pr-10"
                value={form.password}
                onChange={(event) => update("password", event.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-leaf-500 hover:bg-leaf-50"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={t("auth.showPassword")}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </Field>
            <Field label={t("auth.confirmPassword")} error={errors.confirm_password} icon={Lock}>
              <input
                type={showPassword ? "text" : "password"}
                className="input pl-9"
                value={form.confirm_password}
                onChange={(event) => update("confirm_password", event.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </Field>
          </div>
          <p className="text-xs text-leaf-500">
            {t("auth.passwordRule")} {t("auth.mobileHint")}
          </p>

          <Field label={t("auth.preferredLanguage")} error={errors.preferred_language}>
            <select
              className="select"
              value={form.preferred_language}
              onChange={(event) => update("preferred_language", event.target.value)}
            >
              <option value="ta">தமிழ் (Tamil)</option>
              <option value="en">{t("common.english")}</option>
            </select>
          </Field>

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? t("common.loading") : (
              <>
                <UserPlus className="h-4 w-4" /> {t("auth.register")}
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-leaf-600">
          {t("auth.haveAccount")}{" "}
          <Link className="link" to="/login">{t("auth.login")}</Link>
        </p>
      </div>
    </div>
  );
}

function Field({ label, error, icon: Icon, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-leaf-400" />}
        {children}
      </div>
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}



