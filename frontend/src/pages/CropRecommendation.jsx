import { useCallback, useEffect, useMemo, useState } from "react";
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
  Search,
  BookOpen,
  CheckCircle2,
  XCircle,
  BookMarked,
  Layers,
  ShieldCheck,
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
  plantsApi,
  errorMessage,
  normalizeError,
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

const langText = (lang, en, ta) => (lang === "en" ? en : ta);

export default function CropRecommendation() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const { activeLand, loading: landsLoading } = useLands();
  const { success, error: toastError } = useToast();

  const [history, setHistory] = useState([]);
  const [catalog, setCatalog] = useState(null);
  const [systemInfo, setSystemInfo] = useState(null);
  const [latestSoil, setLatestSoil] = useState(null);
  const [latestClimate, setLatestClimate] = useState(null);
  const [result, setResult] = useState(null);
  const [override, setOverride] = useState({});
  const [showOverride, setShowOverride] = useState(false);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [pageError, setPageError] = useState(null);

  // Catalog / search / filter state
  const [showCatalog, setShowCatalog] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState(null);

  // Specific plant suitability check
  const [checkKey, setCheckKey] = useState("");
  const [checkResult, setCheckResult] = useState(null);
  const [checking, setChecking] = useState(false);

  const [detailPlant, setDetailPlant] = useState(null);

  useEffect(() => {
    plantsApi
      .categories()
      .then((r) => setCatalog(r.data))
      .catch(() => setCatalog(null));
    plantsApi
      .systemInfo()
      .then((r) => setSystemInfo(r.data))
      .catch(() => setSystemInfo(null));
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
  }, [activeLand]);

  useEffect(() => {
    load();
  }, [load]);

  // Load filtered catalog (language-independent; both names come from API).
  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const params = { limit: 300 };
      if (category !== "all") params.category = category;
      if (search.trim()) params.search = search.trim();
      const { data } = await plantsApi.catalog(params);
      setCatalog(data);
    } catch (err) {
      setCatalogError(errorMessage(err, t));
    } finally {
      setCatalogLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    if (showCatalog) loadCatalog();
  }, [showCatalog, loadCatalog]);

  const canRun = Boolean(latestSoil && latestClimate);

  const overridePayload = () => {
    const payload = {};
    if (showOverride) {
      OVERRIDE_FIELDS.forEach((field) => {
        if (override[field.key] !== "" && override[field.key] != null) {
          payload[field.key] = Number(override[field.key]);
        }
      });
    }
    return payload;
  };

  const run = async () => {
    if (!activeLand) return;
    setRunning(true);
    try {
      const { data } = await plantsApi.recommend(activeLand.id, overridePayload());
      setResult(data);
      setCheckResult(null);
      const list = await cropsApi.list(activeLand.id);
      setHistory(list.data);
      success(t("common.created"));
    } catch (err) {
      const normalized = normalizeError(err);
      toastError(
        normalized.status === 400
          ? t("plants.noData")
          : normalized.message || t("errors.generic")
      );
    } finally {
      setRunning(false);
    }
  };

  const checkPlant = async (plantKey) => {
    if (!activeLand || !plantKey) return;
    setChecking(true);
    try {
      const { data } = await plantsApi.check(activeLand.id, plantKey, overridePayload());
      setCheckResult(data);
      setCheckKey(plantKey);
      setDetailPlant(null);
    } catch (err) {
      const normalized = normalizeError(err);
      toastError(normalized.status === 400 ? t("plants.noData") : normalized.message || t("errors.generic"));
    } finally {
      setChecking(false);
    }
  };

  // Support both new hybrid results and older stored ML-only results.
  const plants = result?.plants || result?.crops || [];
  const note = result
    ? langText(lang, result.method_en || result.note_en, result.method_ta || result.note_ta)
    : "";
  const disclaimer = result
    ? langText(lang, result.disclaimer_en || result.note_en, result.disclaimer_ta || result.note_ta)
    : "";

  const chartData = plants.slice(0, 10).map((plant) => ({
    name: lang === "ta" ? plant.name_ta : plant.name_en,
    score: plant.rank_score ?? plant.score_percent ?? 0,
  }));

  const catalogItems = useMemo(() => catalog?.items || [], [catalog]);
  const categories = catalog?.categories || [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={BrainCircuit}
        title={t("plants.title")}
        subtitle={t("plants.subtitle")}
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
                <h2 className="text-lg font-bold text-leaf-900">{t("plants.run")}</h2>
                <p className="mt-1 text-xs text-leaf-500">
                  {latestSoil && latestClimate
                    ? `${t("plants.useLatest")}: N ${latestSoil.nitrogen}, P ${latestSoil.phosphorus}, K ${latestSoil.potassium}, pH ${latestSoil.ph}, ${latestClimate.temperature}°C, ${latestClimate.humidity}%, ${latestClimate.rainfall} mm${latestClimate.season ? ` · ${latestClimate.season}` : ""}`
                    : t("plants.noData")}
                </p>
                {catalog && (
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                    <span className="badge bg-leaf-100 text-leaf-800">
                      <Database className="h-3 w-3" /> {catalog.total_plants} {t("plants.plantsCount")}
                    </span>
                    <span className="badge bg-sky-100 text-sky-800">
                      <BrainCircuit className="h-3 w-3" /> {catalog.ml_supported_plants} {t("plants.mlSupportedCount")}
                    </span>
                    <span className="badge bg-amber-100 text-amber-900">
                      <Layers className="h-3 w-3" /> {catalog.rule_based_plants} {t("plants.ruleBasedCount")}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowOverride((value) => !value)}
                  disabled={!canRun}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  {t("plants.manualOverride")}
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={run}
                  disabled={running || !canRun}
                >
                  <Play className="h-4 w-4" />
                  {running ? t("plants.running") : t("plants.run")}
                </button>
              </div>
            </div>

            {!canRun && (
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <span className="flex-1">{t("plants.noData")}</span>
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

          {result?.rainfall_period_note && (
            <div className="rounded-2xl bg-sky-50 p-4 text-xs text-sky-900 ring-1 ring-sky-200">
              <p className="flex items-center gap-1.5 font-bold">
                <Info className="h-4 w-4" /> {t("plants.rainfallPeriodNote")}
              </p>
              <p className="mt-1">{pickLang(result.rainfall_period_note, lang)}</p>
            </div>
          )}

          {/* Recommended plants (up to 10) */}
          {plants.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
                  <Sprout className="h-5 w-5 text-leaf-600" />
                  {t("plants.topPlants")}
                  {result?.total_suitable_plants !== undefined && (
                    <span className="text-xs font-medium text-leaf-500">
                      ({result.total_suitable_plants} {t("plants.suitable").toLowerCase()} / {result.total_catalog_plants})
                    </span>
                  )}
                </h2>
                <button
                  type="button"
                  className="btn-secondary !py-2 text-xs"
                  onClick={() => setShowCatalog((v) => !v)}
                >
                  <BookOpen className="h-4 w-4" />
                  {t("plants.viewAll")}
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {plants.map((plant, index) => (
                  <PlantCard
                    key={plant.plant_key}
                    plant={plant}
                    rank={index + 1}
                    lang={lang}
                    t={t}
                    onDetails={() => setDetailPlant(plant)}
                    onCheck={() => checkPlant(plant.plant_key)}
                  />
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <section className="card">
                  <h2 className="text-lg font-bold text-leaf-900">{t("plants.topPlants")}</h2>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} layout="vertical" margin={{ left: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e3f1da" />
                        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={110} />
                        <Tooltip formatter={(value) => [`${value}/100`, t("plants.rankScore")]} />
                        <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                          {chartData.map((entry, idx) => (
                            <Cell key={entry.name} fill={scoreColor(entry.score)} opacity={idx === 0 ? 1 : 0.85} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">{disclaimer}</p>
                  {systemInfo?.ml && (
                    <p className="mt-2 text-[11px] text-leaf-500">
                      {t("plants.modelInfo")}: {systemInfo.ml.model_name} · {systemInfo.ml.classes} {t("crops.cropsLabel")} ·{" "}
                      {percent((systemInfo.ml.accuracy || 0) * 100, 2)}
                    </p>
                  )}
                </section>

                <section className="card">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
                    <ShieldCheck className="h-5 w-5 text-leaf-600" />
                    {t("plants.methodInfo")}
                  </h2>
                  <p className="mt-3 text-sm text-leaf-700">{note}</p>
                  <p className="mt-3 text-xs text-leaf-500">{t("plants.disclaimer")}</p>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="rounded-xl bg-sky-50 p-3">
                      <p className="text-xl font-extrabold text-sky-700">{result?.ml_selected ?? 0}</p>
                      <p className="text-sky-800">{t("plants.mlPlusRule")}</p>
                    </div>
                    <div className="rounded-xl bg-amber-50 p-3">
                      <p className="text-xl font-extrabold text-amber-800">{result?.rule_selected ?? 0}</p>
                      <p className="text-amber-900">{t("plants.ruleOnly")}</p>
                    </div>
                  </div>
                </section>
              </div>
            </>
          ) : (
            <EmptyState
              title={t("plants.noSuitable")}
              description={t("plants.noSuitableHint")}
              icon={<Sprout className="h-7 w-7" />}
              action={
                canRun ? (
                  <button type="button" className="btn-primary" onClick={run} disabled={running}>
                    <Play className="h-4 w-4" />
                    {running ? t("plants.running") : t("plants.run")}
                  </button>
                ) : (
                  <Link to="/soil" className="btn-primary">{t("nav.soil")}</Link>
                )
              }
            />
          )}

          {/* Specific plant suitability check */}
          <section className="card">
            <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
              <CheckCircle2 className="h-5 w-5 text-leaf-600" />
              {t("plants.checkPlant")}
            </h2>
            <p className="mt-1 text-xs text-leaf-500">{t("plants.checkPlantHint")}</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <select
                className="select flex-1"
                value={checkKey}
                onChange={(e) => setCheckKey(e.target.value)}
                disabled={!canRun}
              >
                <option value="">{t("plants.checkPlantHint")}</option>
                {catalogItems.map((p) => (
                  <option key={p.plant_key} value={p.plant_key}>
                    {lang === "ta" ? p.name_ta : p.name_en} — {lang === "ta" ? p.category_ta : p.category_en}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn-primary"
                onClick={() => checkPlant(checkKey)}
                disabled={!canRun || !checkKey || checking}
              >
                <CheckCircle2 className="h-4 w-4" />
                {checking ? t("common.loading") : t("plants.checkButton")}
              </button>
            </div>

            {checkResult && (
              <div className="mt-4 rounded-2xl bg-leaf-50 p-4 ring-1 ring-leaf-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-extrabold text-leaf-900">
                    {lang === "ta" ? checkResult.name_ta : checkResult.name_en}
                    <span className="ml-2 text-xs font-medium italic text-leaf-500">{checkResult.scientific_name}</span>
                  </h3>
                  <span
                    className={`badge ${checkResult.is_suitable ? "bg-leaf-600 text-white" : "bg-red-100 text-red-800"}`}
                  >
                    {checkResult.is_suitable ? t("plants.suitable") : t("plants.notSuitable")}
                  </span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <Metric label={t("plants.suitabilityScore")} value={checkResult.suitability_score} />
                  <Metric label={t("plants.method")} value={langText(lang, checkResult.method_label_en, checkResult.method_label_ta)} text />
                  {checkResult.ml_probability_percent != null && (
                    <Metric
                      label={checkResult.ml_used_in_ranking ? t("plants.mlProbability") : t("plants.mlInfoOnly")}
                      value={`${checkResult.ml_probability_percent}%`}
                      text
                    />
                  )}
                </div>
                <p className="mt-3 text-sm text-leaf-800">{langText(lang, checkResult.reason_en, checkResult.reason_ta)}</p>
                {checkResult.limiting_factors?.length > 0 && (
                  <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                    <p className="font-bold">{t("plants.limitingFactors")}</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4">
                      {checkResult.limiting_factors.map((item) => (
                        <li key={item.key}>{langText(lang, item.en, item.ta)}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <PlantDetails plant={checkResult} lang={lang} t={t} />
              </div>
            )}
          </section>

          {/* Full expandable plant catalog */}
          <section className="card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
                  <BookMarked className="h-5 w-5 text-leaf-600" />
                  {t("plants.catalogTitle")}
                </h2>
                <p className="mt-1 text-xs text-leaf-500">{t("plants.catalogSubtitle")}</p>
              </div>
              <button
                type="button"
                className="btn-secondary !py-2 text-xs"
                onClick={() => setShowCatalog((v) => !v)}
              >
                <BookOpen className="h-4 w-4" />
                {showCatalog ? t("plants.close") : t("plants.viewAll")}
              </button>
            </div>

            {showCatalog && (
              <div className="mt-4 space-y-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-leaf-400" />
                  <input
                    className="input pl-9"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t("plants.searchPlaceholder")}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={`badge cursor-pointer ${category === "all" ? "bg-leaf-600 text-white" : "bg-leaf-100 text-leaf-800"}`}
                    onClick={() => setCategory("all")}
                  >
                    {t("plants.allCategories")}
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      className={`badge cursor-pointer ${category === cat.key ? "bg-leaf-600 text-white" : "bg-leaf-100 text-leaf-800"}`}
                      onClick={() => setCategory(cat.key)}
                    >
                      {lang === "ta" ? cat.ta : cat.en} ({cat.count})
                    </button>
                  ))}
                </div>
                <p className="text-xs text-leaf-500">
                  {t("plants.showing")} {catalogItems.length} {t("plants.of")} {catalog?.total ?? 0} {t("plants.plantsCount")}
                </p>
                {catalogError ? (
                  <ErrorState message={catalogError} onRetry={loadCatalog} />
                ) : catalogLoading ? (
                  <PageLoader />
                ) : catalogItems.length ? (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {catalogItems.map((p) => (
                      <article key={p.plant_key} className="flex gap-3 rounded-2xl bg-leaf-50/70 p-3 ring-1 ring-leaf-100">
                        <img src={p.image_url} alt="" className="h-16 w-20 shrink-0 rounded-xl object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-extrabold text-leaf-900">
                            {lang === "ta" ? p.name_ta : p.name_en}
                          </p>
                          <p className="truncate text-[11px] italic text-leaf-500">{p.scientific_name}</p>
                          <p className="mt-0.5 text-[11px] font-semibold text-leaf-600">
                            {lang === "ta" ? p.category_ta : p.category_en}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1">
                            <span className={`badge !px-2 !py-0.5 text-[10px] ${p.ml_supported ? "bg-sky-100 text-sky-800" : "bg-amber-100 text-amber-900"}`}>
                              {p.ml_supported ? "ML" : "Rule"}
                            </span>
                            {canRun && (
                              <button
                                type="button"
                                className="link text-[11px]"
                                onClick={() => checkPlant(p.plant_key)}
                                disabled={checking}
                              >
                                {t("plants.checkButton")} →
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-leaf-500">{t("plants.noResults")}</p>
                )}
              </div>
            )}
          </section>

          <section className="card">
            <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
              <HistoryIcon className="h-5 w-5 text-leaf-500" />
              {t("plants.history")}
            </h2>
            {history.length ? (
              <ul className="mt-3 divide-y divide-leaf-100">
                {history.map((item) => {
                  const top = (item.plants || item.recommended_crops?.plants || item.recommended_crops?.crops || [])[0];
                  return (
                    <li key={item.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-bold text-leaf-900">
                          {top ? (lang === "ta" ? top.name_ta : top.name_en) : "—"}
                          {top && (
                            <span className="ml-2 text-xs font-semibold text-leaf-500">
                              {top.rank_score ?? top.score_percent}
                            </span>
                          )}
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
        </>
      )}

      {detailPlant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-leaf-900/50 p-4" onClick={() => setDetailPlant(null)}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img src={detailPlant.image_url} alt="" className="h-16 w-20 rounded-xl object-cover" />
                <div>
                  <h3 className="text-xl font-extrabold text-leaf-900">
                    {lang === "ta" ? detailPlant.name_ta : detailPlant.name_en}
                  </h3>
                  <p className="text-xs italic text-leaf-500">{detailPlant.scientific_name}</p>
                  <p className="text-xs font-semibold text-leaf-600">
                    {lang === "ta" ? detailPlant.category_ta : detailPlant.category_en}
                  </p>
                </div>
              </div>
              <button type="button" className="rounded-lg p-1.5 text-leaf-500 hover:bg-leaf-100" onClick={() => setDetailPlant(null)}>
                <XCircle className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 text-sm text-leaf-700">
              {langText(lang, detailPlant.reason_en, detailPlant.reason_ta)}
            </p>
            {detailPlant.limiting_factors?.length > 0 && (
              <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-bold">{t("plants.limitingFactors")}</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {detailPlant.limiting_factors.map((item) => (
                    <li key={item.key}>{langText(lang, item.en, item.ta)}</li>
                  ))}
                </ul>
              </div>
            )}
            <PlantDetails plant={detailPlant} lang={lang} t={t} />
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({ label, value, text = false }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-leaf-200">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-leaf-500">{label}</p>
      <p className={`mt-1 ${text ? "text-xs font-bold text-leaf-800" : "text-2xl font-extrabold text-leaf-900"}`}>
        {value}
      </p>
    </div>
  );
}

function PlantCard({ plant, rank, lang, t, onDetails, onCheck }) {
  const score = plant.suitability_score ?? plant.rank_score ?? plant.score_percent ?? 0;
  const rankScore = plant.rank_score ?? plant.score_percent;
  const isMl = plant.method === "ml+rule";
  return (
    <article className={`card relative overflow-hidden ${rank === 1 ? "ring-2 ring-leaf-500" : ""}`}>
      {rank === 1 && (
        <span className="absolute right-3 top-3 badge bg-sun text-leaf-900">
          <Trophy className="h-3.5 w-3.5" /> #1
        </span>
      )}
      <div className="flex items-start gap-3">
        <img src={plant.image_url} alt="" className="h-16 w-20 shrink-0 rounded-xl object-cover" />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-leaf-400">#{rank}</p>
          <h3 className="truncate text-base font-extrabold text-leaf-900">
            {lang === "ta" ? plant.name_ta : plant.name_en}
          </h3>
          <p className="truncate text-[11px] italic text-leaf-500">{plant.scientific_name}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            <span className="badge !px-2 !py-0.5 text-[10px] bg-leaf-100 text-leaf-800">
              {lang === "ta" ? plant.category_ta : plant.category_en}
            </span>
            <span className={`badge !px-2 !py-0.5 text-[10px] ${isMl ? "bg-sky-100 text-sky-800" : "bg-amber-100 text-amber-900"}`}>
              {isMl ? t("plants.mlPlusRule") : t("plants.ruleOnly")}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-end justify-between">
          <p className="text-xs font-semibold text-leaf-500">{t("plants.suitabilityScore")}</p>
          <p className="text-2xl font-extrabold" style={{ color: scoreColor(score) }}>
            {score}
            <span className="text-xs font-semibold text-leaf-400">/100</span>
          </p>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-leaf-100">
          <div className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: scoreColor(score) }} />
        </div>
        {rankScore != null && rankScore !== score && (
          <p className="mt-1 text-[11px] text-leaf-500">
            {t("plants.rankScore")}: {rankScore}/100
          </p>
        )}
        {plant.ml_probability_percent != null && (
          <p className="mt-1 text-[11px] text-leaf-500">
            {plant.ml_used_in_ranking ? t("plants.mlProbability") : t("plants.mlInfoOnly")}: {plant.ml_probability_percent}%
          </p>
        )}
      </div>

      <p className="mt-3 text-xs text-leaf-700">{langText(lang, plant.reason_en, plant.reason_ta)}</p>

      {plant.limiting_factors?.length > 0 && (
        <div className="mt-2 rounded-xl bg-amber-50 p-2 text-[11px] text-amber-900">
          <span className="font-bold">{t("plants.limitingFactors")}: </span>
          {plant.limiting_factors.slice(0, 2).map((item) => langText(lang, item.en, item.ta)).join(" · ")}
        </div>
      )}

      <dl className="mt-3 space-y-1.5 text-xs">
        <div className="flex items-start gap-2">
          <Calendar className="mt-0.5 h-3.5 w-3.5 text-leaf-500" />
          <dt className="text-leaf-500">{t("plants.season")}:</dt>
          <dd className="font-semibold text-leaf-800">{langText(lang, plant.season_en, plant.season_ta)}</dd>
        </div>
        <div className="flex items-start gap-2">
          <Droplets className="mt-0.5 h-3.5 w-3.5 text-cyan-500" />
          <dt className="text-leaf-500">{t("plants.waterRequirement")}:</dt>
          <dd className="font-semibold text-leaf-800">{langText(lang, plant.water_en, plant.water_ta)}</dd>
        </div>
      </dl>

      <div className="mt-4 flex gap-2 border-t border-leaf-100 pt-3">
        <button type="button" className="link text-xs" onClick={onDetails}>
          {t("plants.viewDetails")} →
        </button>
        <button type="button" className="link ml-auto text-xs" onClick={onCheck}>
          {t("plants.checkButton")} →
        </button>
      </div>
    </article>
  );
}

function PlantDetails({ plant, lang, t }) {
  return (
    <div className="mt-4 space-y-3 border-t border-leaf-200 pt-4 text-xs text-leaf-700">
      <DetailRow label={t("plants.soilRequirement")} value={langText(lang, plant.soil_en, plant.soil_ta)} />
      <DetailRow label={t("plants.waterRequirement")} value={langText(lang, plant.water_en, plant.water_ta)} />
      <DetailRow label={t("plants.season")} value={langText(lang, plant.season_en, plant.season_ta)} />
      <DetailRow
        label={t("plants.elevation")}
        value={plant.elevation_m ? `${plant.elevation_m[0]}–${plant.elevation_m[3]} m` : "—"}
      />
      <DetailRow label={t("plants.guidance")} value={langText(lang, plant.guidance_en, plant.guidance_ta)} />
      <DetailRow label={t("plants.dataSource")} value={langText(lang, plant.data_source_en, plant.data_source_ta)} />
      {plant.component_scores && (
        <div>
          <p className="font-bold text-leaf-800">{t("plants.suitabilityBreakdown")}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {Object.entries(plant.component_scores).map(([key, value]) => (
              <span key={key} className="badge bg-white text-leaf-700 ring-1 ring-leaf-200">
                {key}: {value}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <p>
      <span className="font-bold text-leaf-800">{label}: </span>
      {value}
    </p>
  );
}
