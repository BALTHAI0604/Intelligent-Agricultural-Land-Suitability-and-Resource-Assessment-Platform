import { Link } from "react-router-dom";
import { Sprout } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function Logo({ to = "/", compact = false, light = false }) {
  const { t } = useTranslation();
  return (
    <Link to={to} className="group flex items-center gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-leaf-600 text-white shadow-soft transition-transform duration-200 group-hover:scale-105">
        <Sprout className="h-6 w-6" />
      </span>
      <span className="leading-tight">
        <span
          className={`block text-base font-extrabold tracking-tight ${
            light ? "text-white" : "text-leaf-900"
          }`}
        >
          {t("brand.short")}
        </span>
        {!compact && (
          <span className={`block text-[11px] font-medium ${light ? "text-leaf-100" : "text-leaf-500"}`}>
            {t("brand.tagline")}
          </span>
        )}
      </span>
    </Link>
  );
}
