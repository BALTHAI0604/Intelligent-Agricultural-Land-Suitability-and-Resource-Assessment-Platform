import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mail, MapPin, Sprout } from "lucide-react";

export default function Footer() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-leaf-100 bg-leaf-900 text-leaf-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-leaf-600 text-white">
              <Sprout className="h-6 w-6" />
            </span>
            <div>
              <p className="text-base font-extrabold text-white">{t("brand.short")}</p>
              <p className="text-xs text-leaf-300">{t("brand.tagline")}</p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm text-leaf-200">{t("footer.about")}</p>
          <p className="mt-4 text-xs text-leaf-400">{t("footer.builtWith")}</p>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-leaf-300">
            {t("footer.quickLinks")}
          </h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="hover:text-white" to="/">{t("nav.home")}</Link></li>
            <li><Link className="hover:text-white" to="/about">{t("nav.about")}</Link></li>
            <li><Link className="hover:text-white" to="/guidance">{t("nav.guidance")}</Link></li>
            <li><Link className="hover:text-white" to="/contact">{t("nav.contact")}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold uppercase tracking-wide text-leaf-300">
            {t("footer.contact")}
          </h4>
          <ul className="mt-3 space-y-2 text-sm text-leaf-200">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4" /> support@agriland.example
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4" /> Tamil Nadu, India
            </li>
            <li className="pt-2 text-xs text-leaf-400">{t("footer.disclaimer")}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-leaf-800 px-4 py-4 text-center text-xs text-leaf-400">
        © {year} {t("brand.name")}. {t("footer.rights")}
      </div>
    </footer>
  );
}
