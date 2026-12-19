import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LandPlot, Plus } from "lucide-react";

import { useLands } from "../context/LandContext";

export default function LandSelector({ className = "", showAdd = true }) {
  const { t } = useTranslation();
  const { lands, activeLandId, setActiveLandId, loading } = useLands();

  if (loading) {
    return (
      <div className={`input animate-pulse text-leaf-400 ${className}`}>
        {t("common.loading")}
      </div>
    );
  }

  if (!lands.length) {
    return (
      <div className={`flex flex-col gap-2 rounded-xl bg-amber-50 p-3 ring-1 ring-amber-200 ${className}`}>
        <p className="text-sm font-medium text-amber-800">{t("common.addLandFirst")}</p>
        {showAdd && (
          <Link to="/lands" className="btn-primary w-full sm:w-auto">
            <Plus className="h-4 w-4" />
            {t("lands.addLand")}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <LandPlot className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-leaf-500" />
      <select
        className="select pl-9"
        value={activeLandId || ""}
        onChange={(event) => setActiveLandId(Number(event.target.value))}
        aria-label={t("common.selectLand")}
      >
        {lands.map((land) => (
          <option key={land.id} value={land.id}>
            {land.land_name} — {land.village}, {land.district}
          </option>
        ))}
      </select>
    </div>
  );
}
