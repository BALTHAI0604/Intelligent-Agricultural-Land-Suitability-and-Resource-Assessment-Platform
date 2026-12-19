import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  FileText,
  Download,
  Plus,
  RefreshCw,
  Languages,
  Info,
  CheckCircle2,
  FileCheck2,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import LandSelector from "../components/LandSelector";
import { EmptyState, ErrorState, PageLoader } from "../components/Feedback";
import { useLands } from "../context/LandContext";
import { useToast } from "../context/ToastContext";
import { errorMessage, normalizeError, reportsApi } from "../services/api";
import { downloadBlob, formatDateTime, localeFor } from "../utils/helpers";

export default function Reports() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const { lands, activeLand } = useLands();
  const { success, error: toastError } = useToast();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [reportLanguage, setReportLanguage] = useState(lang);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setPageError(null);
    try {
      const { data } = await reportsApi.list();
      setReports(data || []);
    } catch (err) {
      setPageError(errorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setReportLanguage(lang);
  }, [lang]);

  const landName = (id) => lands.find((land) => land.id === id)?.land_name || `#${id}`;

  const createReport = async () => {
    if (!activeLand) return;
    setCreating(true);
    setNotice(null);
    try {
      await reportsApi.create(activeLand.id, reportLanguage);
      success(t("reports.created"));
      await load();
    } catch (err) {
      const normalized = normalizeError(err);
      if (normalized.code === "MISSING_ASSESSMENT") {
        setNotice(t("reports.needAssessments"));
        toastError(t("reports.needAssessments"));
      } else {
        toastError(errorMessage(err, t));
      }
    } finally {
      setCreating(false);
    }
  };

  const download = async (report) => {
    setDownloadingId(report.id);
    try {
      const response = await reportsApi.download(report.id);
      downloadBlob(
        response.data,
        `land-assessment-report-${report.id}-${report.language}.pdf`
      );
      success(t("reports.downloadSuccess"));
    } catch (err) {
      toastError(errorMessage(err, t));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FileText}
        title={t("reports.title")}
        subtitle={t("reports.subtitle")}
        actions={
          <button type="button" className="btn-secondary" onClick={load}>
            <RefreshCw className="h-4 w-4" />
            {t("common.refresh")}
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card space-y-4 lg:col-span-1">
          <h2 className="text-lg font-bold text-leaf-900">{t("reports.create")}</h2>

          <LandSelector showAdd />

          <div>
            <label className="label flex items-center gap-1">
              <Languages className="h-3.5 w-3.5 text-leaf-400" />
              {t("reports.selectLanguage")}
            </label>
            <div className="inline-flex w-full rounded-xl bg-leaf-100 p-1 text-sm font-semibold text-leaf-700">
              {[
                { code: "ta", label: t("common.tamil") },
                { code: "en", label: t("common.english") },
              ].map((option) => (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => setReportLanguage(option.code)}
                  className={`flex-1 rounded-lg px-3 py-2 transition-colors ${
                    reportLanguage === option.code ? "bg-white text-leaf-900 shadow-soft" : ""
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn-primary w-full"
            onClick={createReport}
            disabled={creating || !activeLand}
          >
            <Plus className="h-4 w-4" />
            {creating ? t("reports.creating") : t("reports.create")}
          </button>

          {notice && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
              {notice}
            </p>
          )}

          <div className="rounded-xl bg-leaf-50 p-3 text-xs text-leaf-600">
            <p className="flex items-center gap-1.5 font-semibold text-leaf-800">
              <Info className="h-3.5 w-3.5" />
              {t("reports.aboutTitle")}
            </p>
            <p className="mt-1 leading-relaxed">{t("reports.aboutText")}</p>
          </div>
        </section>

        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-leaf-900">{t("reports.existing")}</h2>
            <span className="badge bg-leaf-50 text-leaf-600 ring-1 ring-leaf-100">
              {reports.length}
            </span>
          </div>

          {loading ? (
            <PageLoader />
          ) : pageError ? (
            <ErrorState message={pageError} onRetry={load} />
          ) : reports.length === 0 ? (
            <EmptyState
              title={t("reports.empty")}
              description={t("reports.aboutText")}
              icon={<FileText className="h-7 w-7" />}
            />
          ) : (
            <ul className="mt-4 divide-y divide-leaf-100">
              {reports.map((report) => (
                <li
                  key={report.id}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-leaf-100 text-leaf-700">
                      <FileCheck2 className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-leaf-900">
                        {t("reports.reportFor")} {landName(report.land_id)}
                      </p>
                      <p className="text-xs text-leaf-500">
                        {t("reports.generated")}: {formatDateTime(report.created_at, localeFor(lang))}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-leaf-600">
                        <CheckCircle2 className="h-3 w-3" />
                        {t("reports.ready")} · {report.language === "ta" ? t("common.tamil") : t("common.english")}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary shrink-0 !py-2 text-xs"
                    onClick={() => download(report)}
                    disabled={downloadingId === report.id}
                  >
                    <Download className="h-4 w-4" />
                    {downloadingId === report.id
                      ? t("common.loading")
                      : report.language === "ta"
                        ? t("reports.downloadTa")
                        : t("reports.downloadEn")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

