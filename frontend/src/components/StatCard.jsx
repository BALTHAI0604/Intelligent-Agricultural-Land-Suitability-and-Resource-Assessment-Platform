export default function StatCard({ label, value, hint, icon: Icon, tone = "leaf" }) {
  const tones = {
    leaf: "bg-leaf-600 text-white",
    sun: "bg-sun text-leaf-900",
    sky: "bg-sky-500 text-white",
    soil: "bg-soil-500 text-white",
    rose: "bg-rose-500 text-white",
  };
  return (
    <div className="card flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-leaf-500">{label}</p>
        <p className="mt-2 truncate text-2xl font-extrabold text-leaf-900">{value}</p>
        {hint && <p className="mt-1 text-xs text-leaf-500">{hint}</p>}
      </div>
      {Icon && (
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${tones[tone] || tones.leaf}`}>
          <Icon className="h-5 w-5" />
        </span>
      )}
    </div>
  );
}
