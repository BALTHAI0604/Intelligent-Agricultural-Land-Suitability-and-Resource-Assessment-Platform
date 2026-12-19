import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Droplets,
  AlertTriangle,
  Lightbulb,
  History as HistoryIcon,
  Info,
  Gauge,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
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
import {
  climateApi,
  metaApi,
  errorMessage,
  soilApi,
  waterApi,
} from "../services/api";
import { formatDateTime, localeFor, pickLang, scoreColor, translateOption } from "../utils/helpers";

const EMPTY_FORM = {
  water_availability: "adequate",
  irrigation_source: "Borewell",
  rainfall: "",
  soil_moisture: "",
  irrigation_method: "drip",
  water_quantity_liters: "",
};

export default function WaterAssessment() {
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
      const [waterResponse, climateResponse, soilResponse] = await Promise.all([
        waterApi.list(activeLand.id),
        climateApi.list(activeLand.id).catch(() => ({ data: [] })),
        soilApi.list(activeLand.id).catch(() => ({ data: [] })),
      ]);
      const data = waterResponse.data;
      setHistory(data);
      if (data.length) setResult(data[0]);
      const latestClimate = climateResponse.data?.[0];
      const latestSoil = soilResponse.data?.[0];
      setForm((current) => ({
        ...current,
        irrigation_source: activeLand.irrigation_source || current.irrigation_source,
        rainfall: latestClimate ? String(latestClimate.rainfall) : current.rainfall,
        soil_moisture: latestSoil ? String(latestSoil.moisture) : current.soil_moisture,
      }));
    } catch (err) {
      setPageError(errorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [activeLand, t]);

  useEffect(() => {
    load();
  }, [load]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const validate = () => {
    const next = {};
    if (form.rainfall === "" || Number.isNaN(Number(form.rainfall))) next.rainfall = t("errors.requiredField");
    if (form.soil_moisture === "" || Number.isNaN(Number(form.soil_moisture))) next.soil_moisture = t("errors.requiredField");
    if (form.water_quantity_liters !== "" && (Number.isNaN(Number(form.water_quantity_liters)) || Number(form.water_quantity_liters) < 0)) {
      next.water_quantity_liters = t("errors.requiredField");
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!activeLand || !validate()) return;
    setSaving(true);
    try {
      const payload = {
        water_availability: form.water_availability,
        irrigation_source: form.irrigation_source,
        rainfall: Number(form.rainfall),
        soil_moisture: Number(form.soil_moisture),
        irrigation_method: form.irrigation_method,
        water_quantity_liters:
          form.water_quantity_liters === "" ? null : Number(form.water_quantity_liters),
      };
      const { data } = await waterApi.create(activeLand.id, payload);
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
  const components = detail?.components;

  const componentChart = components
    ? [
        { name: t("water.source"), value: components.source_reliability },
        { name: t("water.method"), value: components.irrigation_efficiency },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Droplets}
        title={t("water.title")}
        subtitle={t("water.subtitle")}
        actions={<LandSelector className="min-w-[16rem]" />}
      />

      {landsLoading ? (
        <PageLoader />
      ) : !activeLand ? (
        <EmptyState
          title={t("common.addLandFirst")}
          description={t("dashboard.emptyText")}
          icon={<Droplets className="h-7 w-7" />}
        />
      ) : loading ? (
        <PageLoader />
      ) : pageError ? (
        <ErrorState message={pageError} onRetry={load} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <form className="card space-y-4 lg:col-span-2" onSubmit={handleSubmit} noValidate>
            <h2 className="text-lg font-bold text-leaf-900">{t("water.assess")}</h2>

            <div>
              <label className="label">{t("water.availability")}</label>
              <select
                className="select"
                value={form.water_availability}
                onChange={(e) => update("water_availability", e.target.value)}
              >
                <option value="abundant">{t("water.abundant")}</option>
                <option value="adequate">{t("water.adequate")}</option>
                <option value="limited">{t("water.limited")}</option>
                <option value="scarce">{t("water.scarce")}</option>
              </select>
              <p className="mt-1 text-xs text-leaf-500">{t("water.availabilityNote")}</p>
            </div>

            <div>
              <label className="label">{t("water.source")}</label>
              <select
                className="select"
                value={form.irrigation_source}
                onChange={(e) => update("irrigation_source", e.target.value)}
              >
                {(meta?.irrigation_sources || ["Borewell", "Open well", "River", "Canal", "Rainwater", "Farm pond"]).map((item) => (
                  <option key={item} value={item}>{translateOption(item, lang, "irrigationSource")}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">{t("water.method")}</label>
              <select
                className="select"
                value={form.irrigation_method}
                onChange={(e) => update("irrigation_method", e.target.value)}
              >
                <option value="drip">{t("water.drip")}</option>
                <option value="sprinkler">{t("water.sprinkler")}</option>
                <option value="flood">{t("water.flood")}</option>
                <option value="rainfed">{t("water.rainfed")}</option>
                <option value="unknown">{t("water.unknown")}</option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">{t("water.rainfall")}</label>
                <input
                  type="number"
                  className="input"
                  min="0"
                  max="10000"
                  step="0.1"
                  value={form.rainfall}
                  onChange={(e) => update("rainfall", e.target.value)}
                />
                {errors.rainfall && <p className="mt-1 text-xs font-medium text-red-600">{errors.rainfall}</p>}
              </div>
              <div>
                <label className="label">{t("water.soilMoisture")}</label>
                <input
                  type="number"
                  className="input"
                  min="0"
                  max="100"
                  step="0.1"
                  value={form.soil_moisture}
                  onChange={(e) => update("soil_moisture", e.target.value)}
                />
                {errors.soil_moisture && <p className="mt-1 text-xs font-medium text-red-600">{errors.soil_moisture}</p>}
              </div>
            </div>

            <div>
              <label className="label">{t("water.quantity")}</label>
              <input
                type="number"
                className="input"
                min="0"
                step="1"
                value={form.water_quantity_liters}
                onChange={(e) => update("water_quantity_liters", e.target.value)}
              />
              <p className="mt-1 text-xs text-leaf-500">{t("water.quantityHint")}</p>
              {errors.water_quantity_liters && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.water_quantity_liters}</p>
              )}
            </div>

            <button type="submit" className="btn-primary w-full" disabled={saving}>
              <Droplets className="h-4 w-4" />
              {saving ? t("common.saving") : t("water.assess")}
            </button>
          </form>

          <div className="space-y-6 lg:col-span-3">
            {detail ? (
              <section className="card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-leaf-900">{t("water.resultTitle")}</h2>
                    <p className="mt-1 text-xs text-leaf-500">
                      {formatDateTime(result.created_at, localeFor(lang))}
                    </p>
                  </div>
                  <span className={detail.risk_level === "high" ? "badge-red" : detail.risk_level === "moderate" ? "badge-orange" : "badge-green"}>
                    {pickLang(detail.risk_label, lang)}
                  </span>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-leaf-50 p-4">
                    <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-leaf-500">
                      <Gauge className="h-3.5 w-3.5" />
                      {t("water.score")}
                    </p>
                    <p className="mt-1 text-3xl font-extrabold" style={{ color: scoreColor(detail.score) }}>
                      {detail.score}
                      <span className="text-sm font-semibold text-leaf-400">{t("common.outOf")}</span>
                    </p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${detail.score}%`, backgroundColor: scoreColor(detail.score) }}
                      />
                    </div>
                  </div>
                  <div className="rounded-xl bg-leaf-50 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-leaf-500">
                      {t("water.availability")}
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-leaf-900">
                      {pickLang(detail.availability_label, lang)}
                    </p>
                    <p className="text-xs text-leaf-500">
                      {t("water.source")}: {translateOption(result.irrigation_source, lang, "irrigationSource")}
                    </p>
                    <p className="text-xs text-leaf-500">
                      {t("water.method")}: {t(`water.${result.irrigation_method || "unknown"}`)}
                    </p>
                  </div>
                </div>

                {componentChart.length > 0 && (
                  <div className="mt-4 h-40">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={componentChart} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e3f1da" />
                        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                        <Tooltip formatter={(value) => [`${value}/100`, t("common.score")]} />
                        <Bar dataKey="value" fill="#06b6d4" radius={[0, 5, 5, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="mt-4">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-leaf-900">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    {t("common.notes")}
                  </h3>
                  {detail.findings?.length ? (
                    <ul className="mt-2 space-y-2">
                      {detail.findings.map((item, index) => (
                        <li key={index} className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                          {pickLang(item, lang)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-leaf-500">{t("common.noData")}</p>
                  )}
                </div>

                <div className="mt-4">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-leaf-900">
                    <Lightbulb className="h-4 w-4 text-leaf-500" />
                    {t("water.suggestions")}
                  </h3>
                  <ul className="mt-2 space-y-2">
                    {(detail.suggestions || []).map((item, index) => (
                      <li key={index} className="flex gap-2 rounded-xl bg-leaf-50 p-3 text-sm text-leaf-700">
                        <Droplets className="mt-0.5 h-4 w-4 shrink-0 text-cyan-500" />
                        <span>{pickLang(item, lang)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {detail.quantity_note && (
                  <p className="mt-3 rounded-xl bg-sky-50 p-3 text-xs text-sky-800 ring-1 ring-sky-100">
                    {pickLang(detail.quantity_note, lang)}
                  </p>
                )}

                {detail.method && (
                  <details className="mt-4 rounded-xl bg-cream p-3 text-xs text-leaf-600 ring-1 ring-leaf-100">
                    <summary className="cursor-pointer font-semibold text-leaf-800">{t("suitability.methodTitle")}</summary>
                    <p className="mt-2 leading-relaxed">{pickLang(detail.method, lang)}</p>
                    <p className="mt-2 text-leaf-500">{pickLang(detail.disclaimer, lang)}</p>
                  </details>
                )}
              </section>
            ) : (
              <EmptyState
                title={t("dashboard.noWater")}
                description={t("water.subtitle")}
                icon={<Info className="h-7 w-7" />}
              />
            )}

            <section className="card">
              <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
                <HistoryIcon className="h-5 w-5 text-leaf-500" />
                {t("water.historical")}
              </h2>
              {history.length ? (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide text-leaf-400">
                      <tr>
                        <th className="py-2">{t("common.date")}</th>
                        <th className="py-2">{t("common.score")}</th>
                        <th className="py-2">{t("water.risk")}</th>
                        <th className="py-2">{t("common.actions")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-leaf-100">
                      {history.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2 text-leaf-600">{formatDateTime(item.created_at, localeFor(lang))}</td>
                          <td className="py-2 font-bold text-leaf-900">{item.score}/100</td>
                          <td className="py-2 text-leaf-600">
                            {t(
                              item.risk_level === "high"
                                ? "water.riskHigh"
                                : item.risk_level === "moderate"
                                  ? "water.riskMedium"
                                  : "water.riskLow"
                            )}
                          </td>
                          <td className="py-2">
                            <button type="button" className="link text-xs" onClick={() => setResult(item)}>
                              {t("common.view")}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-2 text-sm text-leaf-500">{t("common.noData")}</p>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

