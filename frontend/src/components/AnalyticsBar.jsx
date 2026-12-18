import { Bug, CheckCircle2, Clock3, Layers } from 'lucide-react';

export function AnalyticsBar({ analytics }) {
  if (!analytics) return null;

  const cards = [
    {
      label: 'Total Issues',
      value: analytics.total,
      subtext: `${analytics.open + analytics.in_progress + analytics.in_review} active`,
      icon: Layers,
      accent: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Open Bugs',
      value: analytics.bugsOpen,
      subtext: `${analytics.criticalCount} critical · ${analytics.bugsTotal} total bugs`,
      icon: Bug,
      accent: 'text-rose-600 bg-rose-50',
    },
    {
      label: 'In Progress / Review',
      value: analytics.in_progress + analytics.in_review,
      subtext: `${analytics.in_progress} coding · ${analytics.in_review} in review`,
      icon: Clock3,
      accent: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Resolution Rate',
      value: `${analytics.resolutionRatePercent}%`,
      subtext:
        analytics.avgResolutionHours !== null
          ? `Avg ${analytics.avgResolutionHours}h to resolve`
          : `${analytics.resolved} resolved so far`,
      icon: CheckCircle2,
      accent: 'text-emerald-600 bg-emerald-50',
    },
  ];

  return (
    <section aria-label="Workspace analytics" className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
            >
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {card.label}
                </p>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{card.subtext}</p>
              </div>
              <div className={`rounded-xl p-2.5 ${card.accent}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>

      {analytics.byProject?.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Project Completion Progress
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {analytics.byProject.map((proj) => {
              const pct = proj.total > 0 ? Math.round((proj.resolved / proj.total) * 100) : 0;
              return (
                <div key={proj.projectId} className="rounded-xl bg-slate-50 px-3 py-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      <span className="mr-1.5 font-mono text-indigo-600">{proj.key}</span>
                      {proj.name}
                    </span>
                    <span className="text-slate-500">
                      {proj.resolved}/{proj.total} done ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
