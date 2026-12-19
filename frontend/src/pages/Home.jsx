import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Sprout,
  FlaskConical,
  CloudSun,
  Droplets,
  BrainCircuit,
  Gauge,
  FileText,
  Map as MapIcon,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";

import LanguageToggle from "../components/LanguageToggle";

const features = [
  { key: "featureSoil", textKey: "featureSoilText", icon: FlaskConical, tone: "bg-leaf-100 text-leaf-700" },
  { key: "featureClimate", textKey: "featureClimateText", icon: CloudSun, tone: "bg-sky-100 text-sky-700" },
  { key: "featureWater", textKey: "featureWaterText", icon: Droplets, tone: "bg-cyan-100 text-cyan-700" },
  { key: "featureCrops", textKey: "featureCropsText", icon: BrainCircuit, tone: "bg-violet-100 text-violet-700" },
  { key: "featureSuitability", textKey: "featureSuitabilityText", icon: Gauge, tone: "bg-amber-100 text-amber-700" },
  { key: "featureReports", textKey: "featureReportsText", icon: FileText, tone: "bg-rose-100 text-rose-700" },
];

const steps = [
  { titleKey: "how1", textKey: "how1Text", icon: Sprout },
  { titleKey: "how2", textKey: "how2Text", icon: FlaskConical },
  { titleKey: "how3", textKey: "how3Text", icon: BrainCircuit },
  { titleKey: "how4", textKey: "how4Text", icon: FileText },
];

export default function Home() {
  const { t } = useTranslation();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/hero-field.jpg"
            alt=""
            className="h-full w-full object-cover"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-leaf-900/90 via-leaf-900/70 to-leaf-900/30" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:py-32">
          <div className="max-w-2xl animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/30 backdrop-blur">
              <Sparkles className="h-4 w-4 text-sun" />
              {t("brand.short")}
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl">
              {t("home.heroTitle")}
            </h1>
            <p className="mt-5 max-w-xl text-base text-leaf-100 sm:text-lg">
              {t("home.heroSubtitle")}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn-sun text-base">
                {t("home.analyze")}
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link to="/login" className="btn bg-white/10 text-white ring-1 ring-white/40 backdrop-blur hover:bg-white/20">
                {t("nav.login")}
              </Link>
              <div className="ml-1 sm:ml-3">
                <LanguageToggle light />
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm font-medium text-leaf-100">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-sun" /> {t("home.statsLands")}: 6
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-sun" /> {t("home.statsCrops")}: 22
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-sun" /> {t("home.statsBilingual")}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="text-center">
          <h2 className="section-title">{t("home.featuresTitle")}</h2>
          <p className="section-subtitle mx-auto">{t("home.featuresSubtitle")}</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.key} className="card-hover">
                <span className={`grid h-12 w-12 place-items-center rounded-2xl ${feature.tone}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-leaf-900">{t(`home.${feature.key}`)}</h3>
                <p className="mt-2 text-sm text-leaf-600">{t(`home.${feature.textKey}`)}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="text-center">
            <h2 className="section-title">{t("home.howTitle")}</h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.titleKey} className="relative rounded-2xl bg-cream p-6 ring-1 ring-leaf-100">
                  <span className="absolute right-4 top-4 text-3xl font-extrabold text-leaf-200">
                    {index + 1}
                  </span>
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-leaf-600 text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-bold text-leaf-900">{t(`home.${step.titleKey}`)}</h3>
                  <p className="mt-1 text-sm text-leaf-600">{t(`home.${step.textKey}`)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AI + GIS split */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="overflow-hidden rounded-3xl shadow-soft">
            <img src="/images/crop-closeup.jpg" alt="" className="h-72 w-full object-cover lg:h-96" />
          </div>
          <div>
            <span className="badge-green">
              <BrainCircuit className="h-4 w-4" /> Random Forest
            </span>
            <h2 className="mt-3 section-title">{t("home.aiTitle")}</h2>
            <p className="mt-3 text-sm text-leaf-600 sm:text-base">{t("home.aiText")}</p>
            <ul className="mt-5 space-y-2 text-sm text-leaf-700">
              {[t("home.benefit3"), t("home.benefit2")].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-leaf-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-16 grid items-center gap-10 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <span className="badge-blue">
              <MapIcon className="h-4 w-4" /> OpenStreetMap
            </span>
            <h2 className="mt-3 section-title">{t("home.gisTitle")}</h2>
            <p className="mt-3 text-sm text-leaf-600 sm:text-base">{t("home.gisText")}</p>
          </div>
          <div className="order-1 overflow-hidden rounded-3xl shadow-soft lg:order-2">
            <img src="/images/green-field.jpg" alt="" className="h-72 w-full object-cover lg:h-96" />
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-leaf-900">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">
            {t("home.benefitsTitle")}
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Smartphone, text: t("home.benefit1") },
              { icon: ShieldCheck, text: t("home.benefit2") },
              { icon: Sparkles, text: t("home.benefit3") },
              { icon: CheckCircle2, text: t("home.benefit4") },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.text} className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/15">
                  <Icon className="h-7 w-7 text-sun" />
                  <p className="mt-3 text-sm font-medium text-leaf-50">{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-leaf-600 to-leaf-800 px-6 py-12 text-center shadow-soft sm:px-12">
          <h2 className="text-2xl font-extrabold text-white sm:text-3xl">{t("home.ctaTitle")}</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-leaf-100">{t("home.ctaText")}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn-sun">
              {t("common.getStarted")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/about" className="btn bg-white/10 text-white ring-1 ring-white/40 hover:bg-white/20">
              {t("common.learnMore")}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
