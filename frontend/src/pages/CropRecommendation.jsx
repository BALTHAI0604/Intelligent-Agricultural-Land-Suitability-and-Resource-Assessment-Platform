import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Sprout,
  BrainCircuit,
  Play,
  SlidersHorizontal,
  Info,
  Calendar,
  Droplets,
  Trophy,
  History as HistoryIcon,
  AlertTriangle,
  Database,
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
import {
  climateApi,
  cropsApi,
  errorMessage, normalizeError,
  soilApi,
} from "../services/api";
import { formatDateTime, localeFor, percent, pickLang, scoreColor } from "../utils/helpers";

const OVERRIDE_FIELDS = [
  { key: "nitrogen", labelKey: "soil.nitrogen", short: "N", step: "0.1" },
  { key: "phosphorus", labelKey: "soil.phosphorus", short: "P", step: "0.1" },
  { key: "potassium", labelKey: "soil.potassium", short: "K", step: "0.1" },
  { key: "ph", labelKey: "soil.ph", short: "pH", step: "0.1" },
  { key: "temperature", labelKey: "climate.temperature", short: "T", step: "0.1" },
  { key: "humidity", labelKey: "climate.humidity", short: "H", step: "0.1" },
  { key: "rainfall", labelKey: "climate.rainfall", short: "R", step: "0.1" },
];

