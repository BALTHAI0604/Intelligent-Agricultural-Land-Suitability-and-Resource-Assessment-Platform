import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  Save,
  KeyRound,
  ShieldCheck,
  Languages,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import LanguageToggle from "../components/LanguageToggle";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authApi, errorMessage, metaApi, normalizeError } from "../services/api";
import { formatDate, localeFor } from "../utils/helpers";

export default function Profile() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const { user, updateUser } = useAuth();
  const { success, error: toastError } = useToast();

  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    mobile_number: user?.mobile_number || "",
    state: user?.state || "Tamil Nadu",
    district: user?.district || "",
    village: user?.village || "",
  });
  const [errors, setErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    metaApi.get().then((response) => setMeta(response.data)).catch(() => setMeta(null));
  }, []);

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || "",
        mobile_number: user.mobile_number || "",
        state: user.state || "Tamil Nadu",
        district: user.district || "",
        village: user.village || "",
      });
    }
  }, [user]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const updatePassword = (key, value) =>
    setPasswordForm((current) => ({ ...current, [key]: value }));

  const validateProfile = () => {
    const next = {};
    if (!form.full_name.trim() || form.full_name.trim().length < 2) {
      next.full_name = t("errors.requiredField");
    }
    const digits = form.mobile_number.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) next.mobile_number = t("auth.mobileHint");
    if (!form.district.trim()) next.district = t("errors.requiredField");
    if (!form.village.trim()) next.village = t("errors.requiredField");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    if (!validateProfile()) return;
    setSavingProfile(true);
    try {
      const { data } = await authApi.updateProfile({
        full_name: form.full_name.trim(),
        mobile_number: form.mobile_number.trim(),
        state: form.state.trim() || "Tamil Nadu",
        district: form.district.trim(),
        village: form.village.trim(),
      });
      updateUser(data);
      success(t("profile.updated"));
    } catch (err) {
      toastError(errorMessage(err, t));
    } finally {
      setSavingProfile(false);
    }
  };

  const validatePassword = () => {
    const next = {};
    if (!passwordForm.current_password) next.current_password = t("errors.requiredField");
    if (passwordForm.new_password.length < 8) {
      next.new_password = t("auth.passwordHint");
    } else if (
      !/[A-Z]/.test(passwordForm.new_password) ||
      !/[a-z]/.test(passwordForm.new_password) ||
      !/[0-9]/.test(passwordForm.new_password)
    ) {
      next.new_password = t("auth.passwordRule");
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      next.confirm_password = t("errors.passwordMismatch");
    }
    setPasswordErrors(next);
    return Object.keys(next).length === 0;
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    if (!validatePassword()) return;
    setSavingPassword(true);
    try {
      await authApi.changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });
      success(t("common.saved"));
      setPasswordForm({ current_password: "", new_password: "", confirm_password: "" });
      setPasswordErrors({});
    } catch (err) {
      const normalized = normalizeError(err);
      if (normalized.code === "INVALID_PASSWORD") toastError(t("auth.invalidCredentials"));
      else toastError(normalized.message || t("errors.generic"));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={UserIcon} title={t("profile.title")} subtitle={t("profile.subtitle")} />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-1">
          <div className="flex items-center gap-3">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-leaf-600 text-xl font-extrabold text-white">
              {(user?.full_name || "?").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-leaf-900">{user?.full_name}</h2>
              <p className="truncate text-xs text-leaf-500">{user?.email}</p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <InfoRow icon={Mail} label={t("auth.email")} value={user?.email || "—"} />
            <InfoRow icon={Phone} label={t("auth.mobile")} value={user?.mobile_number || "—"} />
            <InfoRow
              icon={MapPin}
              label={t("auth.village")}
              value={[user?.village, user?.district].filter(Boolean).join(", ") || "—"}
            />
            <InfoRow
              icon={CalendarDays}
              label={t("profile.joined")}
              value={user?.created_at ? formatDate(user.created_at, localeFor(lang)) : "—"}
            />
          </dl>

          <div className="mt-5 rounded-xl bg-leaf-50 p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-leaf-700">
              <Languages className="h-3.5 w-3.5" />
              {t("profile.languagePref")}
            </p>
            <div className="mt-2">
              <LanguageToggle />
            </div>
          </div>
        </section>

        <div className="space-y-6 lg:col-span-2">
          <form className="card space-y-4" onSubmit={handleProfileSubmit} noValidate>
            <h2 className="text-lg font-bold text-leaf-900">{t("profile.accountInfo")}</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("auth.fullName")} error={errors.full_name}>
                <input
                  className="input"
                  value={form.full_name}
                  onChange={(event) => update("full_name", event.target.value)}
                />
              </Field>
              <Field label={t("auth.mobile")} error={errors.mobile_number}>
                <input
                  className="input"
                  value={form.mobile_number}
                  onChange={(event) => update("mobile_number", event.target.value)}
                  inputMode="tel"
                />
              </Field>
              <Field label={t("auth.state")}>
                <input
                  className="input"
                  value={form.state}
                  onChange={(event) => update("state", event.target.value)}
                />
              </Field>
              <Field label={t("auth.district")} error={errors.district}>
                <select
                  className="select"
                  value={form.district}
                  onChange={(event) => update("district", event.target.value)}
                >
                  <option value="">—</option>
                  {(meta?.districts || []).map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                  {form.district && !(meta?.districts || []).includes(form.district) && (
                    <option value={form.district}>{form.district}</option>
                  )}
                </select>
              </Field>
              <Field label={t("auth.village")} error={errors.village}>
                <input
                  className="input"
                  value={form.village}
                  onChange={(event) => update("village", event.target.value)}
                />
              </Field>
              <Field label={t("auth.email")}>
                <input className="input bg-leaf-50" value={user?.email || ""} disabled readOnly />
              </Field>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="btn-primary" disabled={savingProfile}>
                <Save className="h-4 w-4" />
                {savingProfile ? t("common.saving") : t("common.save")}
              </button>
            </div>
          </form>

          <form className="card space-y-4" onSubmit={handlePasswordSubmit} noValidate>
            <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
              <KeyRound className="h-5 w-5 text-leaf-600" />
              {t("profile.changePassword")}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("profile.currentPassword")} error={passwordErrors.current_password}>
                <input
                  type="password"
                  className="input"
                  autoComplete="current-password"
                  value={passwordForm.current_password}
                  onChange={(event) => updatePassword("current_password", event.target.value)}
                />
              </Field>
              <Field label={t("profile.newPassword")} error={passwordErrors.new_password}>
                <input
                  type="password"
                  className="input"
                  autoComplete="new-password"
                  value={passwordForm.new_password}
                  onChange={(event) => updatePassword("new_password", event.target.value)}
                />
              </Field>
              <Field label={t("auth.confirmPassword")} error={passwordErrors.confirm_password}>
                <input
                  type="password"
                  className="input"
                  autoComplete="new-password"
                  value={passwordForm.confirm_password}
                  onChange={(event) => updatePassword("confirm_password", event.target.value)}
                />
              </Field>
            </div>
            <p className="flex items-start gap-2 rounded-xl bg-leaf-50 p-3 text-xs text-leaf-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-leaf-500" />
              {t("auth.passwordRule")} {t("profile.passwordNote")}
            </p>
            <div className="flex justify-end">
              <button type="submit" className="btn-primary" disabled={savingPassword}>
                <KeyRound className="h-4 w-4" />
                {savingPassword ? t("common.saving") : t("common.update")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-leaf-400" />
      <div className="min-w-0">
        <dt className="text-[10px] font-semibold uppercase tracking-wide text-leaf-400">{label}</dt>
        <dd className="truncate text-sm font-medium text-leaf-800">{value}</dd>
      </div>
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

