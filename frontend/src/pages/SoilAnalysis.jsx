import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FlaskConical,
  Leaf,
  AlertTriangle,
  CheckCircle2,
  History as HistoryIcon,
  Info,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import PageHeader from "../components/PageHeader";
import LandSelector from "../components/LandSelector";
import { EmptyState, ErrorState, PageLoader } from "../components/Feedback";
import { useLands } from "../context/LandContext";
import { useToast } from "../context/ToastContext";
import { metaApi, errorMessage, soilApi } from "../services/api";
import {
  formatDateTime,
  localeFor,
  pickLang,
  scoreColor,
  translateOption,
} from "../utils/helpers";

const EMPTY_FORM = {
  nitrogen: "",
  phosphorus: "",
  potassium: "",
  ph: "",
  moisture: "",
  soil_type: "Red loam",
  organic_carbon: "",
  notes: "",
};

const levelToScore = { low: 30, medium: 65, high: 90 };

export default function SoilAnalysis() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const { activeLand, loading: landsLoading } = useLands();
  const { success, error: toastError } = useToast();

  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [history, setHistory] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState(null);

  useEffect(() => {
    metaApi.get().then((r) => setMeta(r.data)).catch(() => setMeta(null));
  }, []);

  const load = useCallback(async () => {
    if (!activeLand) return;
    setLoading(true);
    setPageError(null);
    try {
      const { data } = await soilApi.list(activeLand.id);
      setHistory(data);
      setResult(data.length ? { ...data[0], result_json: data[0].result_json } : null);
      if (data.length) {
        const last = data[0];
        setForm({
          nitrogen: String(last.nitrogen),
          phosphorus: String(last.phosphorus),
          potassium: String(last.potassium),
          ph: String(last.ph),
          moisture: String(last.moisture),
          soil_type: last.soil_type,
          organic_carbon: last.organic_carbon == null ? "" : String(last.organic_carbon),
          notes: "",
        });
      }
    } catch (err) {
      setPageError(errorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [activeLand, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (activeLand && !history.length) {
      setForm((current) => ({ ...current, soil_type: activeLand.soil_type || "Red loam" }));
    }
  }, [activeLand, history.length]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const validate = () => {
    const next = {};
    const numeric = ["nitrogen", "phosphorus", "potassium", "ph", "moisture"];
    numeric.forEach((key) => {
      if (form[key] === "" || Number.isNaN(Number(form[key]))) next[key] = t("errors.requiredField");
    });
    if (form.organic_carbon !== "" && Number.isNaN(Number(form.organic_carbon))) {
      next.organic_carbon = t("errors.requiredField");
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!activeLand) return;
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        ph: Number(form.ph),
        moisture: Number(form.moisture),
        soil_type: form.soil_type,
        organic_carbon: form.organic_carbon === "" ? null : Number(form.organic_carbon),
        notes: form.notes.trim() || null,
      };
      const { data } = await soilApi.create(activeLand.id, payload);
      setResult(data);
      setHistory((current) => [data, ...current]);
      success(t("common.saved"));
    } catch (err) {
      toastError(errorMessage(err, t));
    } finally {
      setSaving(false);
    }
  };

  const detail = result?.result_json || result;
  const nutrients = detail?.nutrients;

  const chartData = nutrients
    ? ["nitrogen", "phosphorus", "potassium"].map((key) => ({
        name: key === "nitrogen" ? "N" : key === "phosphorus" ? "P" : "K",
        value: nutrients[key]?.score ?? levelToScore[nutrients[key]?.level] ?? 0,
        label: pickLang(nutrients[key], lang),
      }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FlaskConical}
        title={t("soil.title")}
        subtitle={t("soil.subtitle")}
        actions={<LandSelector className="min-w-[16rem]" />}
      />

      {landsLoading ? (
        <PageLoader />
      ) : !activeLand ? (
        <EmptyState
          title={t("common.addLandFirst")}
          description={t("dashboard.emptyText")}
          icon={<FlaskConical className="h-7 w-7" />}
        />
      ) : loading ? (
        <PageLoader />
      ) : pageError ? (
        <ErrorState message={pageError} onRetry={load} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <form className="card space-y-4 lg:col-span-2" onSubmit={handleSubmit} noValidate>
            <h2 className="text-lg font-bold text-leaf-900">{t("soil.analyze")}</h2>
            <p className="rounded-xl bg-leaf-50 p-3 text-xs text-leaf-600">{t("soil.measuredNote")}</p>

            <div className="grid gap-4 sm:grid-cols-2">
              <NumberField label={t("soil.nitrogen")} unit={t("soil.units")} error={errors.nitrogen} value={form.nitrogen} onChange={(v) => update("nitrogen", v)} step="0.1" max="2000" />
              <NumberField label={t("soil.phosphorus")} unit={t("soil.units")} error={errors.phosphorus} value={form.phosphorus} onChange={(v) => update("phosphorus", v)} step="0.1" max="500" />
              <NumberField label={t("soil.potassium")} unit={t("soil.units")} error={errors.potassium} value={form.potassium} onChange={(v) => update("potassium", v)} step="0.1" max="2000" />
              <NumberField label={t("soil.ph")} error={errors.ph} value={form.ph} onChange={(v) => update("ph", v)} step="0.1" min="3" max="11" />
              <NumberField label={t("soil.moisture")} error={errors.moisture} value={form.moisture} onChange={(v) => update("moisture", v)} step="0.1" min="0" max="100" />
              <NumberField label={t("soil.organicCarbon")} error={errors.organic_carbon} value={form.organic_carbon} onChange={(v) => update("organic_carbon", v)} step="0.01" min="0" max="20" optional />
            </div>

            <div>
              <label className="label">{t("soil.soilType")}</label>
              <select className="select" value={form.soil_type} onChange={(e) => update("soil_type", e.target.value)}>
                {(meta?.soil_types || ["Red loam", "Black cotton soil", "Alluvial", "Sandy loam", "Clay loam", "Sandy", "Laterite", "Saline"]).map((item) => (
                  <option key={item} value={item}>{translateOption(item, lang, "soilType")}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">{t("common.notes")}</label>
              <textarea
                className="input min-h-[72px]"
                value={form.notes}
                onChange={(e) => update("notes", e.target.value)}
                maxLength={1000}
              />
            </div>

            <button type="submit" className="btn-primary w-full" disabled={saving}>
              <FlaskConical className="h-4 w-4" />
              {saving ? t("common.saving") : t("soil.analyze")}
            </button>
            <p className="text-xs text-leaf-500">{t("soil.referenceNote")}</p>
          </form>

          <div className="space-y-6 lg:col-span-3">
            {detail ? (
              <>
                <section className="card">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-bold text-leaf-900">{t("soil.resultTitle")}</h2>
                      <p className="mt-1 text-xs text-leaf-500">
                        {formatDateTime(result.created_at, localeFor(lang))}
                      </p>
                    </div>
                    <span className="badge-green">{pickLang(detail.condition, lang)}</span>
                  </div>

                  <div className="mt-5 flex items-center gap-5">
                    <div
                      className="grid h-28 w-28 shrink-0 place-items-center rounded-full"
                      style={{
                        background: `conic-gradient(${scoreColor(result.fertility_score)} ${result.fertility_score * 3.6}deg, #e3f1da 0deg)`,
                      }}
                    >
                      <div className="grid h-[5.5rem] w-[5.5rem] place-items-center rounded-full bg-white">
                        <div className="text-center">
                          <p className="text-2xl font-extrabold text-leaf-900">{result.fertility_score}</p>
                          <p className="text-[10px] font-semibold uppercase text-leaf-400">{t("common.outOf")}</p>
                        </div>
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-leaf-700">{t("soil.fertilityScore")}</p>
                      <div className="mt-3 h-40">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e3f1da" />
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} width={26} />
                            <Tooltip formatter={(value, _name, item) => [`${value}/100 — ${item.payload.label}`, ""]} />
                            <Bar dataKey="value" radius={[5, 5, 0, 0]}>
                              {chartData.map((entry) => (
                                <Cell key={entry.name} fill={scoreColor(entry.value)} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-3">
                    {nutrients &&
                      Object.entries(nutrients).map(([key, value]) => (
                        <div key={key} className="rounded-xl bg-leaf-50 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-leaf-500">
                            {t(`soil.${key}`)}
                          </p>
                          <p className="mt-1 text-sm font-bold text-leaf-900">{pickLang(value, lang)}</p>
                        </div>
                      ))}
                    <div className="rounded-xl bg-leaf-50 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-leaf-500">{t("soil.phLevel")}</p>
                      <p className="mt-1 text-sm font-bold text-leaf-900">{pickLang(detail.ph, lang)}</p>
                    </div>
                    <div className="rounded-xl bg-leaf-50 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-leaf-500">{t("soil.moisture")}</p>
                      <p className="mt-1 text-sm font-bold text-leaf-900">{pickLang(detail.moisture, lang)}</p>
                    </div>
                    <div className="rounded-xl bg-leaf-50 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-leaf-500">
                        {t("soil.organicCarbonShort")}
                      </p>
                      <p className="mt-1 text-sm font-bold text-leaf-900">
                        {detail.organic_carbon?.measured
                          ? pickLang(detail.organic_carbon, lang)
                          : t("common.noData")}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-leaf-900">
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                      {t("soil.deficiencies")}
                    </h3>
                    {detail.deficiencies?.length ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {detail.deficiencies.map((item) => (
                          <span key={item.key} className="badge-orange">
                            {pickLang(item, lang)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 inline-flex items-center gap-2 text-sm text-leaf-600">
                        <CheckCircle2 className="h-4 w-4 text-leaf-600" />
                        {t("soil.noDeficiencies")}
                      </p>
                    )}
                  </div>

                  <div className="mt-5">
                    <h3 className="text-sm font-bold text-leaf-900">{t("soil.suggestions")}</h3>
                    <ul className="mt-2 space-y-2">
                      {(detail.suggestions || []).map((item, index) => (
                        <li key={index} className="flex gap-2 rounded-xl bg-leaf-50 p-3 text-sm text-leaf-700">
                          <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-leaf-500" />
                          <span>{pickLang(item, lang)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {detail.method && (
                    <details className="mt-4 rounded-xl bg-cream p-3 text-xs text-leaf-600 ring-1 ring-leaf-100">
                      <summary className="cursor-pointer font-semibold text-leaf-800">{t("suitability.methodTitle")}</summary>
                      <p className="mt-2 leading-relaxed">{pickLang(detail.method, lang)}</p>
                      <p className="mt-2 text-leaf-500">{pickLang(detail.disclaimer, lang)}</p>
                    </details>
                  )}
                </section>

                <section className="card">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
                    <HistoryIcon className="h-5 w-5 text-leaf-500" />
                    {t("soil.historical")}
                  </h2>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-xs uppercase tracking-wide text-leaf-400">
                        <tr>
                          <th className="py-2">{t("common.date")}</th>
                          <th className="py-2">{t("common.score")}</th>
                          <th className="py-2">pH</th>
                          <th className="py-2">{t("common.actions")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-leaf-100">
                        {history.map((item) => (
                          <tr key={item.id}>
                            <td className="py-2 text-leaf-600">{formatDateTime(item.created_at, localeFor(lang))}</td>
                            <td className="py-2 font-bold text-leaf-900">{item.fertility_score}/100</td>
                            <td className="py-2 text-leaf-600">{item.ph}</td>
                            <td className="py-2">
                              <button
                                type="button"
                                className="link text-xs"
                                onClick={() => setResult(item)}
                              >
                                {t("common.view")}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </>
            ) : (
              <EmptyState
                title={t("dashboard.noSoil")}
                description={t("soil.measuredNote")}
                icon={<Info className="h-7 w-7" />}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NumberField({ label, unit, error, value, onChange, step = "1", min = "0", max, optional }) {
  const { t } = useTranslation();
  return (
    <div>
      <label className="label">
        {label} {unit && <span className="font-normal text-leaf-400">({unit})</span>}
        {optional && <span className="ml-1 font-normal text-leaf-400">— {t("common.optional")}</span>}
      </label>
      <input
        type="number"
        className="input"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

