import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Gauge,
  Sprout,
  Play,
  Info,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  History as HistoryIcon,
  Scale,
  BookOpen,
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
  cropsApi,
  errorMessage, normalizeError,
  suitabilityApi,
} from "../services/api";
import {
  categoryMeta,
  formatDateTime,
  localeFor,
  localizedText,
  pickLang,
  scoreColor,
} from "../utils/helpers";

const PROFILE_FIELDS = [
  { key: "N", label: "N" },
  { key: "P", label: "P" },
  { key: "K", label: "K" },
  { key: "ph", label: "pH" },
  { key: "temperature", label: "°C" },
  { key: "humidity", label: "%" },
  { key: "rainfall", label: "mm" },
];

export default function LandSuitability() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const { activeLand, loading: landsLoading } = useLands();
  const { success, error: toastError } = useToast();

  const [catalog, setCatalog] = useState([]);
  const [crop, setCrop] = useState("");
  const [history, setHistory] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [pageError, setPageError] = useState(null);
  const [runError, setRunError] = useState(null);

  useEffect(() => {
    cropsApi
      .catalog()
      .then((r) => setCatalog(r.data?.supported || []))
      .catch(() => setCatalog([]));
  }, []);

  const load = useCallback(async () => {
    if (!activeLand) return;
    setLoading(true);
    setPageError(null);
    try {
      const [historyResponse, recResponse] = await Promise.all([
        suitabilityApi.list(activeLand.id),
        cropsApi.list(activeLand.id).catch(() => ({ data: [] })),
      ]);
      setHistory(historyResponse.data);
      if (historyResponse.data.length) {
        setResult(historyResponse.data[0]);
        setCrop(historyResponse.data[0].crop_name);
      } else {
        const latestRec = recResponse.data?.[0];
        const top = latestRec?.recommended_crops?.crops?.[0]?.crop;
        setCrop(top || "");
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

  const run = async () => {
    if (!activeLand || !crop) return;
    setRunning(true);
    setRunError(null);
    try {
      const { data } = await suitabilityApi.create(activeLand.id, {
        crop_name: crop,
        use_latest_recommendation: true,
      });
      setResult(data);
      setHistory((current) => [data, ...current]);
      success(t("common.created"));
    } catch (err) {
      const normalized = normalizeError(err);
      const message =
        normalized.status === 400 ? t("suitability.needData") : normalized.message || t("errors.generic");
      setRunError(message);
      toastError(message);
    } finally {
      setRunning(false);
    }
  };

  const detail = result?.result_json || {};
  const breakdown = detail.score_breakdown || {};
  const weights = detail.weights || { soil: 0.35, climate: 0.3, water: 0.25, geography: 0.1 };
  const meta = categoryMeta(result?.category);
  const limitations = result?.limitations?.items || [];
  const improvements = result?.improvements?.items || [];

  const breakdownData = result
    ? [
        { key: "soil", name: t("suitability.soil"), value: result.soil_score, weight: Math.round(weights.soil * 100) },
        { key: "climate", name: t("suitability.climate"), value: result.climate_score, weight: Math.round(weights.climate * 100) },
        { key: "water", name: t("suitability.water"), value: result.water_score, weight: Math.round(weights.water * 100) },
        { key: "geography", name: t("suitability.geography"), value: breakdown.geography ?? 0, weight: Math.round(weights.geography * 100) },
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Gauge}
        title={t("suitability.title")}
        subtitle={t("suitability.subtitle")}
        actions={<LandSelector className="min-w-[16rem]" />}
      />

      {landsLoading ? (
        <PageLoader />
      ) : !activeLand ? (
        <EmptyState
          title={t("common.addLandFirst")}
          description={t("dashboard.emptyText")}
          icon={<Gauge className="h-7 w-7" />}
        />
      ) : loading ? (
        <PageLoader />
      ) : pageError ? (
        <ErrorState message={pageError} onRetry={load} />
      ) : (
        <>
          <section className="card">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full sm:max-w-sm">
                <label className="label">{t("suitability.selectCrop")}</label>
                <select className="select" value={crop} onChange={(e) => setCrop(e.target.value)}>
                  <option value="">—</option>
                  {catalog.map((item) => (
                    <option key={item.key} value={item.key}>
                      {lang === "ta" ? item.name_ta : item.name_en}
                    </option>
                  ))}
                  {crop && !catalog.some((item) => item.key === crop) && (
                    <option value={crop}>{crop}</option>
                  )}
                </select>
              </div>
              <button type="button" className="btn-primary" onClick={run} disabled={running || !crop}>
                <Play className="h-4 w-4" />
                {running ? t("suitability.assessing") : t("suitability.assess")}
              </button>
            </div>
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-leaf-50 p-3 text-xs text-leaf-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-leaf-500" />
              {t("suitability.ruleVsMl")}
            </p>
            <p className="mt-2 text-xs text-leaf-500">{t("suitability.methodText")}</p>
            {runError && (
              <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
                {runError}
              </p>
            )}
          </section>

          {result ? (
            <>
              <section className="card">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold text-leaf-900">{t("suitability.resultTitle")}</h2>
                    <p className="mt-1 text-sm text-leaf-700">
                      {pickLang(detail.crop, lang) || result.crop_name}
                    </p>
                    <p className="text-xs text-leaf-500">
                      {result.land_id === activeLand.id ? activeLand.land_name : ""} ·{" "}
                      {formatDateTime(result.created_at, localeFor(lang))}
                    </p>
                  </div>
                  <span
                    className="badge text-white"
                    style={{ backgroundColor: meta.color }}
                  >
                    {pickLang(detail.category_label, lang) || result.category}
                  </span>
                </div>

                <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
                  <div
                    className="grid h-36 w-36 shrink-0 place-items-center rounded-full"
                    style={{
                      background: `conic-gradient(${meta.color} ${result.overall_score * 3.6}deg, #e3f1da 0deg)`,
                    }}
                  >
                    <div className="grid h-28 w-28 place-items-center rounded-full bg-white">
                      <div className="text-center">
                        <p className="text-3xl font-extrabold" style={{ color: meta.color }}>
                          {result.overall_score}
                        </p>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-leaf-400">
                          {t("common.outOf")}
                        </p>
                        <p className="text-xs font-bold" style={{ color: meta.color }}>
                          {result.category}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={breakdownData} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#e3f1da" />
                          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} />
                          <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={78} />
                          <Tooltip
                            formatter={(value, _name, item) => [
                              `${value}/100 (${t("suitability.weightsTitle")} ${item.payload.weight}%)`,
                              "",
                            ]}
                          />
                          <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                            {breakdownData.map((entry) => (
                              <Cell key={entry.key} fill={scoreColor(entry.value)} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      {breakdownData.map((item) => (
                        <div key={item.key} className="rounded-lg bg-leaf-50 px-2 py-1.5 text-center">
                          <p className="text-[10px] font-semibold uppercase text-leaf-500">{item.name}</p>
                          <p className="font-bold text-leaf-900">{item.value}</p>
                          <p className="text-[10px] text-leaf-400">×{item.weight}%</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold text-leaf-900">
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                      {t("suitability.limitingFactors")}
                    </h3>
                    {limitations.length ? (
                      <ul className="mt-2 space-y-2">
                        {limitations.map((item) => (
                          <li key={item.key} className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                            {pickLang(item, lang)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 inline-flex items-center gap-2 text-sm text-leaf-600">
                        <CheckCircle2 className="h-4 w-4 text-leaf-600" />
                        {t("suitability.noLimitations")}
                      </p>
                    )}
                  </div>
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold text-leaf-900">
                      <Wrench className="h-4 w-4 text-leaf-600" />
                      {t("suitability.improvements")}
                    </h3>
                    <ul className="mt-2 space-y-2">
                      {improvements.map((item) => (
                        <li key={item.key} className="flex gap-2 rounded-xl bg-leaf-50 p-3 text-sm text-leaf-700">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-leaf-500" />
                          <span>{pickLang(item, lang)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {detail.low_water_note && (
                  <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-100">
                    {pickLang(detail.low_water_note, lang)}
                  </p>
                )}

                {detail.crop_advice && (
                  <div className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
                    <div className="rounded-xl bg-leaf-50 p-3">
                      <p className="font-semibold text-leaf-500">{t("crops.season")}</p>
                      <p className="text-leaf-900">
                        {lang === "ta" ? detail.crop_advice.season_ta : detail.crop_advice.season_en}
                      </p>
                    </div>
                    <div className="rounded-xl bg-leaf-50 p-3">
                      <p className="font-semibold text-leaf-500">{t("crops.waterRequirement")}</p>
                      <p className="text-leaf-900">
                        {lang === "ta" ? detail.crop_advice.water_ta : detail.crop_advice.water_en}
                        {detail.crop_advice.general_water_need_mm
                          ? ` · ~${detail.crop_advice.general_water_need_mm} mm`
                          : ""}
                      </p>
                    </div>
                  </div>
                )}
              </section>

              <div className="grid gap-6 lg:grid-cols-2">
                {detail.profile_used && (
                  <section className="card">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
                      <Scale className="h-5 w-5 text-leaf-600" />
                      {t("suitability.profileTitle")}
                    </h2>
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="uppercase tracking-wide text-leaf-400">
                          <tr>
                            <th className="py-2">{t("common.feature")}</th>
                            <th className="py-2">p10</th>
                            <th className="py-2">p25</th>
                            <th className="py-2">p50</th>
                            <th className="py-2">p75</th>
                            <th className="py-2">p90</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-leaf-100">
                          {PROFILE_FIELDS.map((field) => {
                            const p = detail.profile_used[field.key];
                            if (!p) return null;
                            return (
                              <tr key={field.key}>
                                <td className="py-1.5 font-bold text-leaf-800">{field.label}</td>
                                <td className="py-1.5 text-leaf-600">{p.p10}</td>
                                <td className="py-1.5 text-leaf-600">{p.p25}</td>
                                <td className="py-1.5 font-semibold text-leaf-900">{p.p50}</td>
                                <td className="py-1.5 text-leaf-600">{p.p75}</td>
                                <td className="py-1.5 text-leaf-600">{p.p90}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <p className="mt-2 text-xs text-leaf-500">
                      {pickLang(detail.profile_explanation, lang)}
                    </p>
                  </section>
                )}

                <section className="card">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
                    <BookOpen className="h-5 w-5 text-leaf-600" />
                    {t("suitability.methodTitle")}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-leaf-700">
                    {pickLang(detail.method, lang) || t("suitability.methodText")}
                  </p>
                  <div className="mt-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-leaf-500">
                      {t("suitability.weightsTitle")}
                    </p>
                    <div className="mt-2 flex h-3 overflow-hidden rounded-full">
                      {breakdownData.map((item) => (
                        <div
                          key={item.key}
                          style={{ width: `${item.weight}%`, backgroundColor: categoryMeta(
                            item.value >= 80 ? "S1" : item.value >= 65 ? "S2" : item.value >= 50 ? "S3" : "N"
                          ).color }}
                          title={`${item.name} ${item.weight}%`}
                        />
                      ))}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-leaf-600">
                      {breakdownData.map((item) => (
                        <span key={item.key}>
                          {item.name} {item.weight}%
                        </span>
                      ))}
                    </div>
                  </div>
                  {detail.data_sources && (
                    <div className="mt-3 rounded-xl bg-cream p-3 text-xs text-leaf-600 ring-1 ring-leaf-100">
                      <p className="font-semibold text-leaf-800">{t("common.dataSources")}</p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        {detail.data_sources.map((source, index) => {
                          const label = localizedText(source, lang);
                          return <li key={index}>{label}</li>;
                        })}
                      </ul>
                    </div>
                  )}
                  <p className="mt-3 text-xs text-leaf-500">{pickLang(detail.disclaimer, lang)}</p>
                </section>
              </div>
            </>
          ) : (
            <EmptyState
              title={t("suitability.noCrop")}
              description={t("suitability.needData")}
              icon={<Gauge className="h-7 w-7" />}
              action={
                <Link to="/crops" className="btn-primary">
                  <Sprout className="h-4 w-4" />
                  {t("nav.crops")}
                </Link>
              }
            />
          )}

          <section className="card">
            <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
              <HistoryIcon className="h-5 w-5 text-leaf-500" />
              {t("suitability.history")}
            </h2>
            {history.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide text-leaf-400">
                    <tr>
                      <th className="py-2">{t("common.date")}</th>
                      <th className="py-2">{t("common.crop")}</th>
                      <th className="py-2">{t("common.score")}</th>
                      <th className="py-2">{t("common.status")}</th>
                      <th className="py-2">{t("common.actions")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-leaf-100">
                    {history.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 text-leaf-600">{formatDateTime(item.created_at, localeFor(lang))}</td>
                        <td className="py-2 font-semibold text-leaf-900">
                          {pickLang(item.result_json?.crop, lang) || item.crop_name}
                        </td>
                        <td className="py-2 font-bold text-leaf-900">{item.overall_score}/100</td>
                        <td className="py-2">
                          <span className="badge" style={{ backgroundColor: categoryMeta(item.category).color, color: "#fff" }}>
                            {item.category}
                          </span>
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
        </>
      )}
    </div>
  );
}


