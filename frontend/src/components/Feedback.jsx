import { Loader2, Sprout, AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";

export function Loader({ label }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-leaf-500">
      <Loader2 className="h-7 w-7 animate-spin" />
      <p className="text-sm font-medium">{label || t("common.loading")}</p>
    </div>
  );
}

export function PageLoader({ label }) {
  return (
    <div className="grid min-h-[40vh] place-items-center">
      <Loader label={label} />
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  const { t } = useTranslation();
  return (
    <div className="card flex flex-col items-center gap-3 border-red-100 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-red-50 text-red-500">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <p className="text-sm font-medium text-leaf-800">{message || t("common.error")}</p>
      {onRetry && (
        <button type="button" className="btn-secondary" onClick={onRetry}>
          {t("common.retry")}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, description, action, icon }) {
  return (
    <div className="card flex flex-col items-center gap-3 py-10 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-leaf-100 text-leaf-600">
        {icon || <Sprout className="h-7 w-7" />}
      </span>
      <div>
        <h3 className="text-lg font-bold text-leaf-900">{title}</h3>
        {description && <p className="mt-1 max-w-md text-sm text-leaf-600">{description}</p>}
      </div>
      {action}
    </div>
  );
}
