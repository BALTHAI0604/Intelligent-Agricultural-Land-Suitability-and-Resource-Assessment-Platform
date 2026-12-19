import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BookOpen,
  ChevronDown,
  ExternalLink,
  ShieldCheck,
  Leaf,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import { Loader, ErrorState } from "../components/Feedback";
import { guidanceApi, errorMessage } from "../services/api";
import { pickLang } from "../utils/helpers";

export default function Guidance() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const [items, setItems] = useState([]);
  const [notice, setNotice] = useState(null);
  const [openKey, setOpenKey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    guidanceApi
      .get()
      .then((response) => {
        if (!active) return;
        setItems(response.data.items || []);
        setNotice(response.data);
        setOpenKey(response.data.items?.[0]?.key || null);
      })
      .catch((err) => {
        if (active) setError(errorMessage(err, t));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader icon={BookOpen} title={t("guidance.title")} subtitle={t("guidance.subtitle")} />

      {loading ? (
        <Loader />
      ) : error ? (
        <ErrorState message={error} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {items.map((item) => {
              const open = openKey === item.key;
              return (
                <article key={item.key} className="overflow-hidden rounded-2xl bg-white ring-1 ring-leaf-100">
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 px-5 py-4 text-left"
                    onClick={() => setOpenKey(open ? null : item.key)}
                    aria-expanded={open}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-leaf-100 text-leaf-700">
                      <Leaf className="h-4 w-4" />
                    </span>
                    <span className="flex-1 text-sm font-bold text-leaf-900 sm:text-base">
                      {lang === "ta" ? item.title_ta : item.title_en}
                    </span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-leaf-400 transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && (
                    <div className="border-t border-leaf-100 px-5 py-4">
                      <p className="whitespace-pre-line text-sm leading-relaxed text-leaf-700">
                        {lang === "ta" ? item.body_ta : item.body_en}
                      </p>
                      <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-leaf-50 p-3 text-xs text-leaf-600">
                        <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          <span className="font-semibold text-leaf-800">{t("guidance.topics")}:</span>{" "}
                          {lang === "ta" ? item.reference_ta : item.reference_en}
                        </span>
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <aside className="space-y-4">
            <div className="card bg-leaf-900 text-leaf-100">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <ShieldCheck className="h-5 w-5 text-sun" />
                {t("guidance.consult")}
              </h2>
              {notice && (
                <p className="mt-3 text-sm leading-relaxed text-leaf-200">
                  {pickLang({ en: notice.notice_en, ta: notice.notice_ta }, lang)}
                </p>
              )}
            </div>

            <div className="card">
              <h2 className="text-sm font-bold uppercase tracking-wide text-leaf-500">
                {t("guidance.topics")}
              </h2>
              <ul className="mt-3 space-y-1.5">
                {items.map((item) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      className="w-full rounded-lg px-2 py-1.5 text-left text-sm font-medium text-leaf-700 hover:bg-leaf-50"
                      onClick={() => setOpenKey(item.key)}
                    >
                      {lang === "ta" ? item.title_ta : item.title_en}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-amber-50 p-4 text-xs text-amber-900 ring-1 ring-amber-200">
              {t("about.disclaimerText")}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

