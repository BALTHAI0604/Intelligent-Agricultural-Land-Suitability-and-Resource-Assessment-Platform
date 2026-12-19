import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  LandPlot,
  FlaskConical,
  CloudSun,
  Droplets,
  Sprout,
  Gauge,
  Map as MapIcon,
  BookOpen,
  History as HistoryIcon,
  FileText,
  User,
  Settings,
  LifeBuoy,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";

import Logo from "../components/Logo";
import LanguageToggle from "../components/LanguageToggle";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { LandProvider } from "../context/LandContext";

const GROUPS = [
  {
    labelKey: "nav.assessments",
    items: [
      { to: "/dashboard", key: "nav.dashboard", icon: LayoutDashboard },
      { to: "/lands", key: "nav.lands", icon: LandPlot },
      { to: "/soil", key: "nav.soil", icon: FlaskConical },
      { to: "/climate", key: "nav.climate", icon: CloudSun },
      { to: "/water", key: "nav.water", icon: Droplets },
      { to: "/crops", key: "nav.crops", icon: Sprout },
      { to: "/suitability", key: "nav.suitability", icon: Gauge },
      { to: "/map", key: "nav.map", icon: MapIcon },
    ],
  },
  {
    labelKey: "nav.reports",
    items: [
      { to: "/guidance", key: "nav.guidance", icon: BookOpen },
      { to: "/history", key: "nav.history", icon: HistoryIcon },
      { to: "/reports", key: "nav.reports", icon: FileText },
    ],
  },
  {
    labelKey: "nav.account",
    items: [
      { to: "/profile", key: "nav.profile", icon: User },
      { to: "/settings", key: "nav.settings", icon: Settings },
      { to: "/contact", key: "nav.contact", icon: LifeBuoy },
    ],
  },
];

export default function AppLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { success } = useToast();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    success(t("auth.logoutSuccess"));
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
      isActive
        ? "bg-leaf-600 text-white shadow-soft"
        : "text-leaf-700 hover:bg-leaf-100"
    }`;

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="px-4 py-5">
        <Logo to="/dashboard" />
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        {GROUPS.map((group) => (
          <div key={group.labelKey}>
            <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-leaf-400">
              {t(group.labelKey)}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={linkClass}
                    onClick={() => setOpen(false)}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="flex-1">{t(item.key)}</span>
                    <ChevronRight className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-60" />
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-leaf-100 p-4">
        <div className="mb-3 rounded-xl bg-leaf-50 px-3 py-2">
          <p className="truncate text-sm font-bold text-leaf-900">
            {user?.full_name || t("nav.profile")}
          </p>
          <p className="truncate text-xs text-leaf-500">{user?.email}</p>
        </div>
        <button type="button" onClick={handleLogout} className="btn-secondary w-full">
          <LogOut className="h-4 w-4" />
          {t("nav.logout")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 border-r border-leaf-100 bg-white lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-[900] lg:hidden">
          <div
            className="absolute inset-0 bg-leaf-900/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white shadow-2xl">
            <button
              type="button"
              className="absolute right-3 top-3 rounded-lg p-2 text-leaf-600 hover:bg-leaf-100"
              onClick={() => setOpen(false)}
              aria-label={t("common.close")}
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-50 border-b border-leaf-100 bg-cream/90 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="rounded-lg p-2 text-leaf-700 hover:bg-leaf-100 lg:hidden"
                onClick={() => setOpen(true)}
                aria-label={t("nav.menu")}
              >
                <Menu className="h-6 w-6" />
              </button>
              <div className="lg:hidden">
                <Logo to="/dashboard" compact />
              </div>
              <div className="hidden lg:block">
                <p className="text-sm font-semibold text-leaf-500">
                  {t(location.pathname === "/dashboard" ? "nav.dashboard" : "nav.assessments")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <LanguageToggle compact />
              <Link to="/profile" className="hidden items-center gap-2 rounded-full bg-white px-2 py-1 ring-1 ring-leaf-200 sm:flex">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-leaf-600 text-xs font-bold text-white">
                  {(user?.full_name || "?").slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[8rem] truncate text-xs font-semibold text-leaf-800">
                  {user?.full_name}
                </span>
              </Link>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          <LandProvider>
            <Outlet />
          </LandProvider>
        </main>
      </div>
    </div>
  );
}
