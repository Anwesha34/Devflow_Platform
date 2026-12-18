import { isValidObjectId, validateProjectInput } from '../middleware/validate.js';
import { Issue } from '../models/Issue.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

function serializeProject(doc, countsMap = new Map()) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const id = obj._id.toString();
  const counts = countsMap.get(id) || { total: 0, open: 0, resolved: 0 };
  return {
    ...obj,
    id,
    stats: counts,
  };
}

export async function listProjects(req, res, next) {
  try {
    const projects = await Project.find({ members: req.user.id })
      .populate('owner', 'name email role')
      .populate('members', 'name email role')
      .sort({ createdAt: -1 });

    const projectIds = projects.map((p) => p._id);
    const statsAgg = await Issue.aggregate([
      { $match: { project: { $in: projectIds } } },
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          open: {
            $sum: { $cond: [{ $ne: ['$status', 'resolved'] }, 1, 0] },
          },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
          },
        },
      },
    ]);

    const countsMap = new Map(
      statsAgg.map((row) => [
        row._id.toString(),
        { total: row.total, open: row.open, resolved: row.resolved },
      ])
    );

    res.status(200).json({
      projects: projects.map((p) => serializeProject(p, countsMap)),
    });
  } catch (err) {
    next(err);
  }
}

export async function createProject(req, res, next) {
  try {
    const clean = validateProjectInput(req.body);

    const duplicate = await Project.findOne({ owner: req.user.id, key: clean.key });
    if (duplicate) {
      throw new AppError(`You already own a project with key "${clean.key}"`, 409, 'DUPLICATE_KEY');
    }

    const created = await Project.create({
      ...clean,
      owner: req.user.id,
      members: [req.user.id],
    });

    await created.populate('owner', 'name email role');
    await created.populate('members', 'name email role');

    res.status(201).json({ project: serializeProject(created) });
  } catch (err) {
    next(err);
  }
}

export async function updateProject(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid project identifier', 400, 'INVALID_ID');
    }

    const project = await Project.findById(id);
    if (!project) {
      throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
    }
    if (project.owner.toString() !== req.user.id) {
      throw new AppError('Only the project owner can update project settings', 403, 'FORBIDDEN');
    }

    const clean = validateProjectInput(req.body, { partial: true });
    if (clean.key && clean.key !== project.key) {
      const duplicate = await Project.findOne({ owner: req.user.id, key: clean.key });
      if (duplicate) {
        throw new AppError(`You already own a project with key "${clean.key}"`, 409, 'DUPLICATE_KEY');
      }
    }

    Object.assign(project, clean);
    await project.save();
    await project.populate('owner', 'name email role');
    await project.populate('members', 'name email role');

    res.status(200).json({ project: serializeProject(project) });
  } catch (err) {
    next(err);
  }
}

export async function deleteProject(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid project identifier', 400, 'INVALID_ID');
    }

    const project = await Project.findById(id);
    if (!project) {
      throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
    }
    if (project.owner.toString() !== req.user.id) {
      throw new AppError('Only the project owner can delete this project', 403, 'FORBIDDEN');
    }

    await Issue.deleteMany({ project: project._id });
    await Project.deleteOne({ _id: project._id });

    res.status(200).json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
}

export async function addProjectMember(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid project identifier', 400, 'INVALID_ID');
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) {
      throw new AppError('Collaborator email is required', 400, 'VALIDATION_ERROR', [
        { field: 'email', message: 'Collaborator email is required' },
      ]);
    }

    const project = await Project.findById(id);
    if (!project) {
      throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
    }
    if (project.owner.toString() !== req.user.id) {
      throw new AppError('Only the project owner can add team members', 403, 'FORBIDDEN');
    }

    const memberUser = await User.findOne({ email }).select('name email role');
    if (!memberUser) {
      throw new AppError(
        `No registered DevFlow user found with email "${email}"`,
        404,
        'USER_NOT_FOUND'
      );
    }

    const alreadyMember = project.members.some((m) => m.toString() === memberUser._id.toString());
    if (alreadyMember) {
      throw new AppError('User is already a member of this project', 409, 'ALREADY_MEMBER');
    }

    project.members.push(memberUser._id);
    await project.save();
    await project.populate('owner', 'name email role');
    await project.populate('members', 'name email role');

    res.status(200).json({ project: serializeProject(project) });
  } catch (err) {
    next(err);
  }
}

