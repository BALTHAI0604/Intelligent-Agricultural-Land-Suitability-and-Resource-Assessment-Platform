import axios from "axios";

const TOKEN_KEY = "agri_token";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage failures.
  }
}

const baseURL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export const api = axios.create({
  baseURL,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Let the app react to expired tokens without a hard reload.
      window.dispatchEvent(new CustomEvent("agri:unauthorized"));
    }
    return Promise.reject(error);
  }
);

/** Turn any axios/API error into { code, message, status, errors }. */
export function normalizeError(error) {
  if (error?.response) {
    const detail = error.response.data?.detail;
    if (typeof detail === "string") {
      return { status: error.response.status, code: "ERROR", message: detail };
    }
    if (Array.isArray(detail)) {
      return {
        status: error.response.status,
        code: "VALIDATION_ERROR",
        message: "",
        errors: detail,
      };
    }
    if (detail && typeof detail === "object") {
      return {
        status: error.response.status,
        code: detail.code || "ERROR",
        message: detail.message || "",
        errors: detail.errors || [],
        extra: detail,
      };
    }
    return { status: error.response.status, code: "ERROR", message: "" };
  }
  if (error?.code === "ECONNABORTED") {
    return { status: 0, code: "TIMEOUT", message: "" };
  }
  return { status: 0, code: "NETWORK", message: "" };
}

/** Return a user-facing, localized error message. */
export function errorMessage(error, t) {
  const n = normalizeError(error);
  const byCode = {
    NETWORK: "errors.network",
    TIMEOUT: "errors.timeout",
    INVALID_CREDENTIALS: "errors.invalidCredentials",
    EMAIL_EXISTS: "errors.emailExists",
    ACCOUNT_DISABLED: "errors.accountDisabled",
    USER_NOT_FOUND: "errors.userNotFound",
    WRONG_PASSWORD: "errors.wrongPassword",
    SAME_PASSWORD: "errors.samePassword",
    INVALID_TOKEN: "errors.unauthorized",
    INVALID_MOBILE: "errors.invalidMobile",
    INVALID_FEATURES: "errors.invalidFeatures",
    MISSING_ASSESSMENT: "reports.needAssessments",
    NO_CROP_SELECTED: "errors.noCropSelected",
    UNKNOWN_ASSESSMENT_TYPE: "errors.notFound",
    ASSESSMENT_NOT_FOUND: "errors.notFound",
    MODEL_UNAVAILABLE: "errors.modelUnavailable",
    UNSUPPORTED_CROP: "errors.unsupportedCrop",
    REPORT_EMPTY: "errors.reportEmpty",
    PDF_UNAVAILABLE: "errors.pdfUnavailable",
    WEATHER_UNAVAILABLE: "climate.weatherUnavailable",
    NOT_FOUND: "errors.notFound",
    FORBIDDEN: "errors.forbidden",
    VALIDATION_ERROR: "errors.validation",
  };
  if (n.code && byCode[n.code]) return t(byCode[n.code]);
  if (n.status === 401) return t("errors.unauthorized");
  if (n.status === 403) return t("errors.forbidden");
  if (n.status === 404) return t("errors.notFound");
  if (n.status === 422) return t("errors.validation");
  if (n.status >= 500) return t("errors.server");
  if (n.code === "NETWORK") return t("errors.network");
  if (n.message) return n.message;
  return t("errors.generic");
}

export const authApi = {
  register: (payload) => api.post("/auth/register", payload),
  login: (payload) => api.post("/auth/login", payload),
  me: () => api.get("/auth/me"),
  updateProfile: (payload) => api.put("/auth/profile", payload),
  updatePreferences: (payload) => api.put("/auth/preferences", payload),
  changePassword: (payload) => api.put("/auth/password", payload),
};

export const landsApi = {
  list: () => api.get("/lands"),
  get: (id) => api.get(`/lands/${id}`),
  create: (payload) => api.post("/lands", payload),
  update: (id, payload) => api.put(`/lands/${id}`, payload),
  remove: (id) => api.delete(`/lands/${id}`),
};

export const soilApi = {
  list: (landId) => api.get(`/lands/${landId}/soil-assessments`),
  create: (landId, payload) => api.post(`/lands/${landId}/soil-assessments`, payload),
};

export const climateApi = {
  list: (landId) => api.get(`/lands/${landId}/climate-assessments`),
  create: (landId, payload) => api.post(`/lands/${landId}/climate-assessments`, payload),
  weather: (latitude, longitude) => api.get("/weather", { params: { latitude, longitude } }),
};

export const waterApi = {
  list: (landId) => api.get(`/lands/${landId}/water-assessments`),
  create: (landId, payload) => api.post(`/lands/${landId}/water-assessments`, payload),
};

export const cropsApi = {
  catalog: () => api.get("/crops/catalog"),
  modelInfo: () => api.get("/model-info"),
  list: (landId) => api.get(`/lands/${landId}/crop-recommendations`),
  create: (landId, payload = {}) => api.post(`/lands/${landId}/crop-recommendations`, payload),
};

export const plantsApi = {
  catalog: (params = {}) => api.get("/plants", { params }),
  categories: () => api.get("/plants/categories"),
  get: (plantKey) => api.get(`/plants/${plantKey}`),
  systemInfo: () => api.get("/plant-system-info"),
  recommend: (landId, payload = {}) => api.post(`/lands/${landId}/plant-recommendations`, payload),
  check: (landId, plantKey, payload = {}) =>
    api.post(`/lands/${landId}/plants/${plantKey}/suitability`, payload),
};

export const suitabilityApi = {
  list: (landId) => api.get(`/lands/${landId}/suitability-assessments`),
  create: (landId, payload = {}) => api.post(`/lands/${landId}/suitability-assessments`, payload),
};

export const dashboardApi = {
  get: () => api.get("/dashboard"),
};

export const historyApi = {
  get: () => api.get("/history"),
  remove: (itemType, itemId) => api.delete(`/history/${itemType}/${itemId}`),
};

export const reportsApi = {
  list: () => api.get("/reports"),
  create: (landId, language) => api.post(`/lands/${landId}/reports`, { language }),
  download: (reportId) =>
    api.get(`/reports/${reportId}/download`, { responseType: "blob" }),
};

export const guidanceApi = {
  get: () => api.get("/guidance"),
};

export const metaApi = {
  get: () => api.get("/meta"),
};

export const healthApi = {
  get: () => api.get("/health"),
};

export default api;

