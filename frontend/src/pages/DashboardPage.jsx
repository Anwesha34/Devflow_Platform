import {
  Bug,
  FolderKanban,
  GitBranch,
  LayoutGrid,
  List,
  LogOut,
  Plus,
  Search,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { AnalyticsBar } from '../components/AnalyticsBar.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { IssueBoard } from '../components/IssueBoard.jsx';
import { IssueDetailModal } from '../components/IssueDetailModal.jsx';
import { IssueFormModal } from '../components/IssueFormModal.jsx';
import { ProjectModal } from '../components/ProjectModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function DashboardPage() {
  const { user, logout } = useAuth();

  const [projects, setProjects] = useState([]);
  const [issues, setIssues] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bannerError, setBannerError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Filters & view state
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [viewMode, setViewMode] = useState('board');

  // Modal state
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  const [issueFormOpen, setIssueFormOpen] = useState(false);
  const [issueFormType, setIssueFormType] = useState('task');
  const [editingIssue, setEditingIssue] = useState(null);

  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [confirmState, setConfirmState] = useState({ open: false, kind: null, target: null });
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setBannerError('');
    try {
      const [projRes, issueRes, analyticsRes] = await Promise.all([
        api.listProjects(),
        api.listIssues({
          projectId: selectedProjectId,
          type: typeFilter,
          status: statusFilter,
          priority: priorityFilter,
          search: searchQuery.trim(),
        }),
        api.getAnalytics(),
      ]);
      setProjects(projRes.projects);
      setIssues(issueRes.issues);
      setAnalytics(analyticsRes.analytics);
    } catch (err) {
      setBannerError(err.message || 'Failed to load workspace data.');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, typeFilter, statusFilter, priorityFilter, searchQuery]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const selectedIssue = issues.find((i) => i.id === selectedIssueId) || null;

  const notify = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 3500);
  };

  const handleBootstrapSample = async () => {
    setBannerError('');
    try {
      await api.bootstrapSample();
      await loadWorkspace();
      notify('Loaded sample projects and bug lifecycle examples.');
    } catch (err) {
      setBannerError(err.message || 'Could not load sample workspace.');
    }
  };

  const handleSaveProject = async (payload, projectId) => {
    if (projectId) {
      await api.updateProject(projectId, payload);
      notify('Project updated.');
    } else {
      const res = await api.createProject(payload);
      setSelectedProjectId(res.project.id);
      notify(`Created project ${res.project.key}.`);
    }
    await loadWorkspace();
  };

  const handleAddMember = async (projectId, email) => {
    const res = await api.addProjectMember(projectId, email);
    setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
    setEditingProject(res.project);
    await loadWorkspace();
  };

  const handleRemoveMember = async (projectId, memberId) => {
    const res = await api.removeProjectMember(projectId, memberId);
    setProjects((prev) => prev.map((p) => (p.id === projectId ? res.project : p)));
    setEditingProject(res.project);
    await loadWorkspace();
  };

  const handleSaveIssue = async (payload, issueId) => {
    if (issueId) {
      await api.updateIssue(issueId, payload);
      notify('Issue updated.');
    } else {
      const res = await api.createIssue(payload);
      notify(`Created ${res.issue.key}.`);
    }
    await loadWorkspace();
  };

  const handleUpdateIssue = async (issueId, patch) => {
    await api.updateIssue(issueId, patch);
    await loadWorkspace();
    notify('Issue workflow updated.');
  };

  const handleAddComment = async (issueId, body) => {
    await api.addComment(issueId, body);
    await loadWorkspace();
  };

  const handleDeleteComment = async (issueId, commentId) => {
    await api.deleteComment(issueId, commentId);
    await loadWorkspace();
  };

  const handleConfirmDelete = async () => {
    if (!confirmState.target) return;
    setConfirmBusy(true);
    try {
      if (confirmState.kind === 'issue') {
        await api.deleteIssue(confirmState.target.id);
        if (selectedIssueId === confirmState.target.id) {
          setSelectedIssueId(null);
        }
        notify(`Deleted ${confirmState.target.key}.`);
      } else if (confirmState.kind === 'project') {
        await api.deleteProject(confirmState.target.id);
        if (selectedProjectId === confirmState.target.id) {
          setSelectedProjectId('');
        }
        setProjectModalOpen(false);
        setEditingProject(null);
        notify(`Deleted project ${confirmState.target.key}.`);
      }
      setConfirmState({ open: false, kind: null, target: null });
      await loadWorkspace();
    } catch (err) {
      setBannerError(err.message || 'Delete failed.');
    } finally {
      setConfirmBusy(false);
    }
  };

  const openNewIssueModal = (type) => {
    if (projects.length === 0) {
      setEditingProject(null);
      setProjectModalOpen(true);
      return;
    }
    setEditingIssue(null);
    setIssueFormType(type);
    setIssueFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-2xs">
              <GitBranch className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">DevFlow</span>
              <p className="text-xs text-slate-500">Issue &amp; Bug Lifecycle Platform</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openNewIssueModal('bug')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-rose-700"
            >
              <Bug className="h-4 w-4" aria-hidden="true" />
              Report Bug
            </button>
            <button
              type="button"
              onClick={() => openNewIssueModal('task')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Issue
            </button>

            <div className="ml-2 flex items-center gap-2.5 border-l border-slate-200 pl-3">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
                <p className="text-[11px] uppercase tracking-wide text-slate-500">{user?.role}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span className="hidden md:inline">Sign out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav aria-label="Projects" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <FolderKanban className="h-4 w-4" aria-hidden="true" />
                Projects
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setProjectModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New
              </button>
            </div>

            <ul className="mt-3 space-y-1">
              <li>
                <button
                  type="button"
                  onClick={() => setSelectedProjectId('')}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                    selectedProjectId === ''
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>All Projects</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                    {analytics?.total ?? 0}
                  </span>
                </button>
              </li>

              {projects.map((proj) => {
                const active = selectedProjectId === proj.id;
                return (
                  <li key={proj.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedProjectId(proj.id)}
                      className={`flex flex-1 items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                        active
                          ? 'bg-indigo-50 font-semibold text-indigo-700'
                          : 'font-medium text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">
                        <span className="mr-1.5 font-mono text-xs text-indigo-600">{proj.key}</span>
                        {proj.name}
                      </span>
                      <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        {proj.stats?.open ?? 0}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Settings for ${proj.name}`}
                      onClick={() => {
                        setEditingProject(proj);
                        setProjectModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Settings className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <main className="space-y-5 lg:col-span-9">
          {bannerError ? (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {bannerError}
            </div>
          ) : null}

          <div role="status" aria-live="polite" className={statusMessage ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800' : 'visually-hidden'}>
            {statusMessage}
          </div>

          {!loading && projects.length === 0 ? (
            <section className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-8 text-center">
              <h1 className="text-xl font-bold text-slate-900">Welcome to DevFlow, {user?.name}</h1>
              <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
                Your workspace is empty. Create your first project manually, or load realistic
                sample projects and bug lifecycle issues to explore right away.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleBootstrapSample}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Load Sample Workspace
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null);
                    setProjectModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create Project
                </button>
              </div>
            </section>
          ) : null}

          <AnalyticsBar analytics={analytics} />

          {/* Search & Filtering Bar */}
          <div role="search" className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <label htmlFor="issue-search" className="visually-hidden">
                  Search issues
                </label>
                <input
                  id="issue-search"
                  type="search"
                  autoCorrect="off"
                  spellCheck={false}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by key (DEV-1), title, or label..."
                  className="block w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-sm"
                />
              </div>

              <label htmlFor="filter-type" className="visually-hidden">Filter by type</label>
              <select
                id="filter-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value="">All types</option>
                <option value="bug">Bugs</option>
                <option value="task">Tasks</option>
                <option value="feature">Features</option>
              </select>

              <label htmlFor="filter-priority" className="visually-hidden">Filter by priority</label>
              <select
                id="filter-priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value="">All priorities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>

              <label htmlFor="filter-status" className="visually-hidden">Filter by status</label>
              <select
                id="filter-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
              >
                <option value="">All statuses</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="resolved">Resolved</option>
              </select>

              <div className="flex rounded-xl bg-slate-100 p-1" role="group" aria-label="View layout">
                <button
                  type="button"
                  aria-pressed={viewMode === 'board'}
                  onClick={() => setViewMode('board')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    viewMode === 'board' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  Board
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'list'}
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    viewMode === 'list' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                  List
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Loading your DevFlow workspace...
            </div>
          ) : (
            <IssueBoard
              issues={issues}
              viewMode={viewMode}
              onSelectIssue={(issue) => setSelectedIssueId(issue.id)}
              onQuickStatusChange={(id, status) => handleUpdateIssue(id, { status })}
            />
          )}
        </main>
      </div>

      <ProjectModal
        open={projectModalOpen}
        project={editingProject}
        currentUserId={user?.id}
        onClose={() => {
          setProjectModalOpen(false);
          setEditingProject(null);
        }}
        onSave={handleSaveProject}
        onAddMember={handleAddMember}
        onRemoveMember={handleRemoveMember}
        onDeleteProject={(proj) => setConfirmState({ open: true, kind: 'project', target: proj })}
      />

      <IssueFormModal
        open={issueFormOpen}
        issue={editingIssue}
        projects={projects}
        defaultProjectId={selectedProjectId}
        defaultType={issueFormType}
        onClose={() => {
          setIssueFormOpen(false);
          setEditingIssue(null);
        }}
        onSave={handleSaveIssue}
      />

      <IssueDetailModal
        open={Boolean(selectedIssue)}
        issue={selectedIssue}
        projects={projects}
        currentUser={user}
        onClose={() => setSelectedIssueId(null)}
        onUpdateIssue={handleUpdateIssue}
        onEditIssue={(issue) => {
          setSelectedIssueId(null);
          setEditingIssue(issue);
          setIssueFormOpen(true);
        }}
        onDeleteIssue={(issue) => setConfirmState({ open: true, kind: 'issue', target: issue })}
        onAddComment={handleAddComment}
        onDeleteComment={handleDeleteComment}
      />

      <ConfirmDialog
        open={confirmState.open}
        busy={confirmBusy}
        title={
          confirmState.kind === 'project'
            ? `Delete project ${confirmState.target?.key}?`
            : `Delete issue ${confirmState.target?.key}?`
        }
        message={
          confirmState.kind === 'project'
            ? 'This permanently deletes the project and all of its issues and comments. This action cannot be undone.'
            : 'This permanently deletes this issue, its comment thread, and activity history.'
        }
        onCancel={() => setConfirmState({ open: false, kind: null, target: null })}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
