import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Menu, X, LogIn, UserPlus, LayoutDashboard } from "lucide-react";

import Logo from "./Logo";
import LanguageToggle from "./LanguageToggle";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/", key: "nav.home", end: true },
  { to: "/about", key: "nav.about" },
  { to: "/guidance", key: "nav.guidance" },
  { to: "/contact", key: "nav.contact" },
];

export default function Navbar() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const linkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
      isActive ? "bg-leaf-100 text-leaf-800" : "text-leaf-700 hover:bg-leaf-50"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-leaf-100 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo to="/" />
        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
              {t(link.key)}
            </NavLink>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <LanguageToggle />
          {isAuthenticated ? (
            <button className="btn-primary" onClick={() => navigate("/dashboard")}>
              <LayoutDashboard className="h-4 w-4" />
              {t("nav.dashboard")}
            </button>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                <LogIn className="h-4 w-4" />
                {t("nav.login")}
              </Link>
              <Link to="/register" className="btn-primary">
                <UserPlus className="h-4 w-4" />
                {t("nav.register")}
              </Link>
            </>
          )}
        </div>
        <button
          type="button"
          className="rounded-lg p-2 text-leaf-700 hover:bg-leaf-100 lg:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label={t("nav.menu")}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-leaf-100 bg-cream px-4 pb-5 pt-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={linkClass}
                onClick={() => setOpen(false)}
              >
                {t(link.key)}
              </NavLink>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <LanguageToggle />
            {isAuthenticated ? (
              <button
                className="btn-primary"
                onClick={() => {
                  setOpen(false);
                  navigate("/dashboard");
                }}
              >
                <LayoutDashboard className="h-4 w-4" />
                {t("nav.dashboard")}
              </button>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" className="btn-secondary" onClick={() => setOpen(false)}>
                  {t("nav.login")}
                </Link>
                <Link to="/register" className="btn-primary" onClick={() => setOpen(false)}>
                  {t("nav.register")}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

