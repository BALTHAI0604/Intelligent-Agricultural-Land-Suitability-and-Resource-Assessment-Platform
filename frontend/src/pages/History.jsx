import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  History as HistoryIcon,
  Search,
  FlaskConical,
  CloudSun,
  Droplets,
  Sprout,
  Gauge,
  RefreshCw,
  Filter,
  Trash2,
  X,
  GitCompareArrows,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import { EmptyState, ErrorState, PageLoader } from "../components/Feedback";
import { useLands } from "../context/LandContext";
import { useToast } from "../context/ToastContext";
import { errorMessage, historyApi } from "../services/api";
import { formatDateTime, localeFor, pickLang } from "../utils/helpers";

const TYPE_META = {
  soil: { icon: FlaskConical, tone: "bg-soil-100 text-soil-700" },
  climate: { icon: CloudSun, tone: "bg-sky-100 text-sky-700" },
  water: { icon: Droplets, tone: "bg-cyan-100 text-cyan-700" },
  crops: { icon: Sprout, tone: "bg-leaf-100 text-leaf-700" },
  suitability: { icon: Gauge, tone: "bg-amber-100 text-amber-800" },
};

const TYPES = ["soil", "climate", "water", "crops", "suitability"];

const itemKey = (item) => `${item.type}-${item.id}`;

export default function History() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const { lands } = useLands();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [landFilter, setLandFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selected, setSelected] = useState([]);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await historyApi.get();
      setItems(data || []);
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((item) => {
      if (landFilter !== "all" && item.land_id !== Number(landFilter)) return false;
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (!needle) return true;
      return [item.land_name, item.title_en, item.title_ta, item.summary_en, item.summary_ta]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [items, landFilter, search, typeFilter]);

  const selectedItems = useMemo(
    () =>
      selected
        .map((key) => items.find((item) => itemKey(item) === key))
        .filter(Boolean),
    [items, selected]
  );

  const toggleSelect = (item) => {
    const key = itemKey(item);
    setSelected((current) => {
      if (current.includes(key)) return current.filter((entry) => entry !== key);
      const currentItems = current
        .map((entry) => items.find((row) => itemKey(row) === entry))
        .filter(Boolean);
      if (currentItems.length && currentItems[0].type !== item.type) return [key];
      if (current.length >= 2) return current;
      return [...current, key];
    });
  };

  const remove = async (item) => {
    if (!window.confirm(t("history.deleteConfirm"))) return;
    const key = itemKey(item);
    setDeleting(key);
    try {
      await historyApi.remove(item.type, item.id);
      setItems((current) => current.filter((row) => itemKey(row) !== key));
      setSelected((current) => current.filter((entry) => entry !== key));
      toast.success(t("history.deleted"));
    } catch (err) {
      toast.error(errorMessage(err, t));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={HistoryIcon}
        title={t("history.title")}
        subtitle={t("history.subtitle")}
        actions={
          <button type="button" className="btn-secondary" onClick={load}>
            <RefreshCw className="h-4 w-4" />
            {t("common.refresh")}
          </button>
        }
      />

      <section className="card">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-leaf-400" />
            <input
              className="input pl-9"
              placeholder={t("history.search")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 shrink-0 text-leaf-400" />
            <select
              className="select"
              value={landFilter}
              onChange={(event) => setLandFilter(event.target.value)}
              aria-label={t("history.filterLand")}
            >
              <option value="all">{t("history.filterLand")}: {t("common.all")}</option>
              {lands.map((land) => (
                <option key={land.id} value={land.id}>
                  {land.land_name}
                </option>
              ))}
            </select>
          </div>
          <select
            className="select"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            aria-label={t("history.filterType")}
          >
            <option value="all">{t("history.allTypes")}</option>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`history.${type}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-leaf-500">
            {filtered.length} {t("history.count")}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs text-leaf-500">
              {selected.length === 0
                ? t("history.compareHint")
                : `${selected.length}/2 ${t("history.selected")}`}
            </p>
            {selected.length > 0 && (
              <button
                type="button"
                className="btn-secondary !px-3 !py-1.5 text-xs"
                onClick={() => setSelected([])}
              >
                <X className="h-3.5 w-3.5" />
                {t("history.clearSelection")}
              </button>
            )}
          </div>
        </div>
      </section>

      {selectedItems.length === 2 && (
        <section className="card space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-leaf-900">
            <GitCompareArrows className="h-5 w-5 text-leaf-500" />
            {t("history.compare")}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {selectedItems.map((item) => (
              <div key={itemKey(item)} className="rounded-xl bg-cream p-4 ring-1 ring-leaf-100">
                <p className="text-sm font-bold text-leaf-900">
                  {pickLang(item, lang, "title_en", "title_ta")}
                </p>
                <p className="mt-2 text-sm text-leaf-700">
                  {pickLang(item, lang, "summary_en", "summary_ta")}
                </p>
                <p className="mt-2 text-[11px] text-leaf-400">
                  {item.land_name} · {formatDateTime(item.created_at, localeFor(lang))}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={t("history.empty")}
          description={t("history.subtitle")}
          icon={<HistoryIcon className="h-7 w-7" />}
        />
      ) : (
        <section className="card !p-0">
          <ul className="divide-y divide-leaf-100">
            {filtered.map((item) => {
              const meta = TYPE_META[item.type] || TYPE_META.soil;
              const Icon = meta.icon;
              const key = itemKey(item);
              const isSelected = selected.includes(key);
              const checkboxDisabled =
                !isSelected && selected.length >= 2;
              return (
                <li key={key} className="flex items-start gap-3 px-5 py-4">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 rounded border-leaf-300 text-leaf-600 focus:ring-leaf-500"
                    checked={isSelected}
                    disabled={checkboxDisabled}
                    onChange={() => toggleSelect(item)}
                    aria-label={`${t("history.compare")} ${pickLang(item, lang, "title_en", "title_ta")}`}
                  />
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${meta.tone}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-leaf-900">
                        {pickLang(item, lang, "title_en", "title_ta")}
                      </p>
                      <span className="badge bg-leaf-50 text-leaf-600 ring-1 ring-leaf-100">
                        {t(`history.${item.type}`)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-leaf-600">
                      {pickLang(item, lang, "summary_en", "summary_ta")}
                    </p>
                    <p className="mt-1 text-[11px] text-leaf-400">
                      {item.land_name} · {formatDateTime(item.created_at, localeFor(lang))}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary shrink-0 !px-2.5 !py-2 text-xs text-red-700 ring-red-200 hover:bg-red-50"
                    onClick={() => remove(item)}
                    disabled={deleting === key}
                    title={t("history.delete")}
                    aria-label={`${t("history.delete")} ${pickLang(item, lang, "title_en", "title_ta")}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

