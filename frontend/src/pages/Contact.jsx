import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Mail,
  Send,
  ChevronDown,
  HelpCircle,
  MapPin,
  Phone,
  MessageSquare,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import { useToast } from "../context/ToastContext";

const FAQS = ["faq1", "faq2", "faq3", "faq4"];

export default function Contact() {
  const { t } = useTranslation();
  const { success } = useToast();

  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [errors, setErrors] = useState({});
  const [openFaq, setOpenFaq] = useState(FAQS[0]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = t("errors.requiredField");
    if (!form.email.trim()) next.email = t("errors.requiredField");
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) next.email = t("errors.invalidEmail");
    if (!form.subject.trim()) next.subject = t("errors.requiredField");
    if (!form.message.trim()) next.message = t("errors.requiredField");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;
    const subject = encodeURIComponent(`[Agriculture Platform] ${form.subject.trim()}`);
    const body = encodeURIComponent(
      `${form.message.trim()}\n\n— ${form.name.trim()} (${form.email.trim()})`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
    success(t("contact.sent"));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader icon={Mail} title={t("contact.title")} subtitle={t("contact.subtitle")} />

      <div className="grid gap-6 lg:grid-cols-5">
        <form className="card space-y-4 lg:col-span-3" onSubmit={handleSubmit} noValidate>
          <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
            <MessageSquare className="h-5 w-5 text-leaf-600" />
            {t("contact.formTitle")}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("contact.name")} error={errors.name}>
              <input
                className="input"
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                autoComplete="name"
              />
            </Field>
            <Field label={t("contact.email")} error={errors.email}>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                autoComplete="email"
              />
            </Field>
          </div>

          <Field label={t("contact.subject")} error={errors.subject}>
            <input
              className="input"
              value={form.subject}
              onChange={(event) => update("subject", event.target.value)}
            />
          </Field>

          <Field label={t("contact.message")} error={errors.message}>
            <textarea
              className="input min-h-[9rem]"
              value={form.message}
              onChange={(event) => update("message", event.target.value)}
              maxLength={2000}
            />
          </Field>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-leaf-500">{t("contact.supportNote")}</p>
            <button type="submit" className="btn-primary shrink-0">
              <Send className="h-4 w-4" />
              {t("contact.send")}
            </button>
          </div>
        </form>

        <aside className="space-y-4 lg:col-span-2">
          <section className="card">
            <h2 className="flex items-center gap-2 text-base font-bold text-leaf-900">
              <HelpCircle className="h-5 w-5 text-leaf-600" />
              {t("contact.faqTitle")}
            </h2>
            <div className="mt-3 divide-y divide-leaf-100">
              {FAQS.map((key) => {
                const open = openFaq === key;
                return (
                  <div key={key} className="py-2">
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-2 text-left"
                      onClick={() => setOpenFaq(open ? null : key)}
                      aria-expanded={open}
                    >
                      <span className="text-sm font-semibold text-leaf-800">{t(`contact.${key}`)}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-leaf-400 transition-transform ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {open && (
                      <p className="mt-1.5 text-sm leading-relaxed text-leaf-600">
                        {t(`contact.${key}a`)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card bg-leaf-900 text-leaf-100">
            <h2 className="text-base font-bold text-white">{t("contact.supportNote")}</h2>
            <ul className="mt-3 space-y-2 text-sm text-leaf-200">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-sun" />
                {t("footer.location")}
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-sun" />
                {t("footer.helpline")}
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-sun" />
                {t("footer.email")}
              </li>
            </ul>
          </section>
        </aside>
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
