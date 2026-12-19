import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

let counter = 0;

const TONE = {
  success: {
    wrapper: "bg-white ring-leaf-200",
    icon: <CheckCircle2 className="h-5 w-5 text-leaf-600" />,
  },
  error: {
    wrapper: "bg-white ring-red-200",
    icon: <AlertCircle className="h-5 w-5 text-red-600" />,
  },
  info: {
    wrapper: "bg-white ring-sky-200",
    icon: <Info className="h-5 w-5 text-sky-600" />,
  },
};

export function ToastProvider({ children }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback(
    (message, type = "success", timeout = 4500) => {
      if (!message) return;
      const id = ++counter;
      setToasts((current) => [...current, { id, message, type }]);
      if (timeout > 0) {
        setTimeout(() => remove(id), timeout);
      }
    },
    [remove]
  );

  const value = useMemo(
    () => ({
      toast: push,
      success: (message) => push(message, "success"),
      error: (message) => push(message, "error"),
      info: (message) => push(message, "info"),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[1000] flex flex-col items-center gap-2 px-4">
        {toasts.map((toast) => {
          const tone = TONE[toast.type] || TONE.info;
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl px-4 py-3 shadow-soft ring-1 animate-fade-up ${tone.wrapper}`}
            >
              <span className="mt-0.5">{tone.icon}</span>
              <p className="flex-1 text-sm font-medium text-leaf-900">{toast.message}</p>
              <button
                type="button"
                onClick={() => remove(toast.id)}
                className="rounded-md p-1 text-leaf-400 hover:bg-leaf-50 hover:text-leaf-700"
                aria-label={t("common.dismiss")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside ToastProvider");
  }
  return context;
}
