import { Trash2, UserPlus, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { ModalDialog } from './ModalDialog.jsx';

export function ProjectModal({
  open,
  project,
  currentUserId,
  onClose,
  onSave,
  onAddMember,
  onRemoveMember,
  onDeleteProject,
}) {
  const uid = useId();
  const isEditing = Boolean(project);
  const isOwner = !project || project.owner?._id === currentUserId || project.owner?.id === currentUserId || project.owner === currentUserId;

  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [error, setError] = useState('');
  const [memberMessage, setMemberMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(project?.name || '');
      setKey(project?.key || '');
      setDescription(project?.description || '');
      setRepoUrl(project?.repoUrl || '');
      setMemberEmail('');
      setError('');
      setMemberMessage('');
    }
  }, [open, project]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 3) {
      setError('Project name must be at least 3 characters.');
      return;
    }
    if (!/^[A-Z][A-Z0-9]{1,5}$/.test(key.trim().toUpperCase())) {
      setError('Project key must be 2–6 letters/numbers starting with a letter (e.g. DEV).');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          key: key.trim().toUpperCase(),
          description: description.trim(),
          repoUrl: repoUrl.trim(),
        },
        project?.id
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    setError('');
    setMemberMessage('');
    if (!memberEmail.trim()) return;

    try {
      await onAddMember(project.id, memberEmail.trim());
      setMemberMessage(`Added ${memberEmail.trim()} to project.`);
      setMemberEmail('');
    } catch (err) {
      setError(err.message || 'Could not add team member.');
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId={`${uid}-title`}
      title={isEditing ? `Project Settings · ${project.key}` : 'Create New Project'}
      subtitle={
        isEditing
          ? 'Manage project details and team collaboration members.'
          : 'Organize tasks and bugs under a dedicated project key.'
      }
      maxWidthClass="max-w-xl"
    >
      {error ? (
        <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor={`${uid}-name`} className="block text-sm font-medium text-slate-700">
              Project name <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id={`${uid}-name`}
              type="text"
              required
              autoFocus
              disabled={!isOwner}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Cloud API Gateway"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-100"
            />
          </div>
          <div>
            <label htmlFor={`${uid}-key`} className="block text-sm font-medium text-slate-700">
              Key <span className="text-rose-600" aria-hidden="true">*</span>
            </label>
            <input
              id={`${uid}-key`}
              type="text"
              required
              maxLength={6}
              disabled={!isOwner}
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="API"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm uppercase disabled:bg-slate-100"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${uid}-desc`} className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id={`${uid}-desc`}
            rows={2}
            disabled={!isOwner}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Scope, service ownership, or sprint focus..."
            className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-100"
          />
        </div>

        <div>
          <label htmlFor={`${uid}-repo`} className="block text-sm font-medium text-slate-700">
            GitHub repository URL
          </label>
          <input
            id={`${uid}-repo`}
            type="url"
            disabled={!isOwner}
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/org/repo"
            className="mt-1 block w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm disabled:bg-slate-100"
          />
        </div>

        {isOwner ? (
          <div className="flex items-center justify-between pt-1">
            {isEditing ? (
              <button
                type="button"
                onClick={() => onDeleteProject(project)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete project
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2.5">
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
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create project'}
              </button>
            </div>
          </div>
        ) : null}
      </form>

      {isEditing ? (
        <div className="mt-6 border-t border-slate-200 pt-5">
          <h2 className="text-sm font-semibold text-slate-900">Team Members ({project.members?.length || 1})</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Members can view, create, update, comment on, and resolve issues in this project.
          </p>

          {memberMessage ? (
            <p role="status" className="mt-2 text-xs font-medium text-emerald-700">
              {memberMessage}
            </p>
          ) : null}

          {isOwner ? (
            <form onSubmit={handleInvite} className="mt-3 flex gap-2">
              <label htmlFor={`${uid}-invite`} className="visually-hidden">
                Teammate email address
              </label>
              <input
                id={`${uid}-invite`}
                type="email"
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="teammate@company.com"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Add member
              </button>
            </form>
          ) : null}

          <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {(project.members || []).map((member) => {
              const memberId = member._id || member.id;
              const ownerId = project.owner?._id || project.owner?.id || project.owner;
              const isProjOwner = memberId === ownerId;
              return (
                <li key={memberId} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                  <div>
                    <span className="font-medium text-slate-900">{member.name}</span>
                    <span className="ml-2 text-xs text-slate-500">{member.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {isProjOwner ? 'Owner' : member.role || 'Developer'}
                    </span>
                    {isOwner && !isProjOwner ? (
                      <button
                        type="button"
                        onClick={() => onRemoveMember(project.id, memberId)}
                        aria-label={`Remove ${member.name}`}
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </ModalDialog>
  );
}
