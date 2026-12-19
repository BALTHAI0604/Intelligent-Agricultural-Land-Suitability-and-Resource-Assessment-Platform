import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import {
  Map as MapIcon,
  Pencil,
  MapPin,
  Trash2,
  Save,
  ExternalLink,
  Layers,
  Gauge,
  Info,
} from "lucide-react";
import { Link } from "react-router-dom";

import PageHeader from "../components/PageHeader";
import { EmptyState, Loader } from "../components/Feedback";
import { useLands } from "../context/LandContext";
import { useToast } from "../context/ToastContext";
import { landsApi, errorMessage, suitabilityApi } from "../services/api";
import { categoryMeta, pickLang, translateOption } from "../utils/helpers";
import { dotIcon, TAMIL_NADU_CENTER } from "../utils/leaflet";

const LEGEND = ["S1", "S2", "S3", "N"];

export default function GISMap() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const { lands, activeLandId, setActiveLandId, refresh } = useLands();
  const { success, error: toastError } = useToast();

  const [categories, setCategories] = useState({});
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [selectedId, setSelectedId] = useState(activeLandId || null);
  const [mode, setMode] = useState("view");
  const [draftPoints, setDraftPoints] = useState([]);
  const [draftLocation, setDraftLocation] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedId && lands.length) setSelectedId(lands[0].id);
  }, [lands, selectedId]);

  useEffect(() => {
    if (!selectedId) {
      setDraftPoints([]);
      setDraftLocation(null);
      return;
    }
    const land = lands.find((item) => item.id === selectedId);
    if (land?.boundary_geojson?.coordinates?.[0]) {
      setDraftPoints(land.boundary_geojson.coordinates[0].map(([lng, lat]) => [lat, lng]));
    } else {
      setDraftPoints([]);
    }
    if (land && land.latitude != null && land.longitude != null) {
      setDraftLocation([land.latitude, land.longitude]);
    } else {
      setDraftLocation(null);
    }
  }, [selectedId, lands]);

  useEffect(() => {
    let cancelled = false;
    async function loadCategories() {
      if (!lands.length) {
        setCategories({});
        setLoadingCategories(false);
        return;
      }
      setLoadingCategories(true);
      const entries = await Promise.all(
        lands.map(async (land) => {
          try {
            const { data } = await suitabilityApi.list(land.id);
            return [land.id, data?.[0]?.category || null];
          } catch {
            return [land.id, null];
          }
        })
      );
      if (!cancelled) {
        setCategories(Object.fromEntries(entries));
        setLoadingCategories(false);
      }
    }
    loadCategories();
    return () => {
      cancelled = true;
    };
  }, [lands]);

  const selectedLand = lands.find((land) => land.id === selectedId) || null;

  const center = useMemo(() => {
    if (selectedLand && selectedLand.latitude != null && selectedLand.longitude != null) return [selectedLand.latitude, selectedLand.longitude];
    const first = lands.find((l) => l.latitude != null && l.longitude != null); if (first) return [first.latitude, first.longitude];
    return TAMIL_NADU_CENTER;
  }, [lands, selectedLand]);

  const handleMapClick = (latlng) => {
    if (mode === "draw") {
      setDraftPoints((current) => [...current, [latlng.lat, latlng.lng]]);
    } else if (mode === "select") {
      setDraftLocation([latlng.lat, latlng.lng]);
    }
  };

  const saveBoundary = async () => {
    if (!selectedLand) return;
    setSaving(true);
    try {
      if (mode === "select") {
        if (!draftLocation) return;
        await landsApi.update(selectedLand.id, {
          latitude: Number(draftLocation[0].toFixed(6)),
          longitude: Number(draftLocation[1].toFixed(6)),
        });
        success(t("lands.locationPicked"));
        setMode("view");
      } else {
        if (draftPoints.length < 3) {
          toastError(t("common.error"));
          return;
        }
        const ring = draftPoints.map(([lat, lng]) => [Number(lng.toFixed(6)), Number(lat.toFixed(6))]);
        ring.push(ring[0]);
        await landsApi.update(selectedLand.id, {
          boundary_geojson: { type: "Polygon", coordinates: [ring] },
        });
        success(t("lands.boundary"));
        setMode("view");
      }
      await refresh();
    } catch (err) {
      toastError(errorMessage(err, t));
    } finally {
      setSaving(false);
    }
  };

  const clearDraft = () => {
    if (mode === "select") {
      setDraftLocation(selectedLand ? [selectedLand.latitude, selectedLand.longitude] : null);
    } else {
      setDraftPoints([]);
    }
  };

  if (!lands.length) {
    return (
      <div className="space-y-6">
        <PageHeader icon={MapIcon} title={t("map.title")} subtitle={t("map.subtitle")} />
        <EmptyState
          title={t("map.noLands")}
          description={t("lands.emptyText")}
          icon={<MapIcon className="h-7 w-7" />}
          action={<Link to="/lands" className="btn-primary">{t("lands.addLand")}</Link>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        icon={MapIcon}
        title={t("map.title")}
        subtitle={t("map.subtitle")}
        actions={
          <select
            className="select min-w-[14rem]"
            value={selectedId || ""}
            onChange={(event) => {
              const id = Number(event.target.value);
              setSelectedId(id);
              setActiveLandId(id);
              setMode("view");
            }}
          >
            {lands.map((land) => (
              <option key={land.id} value={land.id}>
                {land.land_name} — {land.village}
              </option>
            ))}
          </select>
        }
      />

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="space-y-4 lg:col-span-3">
          <div className="card !p-0 overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 border-b border-leaf-100 p-3">
              <button
                type="button"
                className={mode === "view" ? "btn-primary !py-2 text-xs" : "btn-secondary !py-2 text-xs"}
                onClick={() => setMode("view")}
              >
                <MapIcon className="h-4 w-4" />
                {t("map.selectMode")}
              </button>
              <button
                type="button"
                className={mode === "select" ? "btn-primary !py-2 text-xs" : "btn-secondary !py-2 text-xs"}
                onClick={() => setMode("select")}
              >
                <MapPin className="h-4 w-4" />
                {t("lands.pickOnMap")}
              </button>
              <button
                type="button"
                className={mode === "draw" ? "btn-primary !py-2 text-xs" : "btn-secondary !py-2 text-xs"}
                onClick={() => setMode("draw")}
              >
                <Pencil className="h-4 w-4" />
                {t("map.drawMode")}
              </button>
              {mode !== "view" && (
                <>
                  <button type="button" className="btn-ghost !py-2 text-xs" onClick={clearDraft}>
                    <Trash2 className="h-4 w-4" />
                    {t("map.clear")}
                  </button>
                  <button type="button" className="btn-primary !py-2 text-xs" onClick={saveBoundary} disabled={saving}>
                    <Save className="h-4 w-4" />
                    {saving ? t("common.saving") : mode === "draw" ? t("map.saveBoundary") : t("common.save")}
                  </button>
                </>
              )}
            </div>

            <div className="h-[32rem] w-full">
              <MapContainer center={center} zoom={10} className="h-full w-full" scrollWheelZoom>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapEvents onClick={handleMapClick} />
                <FitToLands lands={lands} />
                <ZoomToLand land={selectedLand} mode={mode} />

                {lands.map((land) => {
                  const category = categories[land.id];
                  const meta = category ? categoryMeta(category) : null;
                  return (
                    <Marker
                      key={land.id}
                      position={[land.latitude, land.longitude]}
                      icon={dotIcon(meta?.color || "#9ca3af", category || "")}
                      eventHandlers={{
                        click: () => {
                          setSelectedId(land.id);
                          setActiveLandId(land.id);
                        },
                      }}
                    >
                      <Popup>
                        <div className="min-w-[11rem] space-y-1">
                          <p className="text-sm font-bold text-leaf-900">{land.land_name}</p>
                          <p className="text-xs text-leaf-600">
                            {land.village}, {land.district}
                          </p>
                          <p className="text-xs text-leaf-600">
                            {land.land_area} {t(`lands.${land.area_unit}`)} · {translateOption(land.soil_type, lang, "soilType")}
                          </p>
                          <p className="text-xs">
                            <span className="font-semibold text-leaf-500">{t("suitability.overall")}: </span>
                            {category ? (
                              <span style={{ color: meta.color }} className="font-bold">
                                {category} — {t(meta.labelKey)}
                              </span>
                            ) : (
                              <span className="text-leaf-400">{t("map.noLocation")}</span>
                            )}
                          </p>
                          <a
                            className="inline-flex items-center gap-1 text-xs font-semibold text-leaf-700 underline"
                            href={`https://www.openstreetmap.org/?mlat=${land.latitude}&mlon=${land.longitude}#map=16/${land.latitude}/${land.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {t("map.openInOsm")}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}

                {selectedLand?.boundary_geojson?.coordinates?.[0] && mode === "view" && (
                  <Polygon
                    positions={selectedLand.boundary_geojson.coordinates[0].map(([lng, lat]) => [lat, lng])}
                    pathOptions={{ color: "#3f7c2a", weight: 2, fillOpacity: 0.12 }}
                  />
                )}

                {mode === "draw" && draftPoints.length > 0 && (
                  <>
                    <Polyline positions={draftPoints} pathOptions={{ color: "#d0872c", weight: 2, dashArray: "5 5" }} />
                    {draftPoints.length >= 3 && (
                      <Polygon positions={draftPoints} pathOptions={{ color: "#d0872c", weight: 2, fillOpacity: 0.15 }} />
                    )}
                    {draftPoints.map((point, index) => (
                      <Marker key={`${point[0]}-${point[1]}-${index}`} position={point} icon={dotIcon("#d0872c", String(index + 1))} />
                    ))}
                  </>
                )}

                {mode === "select" && draftLocation && (
                  <Marker position={draftLocation} icon={dotIcon("#0ea5e9", "")} />
                )}
              </MapContainer>
            </div>
          </div>

          <p className="text-xs text-leaf-500">
            {t("map.attribution")} · {t("map.clickLand")}
          </p>
        </div>

        <aside className="space-y-4">
          <section className="card">
            <h2 className="flex items-center gap-2 text-sm font-bold text-leaf-900">
              <Layers className="h-4 w-4 text-leaf-600" />
              {t("map.legend")}
            </h2>
            <ul className="mt-3 space-y-2">
              {LEGEND.map((category) => {
                const meta = categoryMeta(category);
                return (
                  <li key={category} className="flex items-center gap-2 text-sm text-leaf-700">
                    <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: meta.color }} />
                    {t(meta.labelKey)}
                  </li>
                );
              })}
              <li className="flex items-center gap-2 text-sm text-leaf-500">
                <span className="h-3.5 w-3.5 rounded-full bg-gray-400" />
                {t("map.noLocation")}
              </li>
            </ul>
            {loadingCategories && <Loader label={t("common.loading")} />}
          </section>

          {selectedLand && (
            <section className="card">
              <h2 className="text-sm font-bold text-leaf-900">{selectedLand.land_name}</h2>
              <p className="text-xs text-leaf-500">
                {selectedLand.village}, {selectedLand.taluk}, {selectedLand.district}
              </p>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-leaf-500">{t("lands.area")}</dt>
                  <dd className="font-semibold text-leaf-800">
                    {selectedLand.land_area} {t(`lands.${selectedLand.area_unit}`)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-leaf-500">{t("lands.soilType")}</dt>
                  <dd className="font-semibold text-leaf-800">
                    {translateOption(selectedLand.soil_type, lang, "soilType")}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-leaf-500">{t("lands.irrigationSource")}</dt>
                  <dd className="font-semibold text-leaf-800">
                    {translateOption(selectedLand.irrigation_source, lang, "irrigationSource")}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-leaf-500">{t("lands.latitude")}</dt>
                  <dd className="font-semibold text-leaf-800">{Number(selectedLand.latitude).toFixed(5)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-leaf-500">{t("lands.longitude")}</dt>
                  <dd className="font-semibold text-leaf-800">{Number(selectedLand.longitude).toFixed(5)}</dd>
                </div>
              </dl>

              {categories[selectedLand.id] ? (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-leaf-50 p-3">
                  <span
                    className="grid h-9 w-9 place-items-center rounded-full text-xs font-extrabold text-white"
                    style={{ backgroundColor: categoryMeta(categories[selectedLand.id]).color }}
                  >
                    {categories[selectedLand.id]}
                  </span>
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-leaf-500">{t("suitability.overall")}</p>
                    <p className="text-xs font-bold text-leaf-800">
                      {t(categoryMeta(categories[selectedLand.id]).labelKey)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                  {t("dashboard.noSuitability")}
                </p>
              )}

              <div className="mt-3 grid gap-2">
                <Link to="/suitability" className="btn-secondary w-full !py-2 text-xs">
                  <Gauge className="h-4 w-4" />
                  {t("nav.suitability")}
                </Link>
                <Link to="/lands" className="btn-secondary w-full !py-2 text-xs">
                  <MapPin className="h-4 w-4" />
                  {t("nav.lands")}
                </Link>
              </div>
            </section>
          )}

          <section className="rounded-2xl bg-white p-4 text-xs text-leaf-600 ring-1 ring-leaf-100">
            <p className="flex items-center gap-1.5 font-semibold text-leaf-800">
              <Info className="h-3.5 w-3.5" />
              {t("map.drawMode")}
            </p>
            <p className="mt-1">{t("lands.mapHint")}</p>
            <p className="mt-2 flex items-center gap-1.5">
              <Gauge className="h-3.5 w-3.5" />
              <span>{pickLang({ en: "Colours come from the latest rule-based suitability assessment.", ta: "நிறங்க் சமீபத்திய விதி அடிப்படு தகுதி மதிப்பீடுிலிருந்து வருகிறரராம்." }, lang)}</span>
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function MapEvents({ onClick }) {
  useMapEvents({
    click(event) {
      onClick(event.latlng);
    },
  });
  return null;
}

function FitToLands({ lands }) {
  const map = useMap();
  useEffect(() => {
    if (!lands.length) return;
    const bounds = L.latLngBounds(lands.filter((land)=>land.latitude!=null && land.longitude!=null).map((land) => [land.latitude, land.longitude]));
    if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.25), { maxZoom: 13 });
    }
  }, [lands, map]);
  return null;
}

function ZoomToLand({ land, mode }) {
  const map = useMap();
  useEffect(() => {
    if (land && mode !== "view") {
      map.setView([land.latitude, land.longitude], Math.max(map.getZoom(), 13), { animate: true });
    }
  }, [land, mode, map]);
  return null;
}



