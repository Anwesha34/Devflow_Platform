import {
  Activity,
  CheckCircle2,
  Edit3,
  MessageSquare,
  Send,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useId, useState } from 'react';
import { PriorityBadge, StatusBadge, TypeBadge } from './Badge.jsx';
import { ModalDialog } from './ModalDialog.jsx';

const LIFECYCLE_STEPS = [
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'in_review', label: 'In Review' },
  { key: 'resolved', label: 'Resolved' },
];

const ALLOWED_TRANSITIONS = {
  open: ['open', 'in_progress', 'in_review', 'resolved'],
  in_progress: ['in_progress', 'in_review', 'resolved', 'open'],
  in_review: ['in_review', 'resolved', 'in_progress', 'open'],
  resolved: ['resolved', 'open', 'in_progress'],
};

function formatTimestamp(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function IssueDetailModal({
  open,
  issue,
  projects,
  currentUser,
  onClose,
  onUpdateIssue,
  onEditIssue,
  onDeleteIssue,
  onAddComment,
  onDeleteComment,
}) {
  const uid = useId();
  const [commentBody, setCommentBody] = useState('');
  const [activeTab, setActiveTab] = useState('comments');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!issue) return null;

  const projectObj =
    projects.find((p) => p.id === (issue.project?._id || issue.project?.id || issue.project)) ||
    issue.project;
  const members = projectObj?.members || [];
  const allowedNext = ALLOWED_TRANSITIONS[issue.status] || [];
  const currentStepIndex = LIFECYCLE_STEPS.findIndex((s) => s.key === issue.status);

  const runUpdate = async (patch) => {
    setActionError('');
    setBusy(true);
    try {
      await onUpdateIssue(issue.id, patch);
    } catch (err) {
      setActionError(err.message || 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setActionError('');
    setBusy(true);
    try {
      await onAddComment(issue.id, commentBody.trim());
      setCommentBody('');
    } catch (err) {
      setActionError(err.message || 'Could not post comment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId={`${uid}-title`}
      title={`${issue.key} · ${issue.title}`}
      subtitle={`Reported by ${issue.reporter?.name || 'Team member'} on ${formatTimestamp(issue.createdAt)}`}
      maxWidthClass="max-w-3xl"
      lightDismiss
    >
      <div className="space-y-6">
        {actionError ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
            {actionError}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <TypeBadge type={issue.type} />
            <StatusBadge status={issue.status} />
            <PriorityBadge priority={issue.priority} prefix="Priority" />
            {issue.type === 'bug' ? (
              <PriorityBadge priority={issue.severity} prefix="Severity" />
            ) : null}
            {issue.environment ? (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
                env:{issue.environment}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEditIssue(issue)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDeleteIssue(issue)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </button>
          </div>
        </div>

        {/* Bug / Issue Lifecycle Stepper */}
        <section
          aria-label="Issue resolution workflow"
          className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              {issue.type === 'bug' ? 'Bug Lifecycle Workflow' : 'Task Workflow'}
            </h2>
            {issue.resolvedAt ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Resolved {formatTimestamp(issue.resolvedAt)}
              </span>
            ) : null}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LIFECYCLE_STEPS.map((step, index) => {
              const isCurrent = issue.status === step.key;
              const isAllowed = allowedNext.includes(step.key);
              const isCompleted = index < currentStepIndex;
              return (
                <button
                  key={step.key}
                  type="button"
                  disabled={busy || isCurrent || !isAllowed}
                  onClick={() => runUpdate({ status: step.key })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    isCurrent
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                      : isCompleted
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : isAllowed
                          ? 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-700'
                          : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                  }`}
                >
                  <span>{index + 1}.</span>
                  <span>{step.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Quick Assignment & Priority Controls */}
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 p-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-assignee`} className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Assigned Engineer
            </label>
            <select
              id={`${uid}-assignee`}
              disabled={busy}
              value={issue.assignee?._id || issue.assignee?.id || issue.assignee || ''}
              onChange={(e) => runUpdate({ assigneeId: e.target.value || null })}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Unassigned</option>
              {members.map((m) => {
                const mId = m._id || m.id;
                return (
                  <option key={mId} value={mId}>
                    {m.name} ({m.role})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label htmlFor={`${uid}-priority`} className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Priority Level
            </label>
            <select
              id={`${uid}-priority`}
              disabled={busy}
              value={issue.priority}
              onChange={(e) => runUpdate({ priority: e.target.value })}
              className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        {/* Description & Reproduction Steps */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Description
            </h2>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
              {issue.description}
            </p>
          </div>

          {issue.stepsToReproduce ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-rose-900">
                Steps to Reproduce
              </h2>
              <pre className="mt-1.5 whitespace-pre-wrap font-sans text-sm leading-relaxed text-rose-950">
                {issue.stepsToReproduce}
              </pre>
            </div>
          ) : null}

          {issue.labels?.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {issue.labels.map((label) => (
                <span
                  key={label}
                  className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  #{label}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* Comments & Activity History Tabs */}
        <div className="border-t border-slate-200 pt-4">
          <div className="flex gap-2 border-b border-slate-200 pb-3" role="tablist" aria-label="Issue collaboration">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'comments'}
              onClick={() => setActiveTab('comments')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'comments'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Comments ({issue.comments?.length || 0})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'activity'}
              onClick={() => setActiveTab('activity')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'activity'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              Activity History ({issue.activity?.length || 0})
            </button>
          </div>

          {activeTab === 'comments' ? (
            <div className="mt-4 space-y-4">
              <form onSubmit={handleCommentSubmit} className="flex gap-2">
                <label htmlFor={`${uid}-comment`} className="visually-hidden">
                  Add a comment
                </label>
                <input
                  id={`${uid}-comment`}
                  type="text"
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Share debugging findings, PR links, or verification notes..."
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={busy || !commentBody.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  Comment
                </button>
              </form>

              {issue.comments?.length === 0 ? (
                <p className="text-sm text-slate-500">No comments yet. Start the discussion above.</p>
              ) : (
                <ul className="space-y-2.5">
                  {issue.comments.map((c) => {
                    const commentId = c._id || c.id;
                    const canDelete = c.author === currentUser?.id;
                    return (
                      <li key={commentId} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">{c.authorName}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500">{formatTimestamp(c.createdAt)}</span>
                            {canDelete ? (
                              <button
                                type="button"
                                onClick={() => onDeleteComment(issue.id, commentId)}
                                aria-label="Delete comment"
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            ) : null}
                          </div>
                        </div>
                        <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700">{c.body}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <ol className="mt-4 space-y-2.5">
              {(issue.activity || [])
                .slice()
                .reverse()
                .map((event, idx) => (
                  <li
                    key={event._id || idx}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{event.actorName}</span>{' '}
                      <span className="text-slate-700">{event.summary}</span>
                    </div>
                    <span className="shrink-0 text-xs text-slate-500">
                      {formatTimestamp(event.createdAt)}
                    </span>
                  </li>
                ))}
            </ol>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
