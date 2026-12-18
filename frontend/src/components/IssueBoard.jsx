import { MessageSquare, User } from 'lucide-react';
import { PriorityBadge, StatusBadge, TypeBadge } from './Badge.jsx';

const COLUMNS = [
  { key: 'open', title: 'Open', dotClass: 'bg-sky-500' },
  { key: 'in_progress', title: 'In Progress', dotClass: 'bg-amber-500' },
  { key: 'in_review', title: 'In Review', dotClass: 'bg-violet-500' },
  { key: 'resolved', title: 'Resolved', dotClass: 'bg-emerald-500' },
];

export function IssueBoard({ issues, viewMode, onSelectIssue, onQuickStatusChange }) {
  if (issues.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <p className="text-base font-semibold text-slate-900">No matching issues found</p>
        <p className="mt-1 text-sm text-slate-500">
          Adjust your search or filters, or create a new bug report or task.
        </p>
      </div>
    );
  }

  if (viewMode === 'list') {
    return (
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3">Key</th>
              <th scope="col" className="px-4 py-3">Issue</th>
              <th scope="col" className="px-4 py-3">Type</th>
              <th scope="col" className="px-4 py-3">Priority</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-4 py-3">Assignee</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {issues.map((issue) => (
              <tr
                key={issue.id}
                onClick={() => onSelectIssue(issue)}
                className="cursor-pointer transition hover:bg-slate-50"
              >
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-indigo-600">
                  {issue.key}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectIssue(issue);
                    }}
                    className="text-left font-medium text-slate-900 hover:text-indigo-600"
                  >
                    {issue.title}
                  </button>
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <TypeBadge type={issue.type} />
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <PriorityBadge priority={issue.priority} />
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <StatusBadge status={issue.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                  {issue.assignee?.name || 'Unassigned'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {COLUMNS.map((col) => {
        const colIssues = issues.filter((item) => item.status === col.key);
        return (
          <section
            key={col.key}
            aria-label={`${col.title} column`}
            className="flex flex-col rounded-2xl border border-slate-200 bg-slate-100/70 p-3"
          >
            <header className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${col.dotClass}`} aria-hidden="true" />
                <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  {col.title}
                </h2>
              </div>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 shadow-2xs">
                {colIssues.length}
              </span>
            </header>

            <div className="space-y-2.5">
              {colIssues.map((issue) => (
                <article
                  key={issue.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs transition hover:border-indigo-300"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-600">
                      {issue.key}
                    </span>
                    <TypeBadge type={issue.type} />
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectIssue(issue)}
                    className="mt-2 block w-full text-left text-sm font-semibold leading-snug text-slate-900 hover:text-indigo-600"
                  >
                    {issue.title}
                  </button>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <PriorityBadge priority={issue.priority} />
                    {issue.type === 'bug' && issue.severity !== issue.priority ? (
                      <PriorityBadge priority={issue.severity} prefix="Sev" />
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 truncate">
                      <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {issue.assignee?.name || 'Unassigned'}
                    </span>

                    <div className="flex items-center gap-2">
                      {issue.comments?.length > 0 ? (
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" aria-hidden="true" />
                          {issue.comments.length}
                        </span>
                      ) : null}

                      {col.key === 'open' ? (
                        <button
                          type="button"
                          onClick={() => onQuickStatusChange(issue.id, 'in_progress')}
                          className="rounded-md bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          Start
                        </button>
                      ) : null}
                      {col.key === 'in_progress' ? (
                        <button
                          type="button"
                          onClick={() => onQuickStatusChange(issue.id, 'resolved')}
                          className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          Resolve
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
