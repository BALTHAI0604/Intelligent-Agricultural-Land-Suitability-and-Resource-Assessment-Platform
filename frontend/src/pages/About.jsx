import { useTranslation } from "react-i18next";
import {
  Target,
  AlertTriangle,
  Lightbulb,
  ListChecks,
  Layers,
  Cpu,
  ShieldAlert,
} from "lucide-react";

const tech = [
  "React",
  "FastAPI",
  "PostgreSQL",
  "scikit-learn",
  "Random Forest",
  "Pandas",
  "NumPy",
  "Leaflet",
  "OpenStreetMap",
  "Recharts",
  "i18next",
  "SQLAlchemy",
  "Alembic",
  "JWT",
  "Axios",
  "Tailwind CSS",
  "Railway",
];

const moduleKeys = [
  "moduleSoil",
  "moduleClimate",
  "moduleWater",
  "moduleCrops",
  "moduleSuitability",
  "moduleGis",
  "moduleReports",
  "moduleAuth",
];

const objectiveKeys = ["obj1", "obj2", "obj3", "obj4", "obj5", "obj6", "obj7", "obj8"];

export default function About() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="grid items-center gap-8 lg:grid-cols-2">
        <div>
          <span className="badge-green">{t("nav.about")}</span>
          <h1 className="mt-3 text-3xl font-extrabold text-leaf-900 sm:text-4xl">{t("about.title")}</h1>
          <p className="mt-4 text-sm leading-relaxed text-leaf-700 sm:text-base">{t("about.intro")}</p>
        </div>
        <div className="overflow-hidden rounded-3xl shadow-soft">
          <img src="/images/farmer-field.jpg" alt="" className="h-64 w-full object-cover sm:h-80" />
        </div>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-3">
        <InfoCard icon={Target} title={t("about.missionTitle")} text={t("about.missionText")} tone="bg-leaf-100 text-leaf-700" />
        <InfoCard icon={AlertTriangle} title={t("about.problemTitle")} text={t("about.problemText")} tone="bg-amber-100 text-amber-700" />
        <InfoCard icon={Lightbulb} title={t("about.solutionTitle")} text={t("about.solutionText")} tone="bg-sky-100 text-sky-700" />
      </div>

      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-leaf-900">
          <ListChecks className="h-6 w-6 text-leaf-600" /> {t("about.objectivesTitle")}
        </h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {objectiveKeys.map((key) => (
            <div key={key} className="flex items-start gap-3 rounded-xl bg-white p-4 ring-1 ring-leaf-100">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-leaf-600 text-xs font-bold text-white">
                ✓
              </span>
              <p className="text-sm text-leaf-700">{t(`about.${key}`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-leaf-900">
          <Layers className="h-6 w-6 text-leaf-600" /> {t("about.modulesTitle")}
        </h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {moduleKeys.map((key) => (
            <div key={key} className="rounded-xl bg-gradient-to-br from-white to-leaf-50 p-4 text-center ring-1 ring-leaf-100">
              <p className="text-sm font-bold text-leaf-800">{t(`about.${key}`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-2xl bg-white p-6 ring-1 ring-leaf-100">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-leaf-900">
          <Cpu className="h-6 w-6 text-leaf-600" /> {t("about.techTitle")}
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {tech.map((item) => (
            <span key={item} className="badge bg-leaf-50 text-leaf-700 ring-1 ring-leaf-200">
              {item}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-12 flex items-start gap-4 rounded-2xl bg-amber-50 p-6 ring-1 ring-amber-200">
        <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
        <div>
          <h2 className="text-lg font-bold text-amber-900">{t("about.disclaimerTitle")}</h2>
          <p className="mt-1 text-sm text-amber-800">{t("about.disclaimerText")}</p>
        </div>
      </section>
    </div>
  );
}

function InfoCard({ icon: Icon, title, text, tone }) {
  return (
    <div className="card">
      <span className={`grid h-12 w-12 place-items-center rounded-2xl ${tone}`}>
        <Icon className="h-6 w-6" />
      </span>
      <h2 className="mt-4 text-lg font-bold text-leaf-900">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-leaf-600">{text}</p>
    </div>
  );
}
