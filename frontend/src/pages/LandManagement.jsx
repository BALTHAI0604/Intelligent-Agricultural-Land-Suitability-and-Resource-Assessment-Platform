import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import {
  LandPlot,
  Plus,
  Pencil,
  Trash2,
  MapPin,
  Maximize2,
  Sprout,
  Layers,
  X,
} from "lucide-react";

import PageHeader from "../components/PageHeader";
import { EmptyState, PageLoader } from "../components/Feedback";
import { useLands } from "../context/LandContext";
import { useToast } from "../context/ToastContext";
import { landsApi, metaApi, errorMessage } from "../services/api";
import { formatDate, localeFor, translateOption } from "../utils/helpers";
import { dotIcon, TAMIL_NADU_CENTER } from "../utils/leaflet";

const EMPTY_FORM = {
  land_name: "",
  state: "Tamil Nadu",
  district: "",
  taluk: "",
  village: "",
  latitude: "",
  longitude: "",
  land_area: "",
  area_unit: "acres",
  soil_type: "Red loam",
  irrigation_source: "Borewell",
  previous_crop: "",
  land_slope: "",
  elevation: "",
};

export default function LandManagement() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "ta";
  const navigate = useNavigate();
  const { lands, loading, refresh, setActiveLandId } = useLands();
  const { success, error: toastError } = useToast();

  const [meta, setMeta] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    metaApi
      .get()
      .then((response) => setMeta(response.data))
      .catch(() => setMeta(null));
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, district: meta?.districts?.[0] || "", soil_type: meta?.soil_types?.[0] || EMPTY_FORM.soil_type, irrigation_source: meta?.irrigation_sources?.[0] || EMPTY_FORM.irrigation_source });
    setErrors({});
    setEditorOpen(true);
  };

  const openEdit = (land) => {
    setEditing(land);
    setForm({
      land_name: land.land_name || "",
      state: land.state || "Tamil Nadu",
      district: land.district || "",
      taluk: land.taluk || "",
      village: land.village || "",
      latitude: String(land.latitude ?? ""),
      longitude: String(land.longitude ?? ""),
      land_area: String(land.land_area ?? ""),
      area_unit: land.area_unit || "acres",
      soil_type: land.soil_type || "Red loam",
      irrigation_source: land.irrigation_source || "Borewell",
      previous_crop: land.previous_crop || "",
      land_slope: land.land_slope == null ? "" : String(land.land_slope),
      elevation: land.elevation == null ? "" : String(land.elevation),
    });
    setErrors({});
    setEditorOpen(true);
  };

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const validate = () => {
    const next = {};
    if (!form.land_name.trim()) next.land_name = "errors.requiredField";
    if (!form.state.trim()) next.state = "errors.requiredField";
    if (!form.district) next.district = "errors.requiredField";
    if (!form.taluk.trim()) next.taluk = "errors.requiredField";
    if (!form.village.trim()) next.village = "errors.requiredField";
    if (!form.land_area || Number(form.land_area) <= 0) next.land_area = "errors.requiredField";
    if (!form.soil_type) next.soil_type = "errors.requiredField";
    if (!form.irrigation_source) next.irrigation_source = "errors.requiredField";
    const lat = Number(form.latitude);
    const lon = Number(form.longitude);
    if (form.latitude === "" || Number.isNaN(lat) || lat < -90 || lat > 90) next.latitude = "errors.requiredField";
    if (form.longitude === "" || Number.isNaN(lon) || lon < -180 || lon > 180) next.longitude = "errors.requiredField";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) {
      requestAnimationFrame(() => {
        const first = document.querySelector('[data-invalid="true"]');
        if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    const payload = {
      land_name: form.land_name.trim(),
      state: form.state.trim() || "Tamil Nadu",
      district: form.district,
      taluk: form.taluk.trim(),
      village: form.village.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      land_area: Number(form.land_area),
      area_unit: form.area_unit,
      soil_type: form.soil_type,
      irrigation_source: form.irrigation_source,
      previous_crop: form.previous_crop.trim() || null,
      land_slope: form.land_slope === "" ? null : Number(form.land_slope),
      elevation: form.elevation === "" ? null : Number(form.elevation),
    };
    setSaving(true);
    try {
      const response = editing
        ? await landsApi.update(editing.id, payload)
        : await landsApi.create(payload);
      const savedLand = response && response.data ? response.data : null;
      await refresh();
      if (!editing && savedLand) setActiveLandId(savedLand.id);
      success(editing ? t("common.saved") : t("lands.saved"));
      setEditorOpen(false);
      // After registering a new land, move to the next step (Soil Analysis).
      navigate(editing ? "/dashboard" : "/soil");
    } catch (err) {
      toastError(errorMessage(err, t));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (land) => {
    if (!window.confirm(t("lands.deleteConfirm"))) return;
    setDeletingId(land.id);
    try {
      await landsApi.remove(land.id);
      await refresh();
      success(t("lands.deleted"));
    } catch (err) {
      toastError(errorMessage(err, t));
    } finally {
      setDeletingId(null);
    }
  };

  const center = useMemo(() => {
    const lat = Number(form.latitude);
    const lon = Number(form.longitude);
    if (!Number.isNaN(lat) && !Number.isNaN(lon) && form.latitude !== "" && form.longitude !== "") {
      return [lat, lon];
    }
    return lands.length ? [lands[0].latitude, lands[0].longitude] : TAMIL_NADU_CENTER;
  }, [form.latitude, form.longitude, lands]);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LandPlot}
        title={t("lands.title")}
        subtitle={t("lands.subtitle")}
        actions={
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t("lands.addLand")}
          </button>
        }
      />

      {loading ? (
        <PageLoader />
      ) : lands.length === 0 ? (
        <EmptyState
          title={t("lands.emptyTitle")}
          description={t("lands.emptyText")}
          icon={<LandPlot className="h-7 w-7" />}
          action={
            <button type="button" className="btn-primary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t("lands.addLand")}
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {lands.map((land) => (
            <article key={land.id} className="card flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-leaf-100 text-leaf-700">
                    <LandPlot className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-leaf-900">{land.land_name}</h2>
                    <p className="text-xs text-leaf-500">
                      {land.village}, {land.taluk}, {land.district}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    className="rounded-lg p-1.5 text-leaf-500 hover:bg-leaf-100"
                    onClick={() => openEdit(land)}
                    aria-label={t("common.edit")}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 disabled:opacity-50"
                    onClick={() => handleDelete(land)}
                    disabled={deletingId === land.id}
                    aria-label={t("common.delete")}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <Detail label={t("lands.area")} value={`${land.land_area} ${t(`lands.${land.area_unit}`)}`} />
                <Detail label={t("lands.soilType")} value={translateOption(land.soil_type, lang, "soilType")} />
                <Detail label={t("lands.irrigationSource")} value={translateOption(land.irrigation_source, lang, "irrigationSource")} />
                <Detail
                  label={t("lands.slope")}
                  value={land.land_slope == null ? "—" : `${land.land_slope}°`}
                />
                <Detail
                  label={t("lands.latitude")}
                  value={Number(land.latitude).toFixed(5)}
                />
                <Detail
                  label={t("lands.longitude")}
                  value={Number(land.longitude).toFixed(5)}
                />
              </dl>

              {land.previous_crop && (
                <p className="mt-2 flex items-center gap-1 text-xs text-leaf-500">
                  <Sprout className="h-3.5 w-3.5" />
                  {t("lands.previousCrop")}: {land.previous_crop}
                </p>
              )}

              <p className="mt-3 text-[11px] text-leaf-400">
                {formatDate(land.created_at, localeFor(lang))}
              </p>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-leaf-100 pt-3">
                <Link to="/soil" className="btn-secondary flex-1 !py-2 text-xs">
                  {t("nav.soil")}
                </Link>
                <Link to="/crops" className="btn-secondary flex-1 !py-2 text-xs">
                  {t("nav.crops")}
                </Link>
                <Link to="/map" className="btn-secondary flex-1 !py-2 text-xs">
                  {t("nav.map")}
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      {editorOpen && (
        <div className="fixed inset-0 z-[950] flex items-start justify-center overflow-y-auto bg-leaf-900/50 p-4 backdrop-blur-sm sm:items-center">
          <div className="my-6 flex max-h-[calc(100vh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex shrink-0 items-center justify-between border-b border-leaf-100 px-5 py-4">
              <h2 className="text-lg font-bold text-leaf-900">
                {editing ? t("lands.editLand") : t("lands.addLand")}
              </h2>
              <button
                type="button"
                className="rounded-lg p-2 text-leaf-500 hover:bg-leaf-100"
                onClick={() => setEditorOpen(false)}
                aria-label={t("common.close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form className="flex min-h-0 flex-1 flex-col" onSubmit={handleSubmit} noValidate>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("lands.landName")} error={errors.land_name}>
                  <input className="input" value={form.land_name} onChange={(e) => update("land_name", e.target.value)} />
                </Field>
                <Field label={t("lands.soilType")}>
                  <select className="select" value={form.soil_type} onChange={(e) => update("soil_type", e.target.value)}>
                    {(meta?.soil_types || ["Red loam", "Black cotton soil", "Alluvial", "Sandy loam"]).map((item) => (
                      <option key={item} value={item}>{translateOption(item, lang, "soilType")}</option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label={t("lands.state")}>
                  <input className="input" value={form.state} onChange={(e) => update("state", e.target.value)} />
                </Field>
                <Field label={t("lands.district")} error={errors.district}>
                  <select className="select" value={form.district} onChange={(e) => update("district", e.target.value)}>
                    <option value="">—</option>
                    {(meta?.districts || []).map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                    {form.district && !(meta?.districts || []).includes(form.district) && (
                      <option value={form.district}>{form.district}</option>
                    )}
                  </select>
                </Field>
                <Field label={t("lands.taluk")} error={errors.taluk}>
                  <input className="input" value={form.taluk} onChange={(e) => update("taluk", e.target.value)} />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("lands.village")} error={errors.village}>
                  <input className="input" value={form.village} onChange={(e) => update("village", e.target.value)} />
                </Field>
                <Field label={t("lands.previousCrop")}>
                  <input className="input" value={form.previous_crop} onChange={(e) => update("previous_crop", e.target.value)} />
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label={t("lands.area")} error={errors.land_area}>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    className="input"
                    value={form.land_area}
                    onChange={(e) => update("land_area", e.target.value)}
                  />
                </Field>
                <Field label={t("lands.areaUnit")}>
                  <select className="select" value={form.area_unit} onChange={(e) => update("area_unit", e.target.value)}>
                    <option value="acres">{t("lands.acres")}</option>
                    <option value="hectares">{t("lands.hectares")}</option>
                    <option value="cents">{t("lands.cents")}</option>
                  </select>
                </Field>
                <Field label={t("lands.irrigationSource")}>
                  <select
                    className="select"
                    value={form.irrigation_source}
                    onChange={(e) => update("irrigation_source", e.target.value)}
                  >
                    {(meta?.irrigation_sources || ["Borewell", "Open well", "River", "Canal", "Rainwater", "Farm pond"]).map((item) => (
                      <option key={item} value={item}>{translateOption(item, lang, "irrigationSource")}</option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <Field label={t("lands.latitude")} error={errors.latitude}>
                  <input
                    type="number"
                    step="0.000001"
                    className="input"
                    value={form.latitude}
                    onChange={(e) => update("latitude", e.target.value)}
                  />
                </Field>
                <Field label={t("lands.longitude")} error={errors.longitude}>
                  <input
                    type="number"
                    step="0.000001"
                    className="input"
                    value={form.longitude}
                    onChange={(e) => update("longitude", e.target.value)}
                  />
                </Field>
                <Field label={t("lands.slope")}>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    step="0.1"
                    className="input"
                    value={form.land_slope}
                    onChange={(e) => update("land_slope", e.target.value)}
                  />
                </Field>
                <Field label={t("lands.elevation")}>
                  <input
                    type="number"
                    step="1"
                    className="input"
                    value={form.elevation}
                    onChange={(e) => update("elevation", e.target.value)}
                  />
                </Field>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="label !mb-0">{t("lands.pickOnMap")}</span>
                  <span className="text-xs text-leaf-500">{t("lands.mapHint")}</span>
                </div>
                <div className="h-64 overflow-hidden rounded-xl ring-1 ring-leaf-200">
                  <MapContainer center={center} zoom={form.latitude ? 12 : 7} className="h-full w-full" scrollWheelZoom>
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <MapClickHandler
                      onPick={(lat, lng) => {
                        update("latitude", lat.toFixed(6));
                        update("longitude", lng.toFixed(6));
                      }}
                    />
                    <Recentrer center={center} />
                    {form.latitude && form.longitude && (
                      <Marker
                        position={[Number(form.latitude), Number(form.longitude)]}
                        icon={dotIcon("#3f7c2a", "")}
                      />
                    )}
                  </MapContainer>
                </div>
                {navigator.geolocation && (
                  <button
                    type="button"
                    className="btn-ghost mt-2 !px-3 !py-2 text-xs"
                    onClick={() => {
                      navigator.geolocation.getCurrentPosition(
                        (position) => {
                          update("latitude", position.coords.latitude.toFixed(6));
                          update("longitude", position.coords.longitude.toFixed(6));
                          success(t("lands.locationPicked"));
                        },
                        () => toastError(t("errors.generic"))
                      );
                    }}
                  >
                    <MapPin className="h-4 w-4" />
                    {t("lands.useMyLocation")}
                  </button>
                )}
              </div>

              </div>
              <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-leaf-100 p-4 sm:flex-row sm:justify-end">
                <button type="button" className="btn-secondary" onClick={() => setEditorOpen(false)}>
                  {t("common.cancel")}
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? t("common.saving") : t("common.saveLand")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function MapClickHandler({ onPick }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function Recentrer({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);
  return null;
}

function Detail({ label, value }) {
  return (
    <div className="rounded-lg bg-leaf-50 px-2.5 py-1.5">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-leaf-500">{label}</dt>
      <dd className="truncate text-xs font-bold text-leaf-800">{value}</dd>
    </div>
  );
}

function Field({ label, error, children }) {
  const { t } = useTranslation();
  return (
    <div data-invalid={error ? "true" : undefined} className={error ? "field-invalid" : ""}>
      <label className="label">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{t(error)}</p>}
    </div>
  );
}

