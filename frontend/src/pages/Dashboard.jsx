import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LandPlot,
  ClipboardCheck,
  FlaskConical,
  Gauge,
  CloudSun,
  Droplets,
  Wind,
  Sprout,
  ArrowRight,
  Plus,
  RefreshCw,
  MapPin,
  CalendarClock,
  Lightbulb,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import { EmptyState, ErrorState, PageLoader } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";
import { dashboardApi, errorMessage } from "../services/api";
import {
  categoryMeta,
  formatDateTime,
  localeFor,
  percent,
  pickLang,
  scoreColor,
  weatherSourceLabel,
} from "../utils/helpers";

const levelToScore = { low: 30, medium: 65, high: 90 };

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const lang = i18n.language === "en" ? "en" : "ta";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await dashboardApi.get();
      setData(response.data);
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return null;

  const soil = data.latest_soil;
  const water = data.latest_water;
  const suitability = data.latest_suitability;
  const weather = data.weather;

  const soilChart =
    soil?.nutrients &&
    ["nitrogen", "phosphorus", "potassium"].map((key) => ({
      name: key === "nitrogen" ? "N" : key === "phosphorus" ? "P" : "K",
      value: soil.nutrients[key]?.score ?? levelToScore[soil.nutrients[key]?.level] ?? 0,
    }));

  const cropChart = (data.recommended_crops || [])
    .slice(0, 6)
    .map((crop) => ({
      name: lang === "ta" ? crop.name_ta : crop.name_en,
      score: crop.score_percent,
    }));

  const forecast = weather
    ? weather.daily_dates.slice(7).map((date, index) => ({
        date: date.slice(5),
        rain: weather.daily_rainfall[7 + index] ?? 0,
      }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Gauge}
        title={`${t("dashboard.greeting")}, ${user?.full_name?.split(" ")[0] || ""}`}
        subtitle={t("dashboard.subtitle")}
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={() => navigate("/soil")}>
              <FlaskConical className="h-4 w-4" />
              {t("home.analyze")}
            </button>
            <button type="button" className="btn-secondary" onClick={load}>
              <RefreshCw className="h-4 w-4" />
              {t("common.refresh")}
            </button>
          </>
        }
      />

      {data.total_lands === 0 ? (
        <EmptyState
          title={t("dashboard.emptyTitle")}
          description={t("dashboard.emptyText")}
          icon={<LandPlot className="h-7 w-7" />}
          action={
            <Link to="/lands" className="btn-primary">
              <Plus className="h-4 w-4" />
              {t("dashboard.addLand")}
            </Link>
          }
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("dashboard.totalLands")} value={data.total_lands} icon={LandPlot} tone="leaf" />
        <StatCard
          label={t("dashboard.completedAssessments")}
          value={data.completed_assessments}
          icon={ClipboardCheck}
          tone="sky"
        />
        <StatCard
          label={t("dashboard.fertilityScore")}
          value={soil ? `${soil.fertility_score}/100` : t("common.noData")}
          hint={soil ? pickLang(soil.condition, lang) : soil ? "" : t("dashboard.noSoil")}
          icon={FlaskConical}
          tone="soil"
        />
        <StatCard
          label={t("dashboard.suitabilityScore")}
          value={suitability ? `${suitability.overall_score}/100` : t("common.noData")}
          hint={suitability ? pickLang(suitability.category_label, lang) : t("dashboard.noSuitability")}
          icon={Gauge}
          tone="sun"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
              <CloudSun className="h-5 w-5 text-sky-500" />
              {t("dashboard.currentWeather")}
            </h2>
            {weather && (
              <span className="badge-blue">
                {t("dashboard.weatherSource")}: {weatherSourceLabel(weather.source, t)}
              </span>
            )}
          </div>

          {weather ? (
            <>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <WeatherCell icon={CloudSun} label={t("climate.temperature")} value={`${weather.temperature.toFixed(1)}°C`} />
                <WeatherCell icon={Droplets} label={t("climate.humidity")} value={`${weather.humidity.toFixed(0)}%`} />
                <WeatherCell icon={Droplets} label={t("climate.rainfall")} value={`${weather.rainfall_past_7_days.toFixed(1)} mm`} />
                <WeatherCell icon={Wind} label={t("common.wind")} value={`${weather.wind_speed.toFixed(1)} km/h`} />
              </div>
              <p className="mt-3 text-xs text-leaf-500">
                {t("dashboard.weatherUpdated")}: {formatDateTime(weather.fetched_at, localeFor(lang))} ·{" "}
                {pickLang({ en: weather.note_en, ta: weather.note_ta }, lang)}
              </p>
              {forecast.length > 0 && (
                <div className="mt-4 h-44">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-leaf-500">
                    {t("climate.forecast")}
                  </p>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={forecast}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e3f1da" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} width={30} />
                      <Tooltip formatter={(value) => [`${value} mm`, t("climate.rainfall")]} />
                      <Bar dataKey="rain" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </>
          ) : (
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              {data.weather_error
                ? pickLang(data.weather_error, lang) || t("dashboard.weatherUnavailable")
                : t("dashboard.weatherUnavailable")}
            </p>
          )}
        </section>

        <section className="card">
          <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
            <Droplets className="h-5 w-5 text-cyan-500" />
            {t("dashboard.waterStatus")}
          </h2>
          {water ? (
            <div className="mt-4 space-y-3">
              <div className="flex items-end justify-between">
                <p className="text-3xl font-extrabold" style={{ color: scoreColor(water.score) }}>
                  {water.score}
                  <span className="text-sm font-semibold text-leaf-400">{t("common.outOf")}</span>
                </p>
                <span className="badge-green">{pickLang(water.availability, lang)}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-leaf-100">
                <div className="h-full rounded-full" style={{ width: `${water.score}%`, backgroundColor: scoreColor(water.score) }} />
              </div>
              <p className="text-sm text-leaf-600">{pickLang(water.risk_label, lang)}</p>
              <p className="text-xs text-leaf-500">
                {water.land_name} · {formatDateTime(water.created_at, localeFor(lang))}
              </p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-leaf-500">{t("dashboard.noWater")}</p>
          )}
          <Link to="/water" className="btn-secondary mt-4 w-full">
            {t("dashboard.actionWater")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-leaf-900">{t("dashboard.soilChart")}</h2>
            <Link to="/soil" className="text-sm font-semibold text-leaf-600 hover:text-leaf-800">
              {t("dashboard.viewAll")}
            </Link>
          </div>
          {soilChart ? (
            <div className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={soilChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e3f1da" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} width={30} />
                  <Tooltip formatter={(value) => [`${value}/100`, t("common.score")]} />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {soilChart.map((entry) => (
                      <Cell key={entry.name} fill={scoreColor(entry.value)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-4 text-sm text-leaf-500">{t("dashboard.noSoil")}</p>
          )}
        </section>

        <section className="card">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-leaf-900">{t("dashboard.cropChart")}</h2>
            <Link to="/crops" className="text-sm font-semibold text-leaf-600 hover:text-leaf-800">
              {t("dashboard.viewAll")}
            </Link>
          </div>
          {cropChart.length ? (
            <div className="mt-4 h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cropChart} layout="vertical" margin={{ left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e3f1da" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={86} />
                  <Tooltip formatter={(value) => [percent(value, 1), t("crops.modelScore")]} />
                  <Bar dataKey="score" fill="#3f7c2a" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-4 text-sm text-leaf-500">{t("dashboard.noCrops")}</p>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <h2 className="text-lg font-bold text-leaf-900">{t("dashboard.recentActivity")}</h2>
          {data.recent_assessments?.length ? (
            <ul className="mt-4 divide-y divide-leaf-100">
              {data.recent_assessments.map((item) => (
                <li key={`${item.type}-${item.id}`} className="flex items-start gap-3 py-3">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-leaf-100 text-leaf-700">
                    <CalendarClock className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-leaf-900">{pickLang(item, lang, "title_en", "title_ta")}</p>
                    <p className="truncate text-xs text-leaf-600">{pickLang(item, lang, "summary_en", "summary_ta")}</p>
                    <p className="mt-1 text-[11px] text-leaf-400">
                      {item.land_name} · {formatDateTime(item.created_at, localeFor(lang))}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-leaf-500">{t("common.noData")}</p>
          )}
          <Link to="/history" className="link mt-4 inline-flex items-center gap-1 text-sm">
            {t("dashboard.viewAll")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>

        <section className="space-y-4">
          <div className="card">
            <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
              <Lightbulb className="h-5 w-5 text-sun" />
              {t("dashboard.guidance")}
            </h2>
            <ul className="mt-3 space-y-3">
              {(data.suggestions || []).map((item) => (
                <li key={item.en} className="flex gap-2 text-sm text-leaf-700">
                  <Sprout className="mt-0.5 h-4 w-4 shrink-0 text-leaf-500" />
                  <span>{pickLang(item, lang)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card">
            <h2 className="text-sm font-bold uppercase tracking-wide text-leaf-500">
              {t("dashboard.quickActions")}
            </h2>
            <div className="mt-3 grid gap-2">
              <QuickLink to="/soil" icon={FlaskConical} label={t("dashboard.actionSoil")} />
              <QuickLink to="/climate" icon={CloudSun} label={t("dashboard.actionClimate")} />
              <QuickLink to="/water" icon={Droplets} label={t("dashboard.actionWater")} />
              <QuickLink to="/crops" icon={Sprout} label={t("dashboard.actionCrops")} />
              <QuickLink to="/map" icon={MapPin} label={t("dashboard.actionMap")} />
            </div>
          </div>

          {suitability && (
            <div className="card">
              <h2 className="text-sm font-bold uppercase tracking-wide text-leaf-500">
                {t("dashboard.suitabilityScore")}
              </h2>
              <div className="mt-3 flex items-center gap-3">
                <span
                  className="grid h-14 w-14 place-items-center rounded-full text-lg font-extrabold text-white"
                  style={{ backgroundColor: categoryMeta(suitability.category).color }}
                >
                  {suitability.category}
                </span>
                <div>
                  <p className="text-sm font-bold text-leaf-900">
                    {pickLang(suitability.crop_label, lang, "en", "ta") || suitability.crop_name}
                  </p>
                  <p className="text-xs text-leaf-600">{pickLang(suitability.category_label, lang)}</p>
                  <p className="text-xs text-leaf-500">
                    {suitability.overall_score}/100 · {suitability.land_name}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function WeatherCell({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl bg-leaf-50 p-3">
      <Icon className="h-4 w-4 text-leaf-500" />
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-leaf-500">{label}</p>
      <p className="text-sm font-bold text-leaf-900">{value}</p>
    </div>
  );
}

function QuickLink({ to, icon: Icon, label }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2 rounded-xl bg-leaf-50 px-3 py-2 text-sm font-semibold text-leaf-700 transition-colors hover:bg-leaf-100"
    >
      <Icon className="h-4 w-4" />
      {label}
      <ArrowRight className="ml-auto h-4 w-4 opacity-50" />
    </Link>
  );
}


