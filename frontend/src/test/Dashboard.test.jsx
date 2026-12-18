import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from '../pages/DashboardPage.jsx';

const mockUser = { id: 'u1', name: 'Annasha Das', email: 'annasha@devflow.dev', role: 'tech_lead' };

const sampleProjects = [
  {
    id: 'p1',
    name: 'Cloud Gateway',
    key: 'GW',
    owner: 'u1',
    members: [
      { id: 'u1', _id: 'u1', name: 'Annasha Das', email: 'annasha@devflow.dev', role: 'tech_lead' },
      { id: 'u2', _id: 'u2', name: 'Arjun Mehta', email: 'arjun@devflow.dev', role: 'developer' },
    ],
    stats: { total: 1, open: 1, resolved: 0 },
  },
];

const initialIssue = {
  id: 'i1',
  key: 'GW-1',
  project: sampleProjects[0],
  title: 'Gateway returns 502 on keepalive timeout',
  description: 'Upstream connection closes unexpectedly.',
  type: 'bug',
  priority: 'critical',
  severity: 'critical',
  status: 'open',
  environment: 'production',
  stepsToReproduce: '1. Send 50 concurrent requests',
  assignee: sampleProjects[0].members[1],
  reporter: sampleProjects[0].members[0],
  labels: ['gateway'],
  comments: [],
  activity: [
    {
      _id: 'a1',
      actorName: 'Annasha Das',
      action: 'created',
      summary: 'Reported critical bug (GW-1)',
      createdAt: '2026-12-18T10:00:00Z',
    },
  ],
  createdAt: '2026-12-18T10:00:00Z',
  resolvedAt: null,
};

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    listProjects: vi.fn(),
    listIssues: vi.fn(),
    getAnalytics: vi.fn(),
    createIssue: vi.fn(),
    updateIssue: vi.fn(),
    addComment: vi.fn(),
    deleteIssue: vi.fn(),
    deleteComment: vi.fn(),
    createProject: vi.fn(),
    updateProject: vi.fn(),
    deleteProject: vi.fn(),
    addProjectMember: vi.fn(),
    removeProjectMember: vi.fn(),
    bootstrapSample: vi.fn(),
  },
}));

vi.mock('../api/client.js', () => ({
  api: mockApi,
}));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    user: mockUser,
    loading: false,
    logout: vi.fn(),
  }),
}));

describe('DashboardPage Bug Lifecycle & Views', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockApi.listProjects.mockResolvedValue({ projects: sampleProjects });
    mockApi.listIssues.mockResolvedValue({ issues: [initialIssue] });
    mockApi.getAnalytics.mockResolvedValue({
      analytics: {
        total: 1,
        open: 1,
        in_progress: 0,
        in_review: 0,
        resolved: 0,
        bugsTotal: 1,
        bugsOpen: 1,
        bugsResolved: 0,
        tasksTotal: 0,
        criticalCount: 1,
        highCount: 0,
        resolutionRatePercent: 0,
        avgResolutionHours: null,
        byProject: [{ projectId: 'p1', name: 'Cloud Gateway', key: 'GW', total: 1, open: 1, resolved: 0 }],
      },
    });
  });

  it('renders analytics, Kanban board, and switches to List view', async () => {
    const user = userEvent.setup();
    render(<DashboardPage />);

    expect(await screen.findByText('GW-1')).toBeInTheDocument();
    expect(screen.getByText('Gateway returns 502 on keepalive timeout')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /list/i }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('opens bug detail modal, transitions status to In Progress, and posts a comment', async () => {
    const user = userEvent.setup();
    const updatedIssue = {
      ...initialIssue,
      status: 'in_progress',
      activity: [
        ...initialIssue.activity,
        {
          _id: 'a2',
          actorName: 'Annasha Das',
          action: 'status_changed',
          summary: 'Changed status from Open to In Progress',
          createdAt: '2026-12-18T10:05:00Z',
        },
      ],
    };

    mockApi.updateIssue.mockResolvedValueOnce({ issue: updatedIssue });
    mockApi.addComment.mockResolvedValueOnce({
      issue: {
        ...updatedIssue,
        comments: [
          {
            _id: 'c1',
            author: 'u1',
            authorName: 'Annasha Das',
            body: 'Investigating nginx keepalive settings.',
            createdAt: '2026-12-18T10:06:00Z',
          },
        ],
      },
    });

    render(<DashboardPage />);

    const issueButton = await screen.findByRole('button', {
      name: /gateway returns 502 on keepalive timeout/i,
    });
    await user.click(issueButton);

    expect(screen.getByText(/bug lifecycle workflow/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /2\.\s*in progress/i }));
    await waitFor(() => {
      expect(mockApi.updateIssue).toHaveBeenCalledWith('i1', { status: 'in_progress' });
    });

    const commentInput = screen.getByPlaceholderText(/share debugging findings/i);
    await user.type(commentInput, 'Investigating nginx keepalive settings.');
    await user.click(screen.getByRole('button', { name: /^comment$/i }));

    await waitFor(() => {
      expect(mockApi.addComment).toHaveBeenCalledWith(
        'i1',
        'Investigating nginx keepalive settings.'
      );
    });
  });

  it('submits a new bug report from Report Bug modal', async () => {
    const user = userEvent.setup();
    mockApi.createIssue.mockResolvedValueOnce({
      issue: { ...initialIssue, id: 'i2', key: 'GW-2', title: 'Login button misaligned on mobile' },
    });

    render(<DashboardPage />);
    await screen.findByText('GW-1');

    await user.click(screen.getByRole('button', { name: /report bug/i }));
    await user.type(screen.getByLabelText(/^title/i), 'Login button misaligned on mobile');
    await user.type(
      screen.getByLabelText(/^description/i),
      'On 375px viewport, submit button overflows the card.'
    );
    await user.click(screen.getByRole('button', { name: /submit bug report/i }));

    await waitFor(() => {
      expect(mockApi.createIssue).toHaveBeenCalledWith(
        expect.objectContaining({
          projectId: 'p1',
          type: 'bug',
          title: 'Login button misaligned on mobile',
        })
      );
    });
  });

  it('closes the bug detail modal when clicking the Close dialog button', async () => {
    const user = userEvent.setup();
    render(<DashboardPage />);

    const issueButton = await screen.findByRole('button', {
      name: /gateway returns 502 on keepalive timeout/i,
    });
    await user.click(issueButton);
    expect(screen.getByText(/bug lifecycle workflow/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /close dialog/i }));
    expect(screen.queryByText(/bug lifecycle workflow/i)).not.toBeInTheDocument();
  });
});