export default function CropRecommendation() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const { activeLand, loading: landsLoading } = useLands();
  const { success, error: toastError } = useToast();

  const [history, setHistory] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [latestSoil, setLatestSoil] = useState(null);
  const [latestClimate, setLatestClimate] = useState(null);
  const [result, setResult] = useState(null);
  const [override, setOverride] = useState({});
  const [showOverride, setShowOverride] = useState(false);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [pageError, setPageError] = useState(null);

  useEffect(() => {
    cropsApi.catalog().then((r) => setCatalog(r.data)).catch(() => setCatalog(null));
    cropsApi.modelInfo().then((r) => setModelInfo(r.data)).catch(() => setModelInfo(null));
  }, []);

  const load = useCallback(async () => {
    if (!activeLand) return;
    setLoading(true);
    setPageError(null);
    try {
      const [historyResponse, soilResponse, climateResponse] = await Promise.all([
        cropsApi.list(activeLand.id),
        soilApi.list(activeLand.id),
        climateApi.list(activeLand.id),
      ]);
      setHistory(historyResponse.data);
      const soil = soilResponse.data?.[0] || null;
      const climate = climateResponse.data?.[0] || null;
      setLatestSoil(soil);
      setLatestClimate(climate);
      if (historyResponse.data.length) setResult(historyResponse.data[0]);
      if (soil && climate) {
        setOverride({
          nitrogen: String(soil.nitrogen),
          phosphorus: String(soil.phosphorus),
          potassium: String(soil.potassium),
          ph: String(soil.ph),
          temperature: String(climate.temperature),
          humidity: String(climate.humidity),
          rainfall: String(climate.rainfall),
        });
      } else {
        setOverride({});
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

  const canRun = Boolean(latestSoil && latestClimate);

  const run = async () => {
    if (!activeLand) return;
    setRunning(true);
    try {
      const payload = {};
      if (showOverride) {
        OVERRIDE_FIELDS.forEach((field) => {
          if (override[field.key] !== "" && override[field.key] != null) {
            payload[field.key] = Number(override[field.key]);
          }
        });
      }
      const { data } = await cropsApi.create(activeLand.id, payload);
      setResult(data);
      setHistory((current) => [data, ...current]);
      success(t("common.created"));
    } catch (err) {
      const normalized = normalizeError(err);
      toastError(
        normalized.status === 400
          ? t("crops.noData")
          : normalized.message || t("errors.generic")
      );
    } finally {
      setRunning(false);
    }
  };

  const crops = result?.recommended_crops?.crops || [];
  const note = result?.recommended_crops
    ? lang === "ta"
      ? result.recommended_crops.note_ta
      : result.recommended_crops.note_en
    : "";

  const chartData = crops.map((crop) => ({
    name: lang === "ta" ? crop.name_ta : crop.name_en,
    score: crop.score_percent,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BrainCircuit}
        title={t("crops.title")}
        subtitle={t("crops.subtitle")}
        actions={<LandSelector className="min-w-[16rem]" />}
      />

      {landsLoading ? (
        <PageLoader />
      ) : !activeLand ? (
        <EmptyState
          title={t("common.addLandFirst")}
          description={t("dashboard.emptyText")}
          icon={<Sprout className="h-7 w-7" />}
        />
      ) : loading ? (
        <PageLoader />
      ) : pageError ? (
        <ErrorState message={pageError} onRetry={load} />
      ) : (
        <>
          <section className="card">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-leaf-900">{t("crops.run")}</h2>
                <p className="mt-1 text-xs text-leaf-500">
                  {latestSoil && latestClimate
                    ? `${t("crops.useLatest")}: N ${latestSoil.nitrogen}, P ${latestSoil.phosphorus}, K ${latestSoil.potassium}, pH ${latestSoil.ph}, ${latestClimate.temperature}°C, ${latestClimate.humidity}%, ${latestClimate.rainfall} mm`
                    : t("crops.noData")}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowOverride((value) => !value)}
                  disabled={!canRun}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  {t("crops.manualOverride")}
                </button>
                <button type="button" className="btn-primary" onClick={run} disabled={running || !canRun}>
                  <Play className="h-4 w-4" />
                  {running ? t("crops.running") : t("crops.run")}
                </button>
              </div>
            </div>

            {!canRun && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <span className="flex-1">{t("crops.noData")}</span>
                <Link to="/soil" className="btn-secondary !py-2 text-xs">{t("nav.soil")}</Link>
                <Link to="/climate" className="btn-secondary !py-2 text-xs">{t("nav.climate")}</Link>
              </div>
            )}

            {showOverride && canRun && (
              <div className="mt-4 grid gap-3 rounded-xl bg-leaf-50 p-4 sm:grid-cols-3 lg:grid-cols-4">
                {OVERRIDE_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label className="label !mb-1 text-xs">{t(field.labelKey)}</label>
                    <input
                      type="number"
                      className="input"
                      step={field.step}
                      value={override[field.key] ?? ""}
                      onChange={(e) => setOverride((current) => ({ ...current, [field.key]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {crops.length > 0 ? (
            <>
              <div className="grid gap-4 lg:grid-cols-3">
                {crops.map((crop) => (
                  <article
                    key={crop.crop}
                    className={`card relative overflow-hidden ${crop.rank === 1 ? "ring-2 ring-leaf-500" : ""}`}
                  >
                    {crop.rank === 1 && (
                      <span className="absolute right-3 top-3 badge bg-sun text-leaf-900">
                        <Trophy className="h-3.5 w-3.5" />
                        #1
                      </span>
                    )}
                    <div className="flex items-center gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-leaf-100 text-leaf-700">
                        <Sprout className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-leaf-400">
                          #{crop.rank}
                        </p>
                        <h3 className="text-lg font-extrabold text-leaf-900">
                          {lang === "ta" ? crop.name_ta : crop.name_en}
                        </h3>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-end justify-between">
                        <p className="text-xs font-semibold text-leaf-500">{t("crops.modelScore")}</p>
                        <p className="text-2xl font-extrabold" style={{ color: scoreColor(crop.score_percent) }}>
                          {percent(crop.score_percent, 1)}
                        </p>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-leaf-100">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${crop.score_percent}%`, backgroundColor: scoreColor(crop.score_percent) }}
                        />
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-leaf-600">
                      {lang === "ta" ? crop.description_ta : crop.description_en}
                    </p>

                    <dl className="mt-3 space-y-1.5 text-xs">
                      <div className="flex items-start gap-2">
                        <Calendar className="mt-0.5 h-3.5 w-3.5 text-leaf-500" />
                        <dt className="text-leaf-500">{t("crops.season")}:</dt>
                        <dd className="font-semibold text-leaf-800">
                          {lang === "ta" ? crop.season_ta : crop.season_en}
                        </dd>
                      </div>
                      <div className="flex items-start gap-2">
                        <Droplets className="mt-0.5 h-3.5 w-3.5 text-cyan-500" />
                        <dt className="text-leaf-500">{t("crops.waterRequirement")}:</dt>
                        <dd className="font-semibold text-leaf-800">
                          {lang === "ta" ? crop.water_ta : crop.water_en}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="card">
                  <h2 className="text-lg font-bold text-leaf-900">{t("crops.topCrops")}</h2>
                  <div className="mt-4 h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e3f1da" />
                        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={90} />
                        <Tooltip formatter={(value) => [percent(value, 1), t("crops.modelScore")]} />
                        <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                          {chartData.map((entry, index) => (
                            <Cell key={entry.name} fill={index === 0 ? "#3f7c2a" : index === 1 ? "#6a9e3f" : "#a2d08a"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">{note}</p>
                  <p className="mt-2 text-[11px] text-leaf-500">
                    {t("crops.modelInfo")}: {result.model_name} · {t("crops.accuracy")}:{" "}
                    {percent((result.model_accuracy || 0) * 100, 2)}
                  </p>
                </section>

                <section className="card">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
                    <BrainCircuit className="h-5 w-5 text-leaf-600" />
                    {t("crops.modelInfo")}
                  </h2>
                  {modelInfo ? (
                    <div className="mt-3 space-y-3 text-sm">
                      <InfoRow label={t("crops.trainedOn")} value={`${modelInfo.dataset.rows_total} ${t("crops.rowsLabel")} · ${modelInfo.class_count} ${t("crops.cropsLabel")}`} />
                      <InfoRow label={t("crops.accuracy")} value={percent(modelInfo.metrics.accuracy * 100, 2)} />
                      <InfoRow
                        label={t("crops.cvLabel")}
                        value={`${percent(modelInfo.metrics.cross_validation_5fold_accuracy_mean * 100, 2)} ± ${(modelInfo.metrics.cross_validation_5fold_accuracy_std * 100).toFixed(2)}%`}
                      />
                      <InfoRow label={t("crops.macroF1")} value={percent(modelInfo.metrics.f1_macro * 100, 2)} />
                      <InfoRow label={t("common.date")} value={formatDateTime(modelInfo.trained_at, localeFor(lang))} />
                      <div className="rounded-xl bg-leaf-50 p-3 text-xs text-leaf-600">
                        <p className="flex items-center gap-1.5 font-semibold text-leaf-800">
                          <Database className="h-3.5 w-3.5" />
                          {t("crops.datasetSource")}
                        </p>
                        <p className="mt-1">
                          {t("crops.trainLabel")} {modelInfo.dataset.train_rows} · {t("crops.testLabel")} {modelInfo.dataset.test_rows}
                        </p>
                      </div>
                      <p className="text-xs text-leaf-500">{t("crops.note")}</p>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-leaf-500">{t("common.noData")}</p>
                  )}
                </section>
              </div>
            </>
          ) : (
            <EmptyState
              title={t("dashboard.noCrops")}
              description={t("crops.subtitle")}
              icon={<Sprout className="h-7 w-7" />}
              action={
                canRun ? (
                  <button type="button" className="btn-primary" onClick={run} disabled={running}>
                    <Play className="h-4 w-4" />
                    {running ? t("crops.running") : t("crops.run")}
                  </button>
                ) : (
                  <Link to="/soil" className="btn-primary">{t("nav.soil")}</Link>
                )
              }
            />
          )}

          <section className="card">
            <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
              <HistoryIcon className="h-5 w-5 text-leaf-500" />
              {t("crops.history")}
            </h2>
            {history.length ? (
              <ul className="mt-3 divide-y divide-leaf-100">
                {history.map((item) => {
                  const top = item.recommended_crops?.crops?.[0];
                  return (
                    <li key={item.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-bold text-leaf-900">
                          {top ? (lang === "ta" ? top.name_ta : top.name_en) : "—"}
                          {top && <span className="ml-2 text-xs font-semibold text-leaf-500">{percent(top.score_percent, 1)}</span>}
                        </p>
                        <p className="text-xs text-leaf-500">{formatDateTime(item.created_at, localeFor(lang))}</p>
                      </div>
                      <button type="button" className="link text-xs" onClick={() => setResult(item)}>
                        {t("common.viewDetails")}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-leaf-500">{t("common.noData")}</p>
            )}
          </section>

          {catalog?.not_in_model?.length > 0 && (
            <section className="rounded-2xl bg-amber-50 p-5 ring-1 ring-amber-200">
              <h2 className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4" />
                {t("crops.notSupportedTitle")}
              </h2>
              <p className="mt-1 text-xs text-amber-800">{t("crops.notSupportedText")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {catalog.not_in_model.map((crop) => (
                  <span key={crop.key} className="badge bg-white text-amber-900 ring-1 ring-amber-200">
                    {lang === "ta" ? crop.name_ta : crop.name_en}
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-leaf-100 pb-2 last:border-0">
      <span className="text-leaf-500">{label}</span>
      <span className="text-right font-semibold text-leaf-900">{value}</span>
    </div>
  );
}