export async function removeProjectMember(req, res, next) {
  try {
    const { id, memberId } = req.params;
    if (!isValidObjectId(id) || !isValidObjectId(memberId)) {
      throw new AppError('Invalid project or member identifier', 400, 'INVALID_ID');
    }

    const project = await Project.findById(id);
    if (!project) {
      throw new AppError('Project not found', 404, 'PROJECT_NOT_FOUND');
    }
    if (project.owner.toString() !== req.user.id) {
      throw new AppError('Only the project owner can remove team members', 403, 'FORBIDDEN');
    }
    if (project.owner.toString() === memberId) {
      throw new AppError('Project owner cannot be removed from the project', 400, 'CANNOT_REMOVE_OWNER');
    }

    const beforeCount = project.members.length;
    project.members = project.members.filter((m) => m.toString() !== memberId);
    if (project.members.length === beforeCount) {
      throw new AppError('Member not found in this project', 404, 'MEMBER_NOT_FOUND');
    }

    await project.save();
    await Issue.updateMany({ project: project._id, assignee: memberId }, { $set: { assignee: null } });

    await project.populate('owner', 'name email role');
    await project.populate('members', 'name email role');

    res.status(200).json({ project: serializeProject(project) });
  } catch (err) {
    next(err);
  }
}

export async function bootstrapSampleWorkspace(req, res, next) {
  try {
    const existingCount = await Project.countDocuments({ members: req.user.id });
    if (existingCount > 0) {
      throw new AppError(
        'Workspace already has projects. Create new projects or issues directly.',
        409,
        'WORKSPACE_NOT_EMPTY'
      );
    }

    const [devProject, apiProject] = await Project.insertMany([
      {
        name: 'DevFlow Web Workspace',
        key: 'DEV',
        description: 'Frontend dashboard, Kanban board, and collaborative issue detail drawer.',
        repoUrl: 'https://github.com/frigga-devflow/devflow-web',
        owner: req.user.id,
        members: [req.user.id],
        issueCounter: 3,
      },
      {
        name: 'Cloud API Gateway',
        key: 'API',
        description: 'Authentication service, rate limiter, and MongoDB query pipeline.',
        repoUrl: 'https://github.com/frigga-devflow/cloud-api-gateway',
        owner: req.user.id,
        members: [req.user.id],
        issueCounter: 2,
      },
    ]);

    const now = Date.now();
    const fourHoursAgo = new Date(now - 4 * 3600000);
    const twoHoursAgo = new Date(now - 2 * 3600000);

    await Issue.insertMany([
      {
        project: apiProject._id,
        key: 'API-1',
        title: 'JWT refresh fails with 401 when clock skew exceeds 5s',
        description:
          'Edge nodes in eu-central-1 reject valid bearer tokens right after key rotation due to strict nbf check.',
        type: 'bug',
        priority: 'critical',
        severity: 'critical',
        status: 'in_progress',
        environment: 'production',
        stepsToReproduce:
          '1. Authenticate user against auth-node-02\n2. Forward JWT to gateway with +6s NTP drift\n3. Observe 401 INVALID_TOKEN',
        assignee: req.user.id,
        reporter: req.user.id,
        labels: ['auth', 'security', 'gateway'],
        activity: [
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'created',
            toValue: 'open',
            summary: 'Reported critical bug in production',
          },
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'assigned',
            toValue: req.user.name,
            summary: `Assigned to ${req.user.name}`,
          },
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'status_changed',
            fromValue: 'open',
            toValue: 'in_progress',
            summary: 'Changed status from Open to In Progress',
          },
        ],
        comments: [
          {
            author: req.user.id,
            authorName: req.user.name,
            body: 'Reproduced locally with simulated clock offset. Adding clockTolerance: 15 to jwt.verify.',
          },
        ],
      },
      {
        project: devProject._id,
        key: 'DEV-1',
        title: 'Kanban status filter resets search input on project switch',
        description:
          'Switching active project tabs clears the search query state even when matching issues exist.',
        type: 'bug',
        priority: 'high',
        severity: 'high',
        status: 'open',
        environment: 'staging',
        stepsToReproduce:
          '1. Type "JWT" in search bar\n2. Select another project in sidebar\n3. Search input resets unexpectedly',
        assignee: req.user.id,
        reporter: req.user.id,
        labels: ['react', 'ux'],
        activity: [
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'created',
            toValue: 'open',
            summary: 'Reported high severity bug in staging',
          },
        ],
      },
      {
        project: devProject._id,
        key: 'DEV-2',
        title: 'Add keyboard-accessible issue detail modal with Esc support',
        description:
          'Ensure issue editing and comment threads use native <dialog> top-layer focus management.',
        type: 'feature',
        priority: 'medium',
        severity: 'medium',
        status: 'in_review',
        environment: 'local',
        assignee: req.user.id,
        reporter: req.user.id,
        labels: ['accessibility', 'ui'],
        activity: [
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'created',
            toValue: 'open',
            summary: 'Created feature issue',
          },
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'status_changed',
            fromValue: 'open',
            toValue: 'in_review',
            summary: 'Moved status from Open to In Review',
          },
        ],
      },
      {
        project: apiProject._id,
        key: 'API-2',
        title: 'Escape regex characters in MongoDB issue search query',
        description:
          'Prevent RegExp syntax errors when developers search for strings containing brackets or dots like [ERR_502].',
        type: 'bug',
        priority: 'high',
        severity: 'high',
        status: 'resolved',
        environment: 'production',
        stepsToReproduce: '1. Search for "[502]" in the global filter\n2. API returned 500 Invalid regular expression',
        assignee: req.user.id,
        reporter: req.user.id,
        labels: ['mongodb', 'validation'],
        createdAt: fourHoursAgo,
        resolvedAt: twoHoursAgo,
        activity: [
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'created',
            toValue: 'open',
            summary: 'Reported bug in production',
            createdAt: fourHoursAgo,
          },
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'status_changed',
            fromValue: 'open',
            toValue: 'in_progress',
            summary: 'Changed status from Open to In Progress',
          },
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'status_changed',
            fromValue: 'in_progress',
            toValue: 'resolved',
            summary: 'Marked bug as Resolved after adding escapeRegex helper',
            createdAt: twoHoursAgo,
          },
        ],
      },
      {
        project: devProject._id,
        key: 'DEV-3',
        title: 'Write Vitest component tests for Bug Lifecycle workflow',
        description:
          'Cover bug creation, status transition buttons, and comment submission in Dashboard tests.',
        type: 'task',
        priority: 'medium',
        severity: 'low',
        status: 'resolved',
        environment: 'local',
        assignee: req.user.id,
        reporter: req.user.id,
        labels: ['testing', 'vitest'],
        createdAt: fourHoursAgo,
        resolvedAt: twoHoursAgo,
        activity: [
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'created',
            toValue: 'open',
            summary: 'Created task',
            createdAt: fourHoursAgo,
          },
          {
            actor: req.user.id,
            actorName: req.user.name,
            action: 'status_changed',
            fromValue: 'in_progress',
            toValue: 'resolved',
            summary: 'Marked task as Resolved',
            createdAt: twoHoursAgo,
          },
        ],
      },
    ]);

    res.status(201).json({ message: 'Sample projects and issues loaded' });
  } catch (err) {
    next(err);
  }
}
