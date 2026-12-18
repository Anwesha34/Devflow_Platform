import { useEffect, useId, useState } from 'react';
import { ModalDialog } from './ModalDialog.jsx';

export function IssueFormModal({
  open,
  issue,
  projects,
  defaultProjectId,
  defaultType = 'task',
  onClose,
  onSave,
}) {
  const uid = useId();
  const isEditing = Boolean(issue);

  const [projectId, setProjectId] = useState('');
  const [type, setType] = useState('task');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [severity, setSeverity] = useState('medium');
  const [environment, setEnvironment] = useState('production');
  const [stepsToReproduce, setStepsToReproduce] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [labelsText, setLabelsText] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (issue) {
      setProjectId(issue.project?._id || issue.project?.id || issue.project || '');
      setType(issue.type || 'task');
      setTitle(issue.title || '');
      setDescription(issue.description || '');
      setPriority(issue.priority || 'medium');
      setSeverity(issue.severity || 'medium');
      setEnvironment(issue.environment || 'production');
      setStepsToReproduce(issue.stepsToReproduce || '');
      setAssigneeId(issue.assignee?._id || issue.assignee?.id || issue.assignee || '');
      setLabelsText((issue.labels || []).join(', '));
      setDueDate(issue.dueDate ? issue.dueDate.slice(0, 10) : '');
    } else {
      setProjectId(defaultProjectId || projects[0]?.id || '');
      setType(defaultType);
      setTitle('');
      setDescription('');
      setPriority(defaultType === 'bug' ? 'high' : 'medium');
      setSeverity(defaultType === 'bug' ? 'high' : 'medium');
      setEnvironment('production');
      setStepsToReproduce('');
      setAssigneeId('');
      setLabelsText('');
      setDueDate('');
    }
    setError('');
  }, [open, issue, projects, defaultProjectId, defaultType]);

  const selectedProject = projects.find((p) => p.id === projectId) || projects[0];
  const members = selectedProject?.members || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!projectId) {
      setError('Please select a project.');
      return;
    }
    if (title.trim().length < 4) {
      setError('Title must be at least 4 characters.');
      return;
    }
    if (description.trim().length < 5) {
      setError('Description must be at least 5 characters.');
      return;
    }

    const payload = {
      ...(isEditing ? {} : { projectId }),
      type,
      title: title.trim(),
      description: description.trim(),
      priority,
      severity: type === 'bug' ? severity : priority,
      environment: type === 'bug' ? environment : '',
      stepsToReproduce: type === 'bug' ? stepsToReproduce.trim() : '',
      assigneeId: assigneeId || null,
      labels: labelsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      dueDate: dueDate || null,
    };

    setSaving(true);
    try {
      await onSave(payload, issue?.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save issue.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId={`${uid}-title`}
      title={
        isEditing
          ? `Edit ${issue.key}`
          : type === 'bug'
            ? 'Report a Bug'
            : 'Create New Issue'
      }
      subtitle="Provide clear context so teammates can triage, assign, and resolve quickly."
      maxWidthClass="max-w-2xl"
    >
      {error ? (
        <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-project`} className="block text-sm font-medium text-slate-700">
              Project <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <select
              id={`${uid}-project`}
              value={projectId}
              disabled={isEditing}
              onChange={(e) => {
                setProjectId(e.target.value);
                setAssigneeId('');
              }}
              className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-slate-700">Issue type</legend>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {[
                { value: 'bug', label: 'Bug' },
                { value: 'task', label: 'Task' },
                { value: 'feature', label: 'Feature' },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    type === opt.value
                      ? opt.value === 'bug'
                        ? 'border-rose-600 bg-rose-50 text-rose-700'
                        : 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="issue-type"
                    value={opt.value}
                    checked={type === opt.value}
                    onChange={(e) => setType(e.target.value)}
                    className="sr-only"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div>
          <label htmlFor={`${uid}-issue-title`} className="block text-sm font-medium text-slate-700">
            Title <span className="text-rose-600" aria-hidden="true">*</span>
          </label>
          <input
            id={`${uid}-issue-title`}
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              type === 'bug'
                ? 'e.g., Auth token refresh returns 401 on clock skew'
                : 'e.g., Add keyboard shortcut for quick issue search'
            }
            className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor={`${uid}-desc`} className="block text-sm font-medium text-slate-700">
            Description <span className="text-rose-600" aria-hidden="true">*</span>
          </label>
          <textarea
            id={`${uid}-desc`}
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe expected vs actual behavior or acceptance criteria..."
            className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        {type === 'bug' ? (
          <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/60 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${uid}-severity`} className="block text-xs font-semibold uppercase tracking-wide text-rose-900">
                  Bug Severity
                </label>
                <select
                  id={`${uid}-severity`}
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="critical">Critical (Blocker / Outage)</option>
                  <option value="high">High (Major impact)</option>
                  <option value="medium">Medium (Workaround exists)</option>
                  <option value="low">Low (Minor / Cosmetic)</option>
                </select>
              </div>
              <div>
                <label htmlFor={`${uid}-env`} className="block text-xs font-semibold uppercase tracking-wide text-rose-900">
                  Environment
                </label>
                <select
                  id={`${uid}-env`}
                  value={environment}
                  onChange={(e) => setEnvironment(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="production">Production</option>
                  <option value="staging">Staging</option>
                  <option value="local">Local</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor={`${uid}-steps`} className="block text-xs font-semibold uppercase tracking-wide text-rose-900">
                Steps to Reproduce
              </label>
              <textarea
                id={`${uid}-steps`}
                rows={2}
                value={stepsToReproduce}
                onChange={(e) => setStepsToReproduce(e.target.value)}
                placeholder="1. Navigate to...&#10;2. Submit payload...&#10;3. Observe error..."
                className="mt-1 block w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm"
              />
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor={`${uid}-priority`} className="block text-sm font-medium text-slate-700">
              Priority
            </label>
            <select
              id={`${uid}-priority`}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div>
            <label htmlFor={`${uid}-assignee`} className="block text-sm font-medium text-slate-700">
              Assignee
            </label>
            <select
              id={`${uid}-assignee`}
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Unassigned</option>
              {members.map((m) => {
                const mId = m._id || m.id;
                return (
                  <option key={mId} value={mId}>
                    {m.name}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label htmlFor={`${uid}-due`} className="block text-sm font-medium text-slate-700">
              Due date
            </label>
            <input
              id={`${uid}-due`}
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${uid}-labels`} className="block text-sm font-medium text-slate-700">
            Labels <span className="text-xs font-normal text-slate-500">(comma-separated)</span>
          </label>
          <input
            id={`${uid}-labels`}
            type="text"
            value={labelsText}
            onChange={(e) => setLabelsText(e.target.value)}
            placeholder="auth, mongodb, frontend"
            className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
              type === 'bug' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {saving
              ? 'Saving...'
              : isEditing
                ? 'Save changes'
                : type === 'bug'
                  ? 'Submit bug report'
                  : 'Create issue'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
