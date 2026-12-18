import { AlertTriangle, Bug, CheckCircle2, CircleDot, Clock3, Eye, Sparkles, SquareCheck } from 'lucide-react';

export const STATUS_META = {
  open: {
    label: 'Open',
    classes: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    Icon: CircleDot,
  },
  in_progress: {
    label: 'In Progress',
    classes: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    Icon: Clock3,
  },
  in_review: {
    label: 'In Review',
    classes: 'bg-violet-50 text-violet-700 ring-violet-600/20',
    Icon: Eye,
  },
  resolved: {
    label: 'Resolved',
    classes: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    Icon: CheckCircle2,
  },
};

export const PRIORITY_META = {
  critical: { label: 'Critical', classes: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
  high: { label: 'High', classes: 'bg-orange-50 text-orange-700 ring-orange-600/20' },
  medium: { label: 'Medium', classes: 'bg-yellow-50 text-yellow-800 ring-yellow-600/20' },
  low: { label: 'Low', classes: 'bg-slate-100 text-slate-700 ring-slate-500/20' },
};

export const TYPE_META = {
  bug: { label: 'Bug', classes: 'bg-rose-100/80 text-rose-800', Icon: Bug },
  feature: { label: 'Feature', classes: 'bg-indigo-100/80 text-indigo-800', Icon: Sparkles },
  task: { label: 'Task', classes: 'bg-slate-100 text-slate-700', Icon: SquareCheck },
};

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.open;
  const Icon = meta.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.classes}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority, prefix = '' }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.medium;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.classes}`}
    >
      {priority === 'critical' ? <AlertTriangle className="h-3 w-3" aria-hidden="true" /> : null}
      {prefix ? `${prefix}: ${meta.label}` : meta.label}
    </span>
  );
}

export function TypeBadge({ type }) {
  const meta = TYPE_META[type] || TYPE_META.task;
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${meta.classes}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {meta.label}
    </span>
  );
}
