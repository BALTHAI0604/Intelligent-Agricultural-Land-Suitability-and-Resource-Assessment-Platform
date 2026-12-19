import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CloudSun,
  Droplets,
  Thermometer,
  RefreshCw,
  AlertTriangle,
  Lightbulb,
  Database,
  History as HistoryIcon,
  Info,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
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
import { climateApi, errorMessage, metaApi, normalizeError } from "../services/api";
import {
  formatDateTime,
  localeFor,
  pickLang,
  scoreColor,
  weatherSourceLabel,
} from "../utils/helpers";

const EMPTY_FORM = {
  temperature: "",
  humidity: "",
  rainfall: "",
  season: "",
};

export default function ClimateAnalysis() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const { activeLand, loading: landsLoading } = useLands();
  const { success, error: toastError } = useToast();

  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [history, setHistory] = useState([]);
  const [result, setResult] = useState(null);
  const [weather, setWeather] = useState(null);
  const [source, setSource] = useState(t("climate.sourceManual"));
  const [fetchedAt, setFetchedAt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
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
      const { data } = await climateApi.list(activeLand.id);
      setHistory(data);
      if (data.length) {
        const last = data[0];
        setResult(last);
        setForm({
          temperature: String(last.temperature),
          humidity: String(last.humidity),
          rainfall: String(last.rainfall),
          season: last.season || "",
        });
        setSource(last.weather_source);
        setFetchedAt(last.fetched_at);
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
    setWeather(null);
    setSource(t("climate.sourceManual"));
    setFetchedAt(null);
  }, [activeLand?.id, t]);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const fetchWeather = async () => {
    if (!activeLand) return;
    setFetching(true);
    try {
      const { data } = await climateApi.weather(activeLand.latitude, activeLand.longitude);
      setWeather(data);
      setSource(data.source);
      setFetchedAt(data.fetched_at);
      setForm((current) => ({
        ...current,
        temperature: String(data.temperature.toFixed(1)),
        humidity: String(data.humidity.toFixed(0)),
        rainfall: String(data.rainfall_past_7_days.toFixed(1)),
      }));
      success(t("climate.fetched"));
    } catch (err) {
      const normalized = normalizeError(err);
      toastError(normalized.status === 503 ? t("climate.weatherUnavailable") : normalized.message || t("errors.network"));
    } finally {
      setFetching(false);
    }
  };

  const validate = () => {
    const next = {};
    ["temperature", "humidity", "rainfall"].forEach((key) => {
      if (form[key] === "" || Number.isNaN(Number(form[key]))) next[key] = t("errors.requiredField");
    });
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!activeLand || !validate()) return;
    setSaving(true);
    try {
      const payload = {
        temperature: Number(form.temperature),
        humidity: Number(form.humidity),
        rainfall: Number(form.rainfall),
        season: form.season || null,
        weather_source: weather ? weather.source : source,
        is_manual: !weather,
        fetched_at: weather ? weather.fetched_at : null,
      };
      const { data } = await climateApi.create(activeLand.id, payload);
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

  const forecast = weather
    ? weather.daily_dates.slice(7).map((date, index) => ({
        date: date.slice(5),
        rain: weather.daily_rainfall[7 + index] ?? 0,
      }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={CloudSun}
        title={t("climate.title")}
        subtitle={t("climate.subtitle")}
        actions={<LandSelector className="min-w-[16rem]" />}
      />

      {landsLoading ? (
        <PageLoader />
      ) : !activeLand ? (
        <EmptyState
          title={t("common.addLandFirst")}
          description={t("dashboard.emptyText")}
          icon={<CloudSun className="h-7 w-7" />}
        />
      ) : loading ? (
        <PageLoader />
      ) : pageError ? (
        <ErrorState message={pageError} onRetry={load} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            <section className="card">
              <h2 className="text-lg font-bold text-leaf-900">{t("climate.fetchWeather")}</h2>
              <p className="mt-1 text-xs text-leaf-500">
                {activeLand.latitude.toFixed(4)}, {activeLand.longitude.toFixed(4)} · {activeLand.village}
              </p>
              <button type="button" className="btn-secondary mt-3 w-full" onClick={fetchWeather} disabled={fetching}>
                <RefreshCw className={`h-4 w-4 ${fetching ? "animate-spin" : ""}`} />
                {fetching ? t("climate.fetching") : t("climate.fetchWeather")}
              </button>

              {weather && (
                <div className="mt-3 rounded-xl bg-sky-50 p-3 text-xs text-sky-900 ring-1 ring-sky-100">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <Database className="h-3.5 w-3.5" />
                    {t("climate.weatherSource")}: {weatherSourceLabel(weather.source, t)}
                  </p>
                  <p className="mt-1">
                    {t("climate.lastUpdated")}: {formatDateTime(weather.fetched_at, localeFor(lang))}
                  </p>
                  <p className="mt-1">
                    {t("climate.forecast")}: {weather.rainfall_forecast_7_days.toFixed(1)} mm
                  </p>
                  <p className="mt-1 text-sky-700">{pickLang({ en: weather.note_en, ta: weather.note_ta }, lang)}</p>
                </div>
              )}
            </section>

            <form className="card space-y-4" onSubmit={handleSubmit} noValidate>
              <h2 className="text-lg font-bold text-leaf-900">{t("climate.manualEntry")}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField icon={Thermometer} label={t("climate.temperature")} error={errors.temperature} value={form.temperature} onChange={(v) => update("temperature", v)} step="0.1" min="-20" max="70" />
                <NumberField icon={Droplets} label={t("climate.humidity")} error={errors.humidity} value={form.humidity} onChange={(v) => update("humidity", v)} step="0.1" min="0" max="100" />
                <NumberField icon={CloudSun} label={t("climate.rainfall")} error={errors.rainfall} value={form.rainfall} onChange={(v) => update("rainfall", v)} step="0.1" min="0" max="10000" />
                <div>
                  <label className="label">{t("climate.season")}</label>
                  <select className="select" value={form.season} onChange={(e) => update("season", e.target.value)}>
                    <option value="">—</option>
                    {(meta?.seasons || []).map((season) => (
                      <option key={season.key} value={season.key}>
                        {pickLang(season, lang)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-leaf-50 px-3 py-2 text-xs text-leaf-600">
                <span className="flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5" />
                  {t("climate.weatherSource")}
                </span>
                <span className="font-semibold text-leaf-800">
                  {weatherSourceLabel(weather ? weather.source : source, t)}
                </span>
              </div>

              <button type="submit" className="btn-primary w-full" disabled={saving}>
                {saving ? t("common.saving") : t("climate.analyze")}
              </button>
              <p className="text-xs text-leaf-500">{t("climate.climateNote")}</p>
            </form>
          </div>

          <div className="space-y-6 lg:col-span-3">
            {detail ? (
              <section className="card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-leaf-900">{t("climate.resultTitle")}</h2>
                    <p className="mt-1 text-xs text-leaf-500">
                      {formatDateTime(result.created_at, localeFor(lang))} ·{" "}
                      {weatherSourceLabel(result.weather_source, t)}
                    </p>
                  </div>
                  <span className="badge-green">{pickLang(detail.status_label, lang)}</span>
                </div>

                <div className="mt-4 flex items-center gap-4">
                  <div className="text-center">
                    <p className="text-4xl font-extrabold" style={{ color: scoreColor(detail.score) }}>
                      {detail.score}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-leaf-400">
                      {t("common.outOf")}
                    </p>
                  </div>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-leaf-100">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${detail.score}%`, backgroundColor: scoreColor(detail.score) }}
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  {components &&
                    Object.entries(components).map(([key, value]) => (
                      <div key={key} className="rounded-xl bg-leaf-50 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-leaf-500">
                          {t(`climate.${key}`)}
                        </p>
                        <p className="mt-1 text-sm font-bold text-leaf-900">
                          {value.value} {value.unit}
                        </p>
                        <p className="text-[11px] text-leaf-500">
                          {value.score}/100
                        </p>
                      </div>
                    ))}
                </div>

                <Section
                  icon={AlertTriangle}
                  title={t("climate.warnings")}
                  empty={t("climate.noWarnings")}
                  items={detail.warnings}
                  lang={lang}
                />
                <Section
                  icon={Lightbulb}
                  title={t("climate.seasonalCrops")}
                  items={detail.suggestions}
                  lang={lang}
                />

                {detail.season && (
                  <p className="mt-3 text-xs text-leaf-500">
                    {t("climate.season")}: <span className="font-semibold text-leaf-700">{pickLang(detail.season, lang)}</span>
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
                title={t("climate.noAssessment")}
                description={t("climate.subtitle")}
                icon={<Info className="h-7 w-7" />}
              />
            )}

            {forecast.length > 0 && (
              <section className="card">
                <h2 className="text-lg font-bold text-leaf-900">{t("climate.forecast")}</h2>
                <div className="mt-3 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={forecast}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e3f1da" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} width={32} />
                      <Tooltip formatter={(value) => [`${value} mm`, t("climate.rainfall")]} />
                      <Line type="monotone" dataKey="rain" stroke="#38bdf8" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}

            <section className="card">
              <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
                <HistoryIcon className="h-5 w-5 text-leaf-500" />
                {t("climate.historical")}
              </h2>
              {history.length ? (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs uppercase tracking-wide text-leaf-400">
                      <tr>
                        <th className="py-2">{t("common.date")}</th>
                        <th className="py-2">{t("climate.temperature")}</th>
                        <th className="py-2">{t("climate.rainfall")}</th>
                        <th className="py-2">{t("common.actions")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-leaf-100">
                      {history.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2 text-leaf-600">{formatDateTime(item.created_at, localeFor(lang))}</td>
                          <td className="py-2 text-leaf-700">{item.temperature}°C</td>
                          <td className="py-2 text-leaf-700">{item.rainfall} mm</td>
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

            {result?.result_json && !weather && (
              <section className="card">
                <h2 className="text-lg font-bold text-leaf-900">{t("climate.chartTitle")}</h2>
                <div className="mt-3 h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={
                        detail?.components
                          ? Object.entries(detail.components).map(([key, value]) => ({
                              name: t(`climate.${key}`),
                              value: value.score,
                            }))
                          : []
                      }
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e3f1da" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} width={28} />
                      <Tooltip formatter={(value) => [`${value}/100`, t("common.score")]} />
                      <Bar dataKey="value" fill="#38bdf8" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ icon: Icon, title, items, empty, lang }) {
  return (
    <div className="mt-5">
      <h3 className="flex items-center gap-2 text-sm font-bold text-leaf-900">
        <Icon className="h-4 w-4 text-leaf-500" />
        {title}
      </h3>
      {items?.length ? (
        <ul className="mt-2 space-y-2">
          {items.map((item, index) => (
            <li key={index} className="rounded-xl bg-leaf-50 p-3 text-sm text-leaf-700">
              {pickLang(item, lang)}
            </li>
          ))}
        </ul>
      ) : (
        empty && <p className="mt-2 text-sm text-leaf-500">{empty}</p>
      )}
    </div>
  );
}

function NumberField({ icon: Icon, label, error, value, onChange, step, min, max }) {
  return (
    <div>
      <label className="label flex items-center gap-1">
        <Icon className="h-3.5 w-3.5 text-leaf-400" />
        {label}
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


