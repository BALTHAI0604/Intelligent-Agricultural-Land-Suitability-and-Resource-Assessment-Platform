import L from "leaflet";

/**
 * Leaflet's default marker images break under Vite because the CSS points at
 * asset URLs that are not bundled. A divIcon keeps markers self-contained.
 */
export function dotIcon(color = "#3f7c2a", label = "") {
  return L.divIcon({
    className: "",
    html: `<span style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.3);color:#fff;font-size:12px;font-weight:700">${label}</span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });
}

export const TAMIL_NADU_CENTER = [11.1271, 78.6569];
