import {
  calculateResolutionHours,
  canTransitionStatus,
  escapeRegex,
  isValidObjectId,
  validateCommentInput,
  validateIssueInput,
} from '../middleware/validate.js';
import {
  ISSUE_PRIORITIES,
  ISSUE_SEVERITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  Issue,
} from '../models/Issue.js';
import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';

const STATUS_LABELS = {
  open: 'Open',
  in_progress: 'In Progress',
  in_review: 'In Review',
  resolved: 'Resolved',
};

function serializeIssue(doc) {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    ...obj,
    id: obj._id.toString(),
    resolutionHours: calculateResolutionHours(obj.createdAt, obj.resolvedAt),
  };
}

async function getAccessibleProjectIds(userId) {
  const projects = await Project.find({ members: userId }).select('_id name key');
  return projects;
}

async function assertProjectMember(projectId, userId) {
  const project = await Project.findOne({ _id: projectId, members: userId }).populate(
    'members',
    'name email'
  );
  if (!project) {
    throw new AppError('Project not found or access denied', 404, 'PROJECT_NOT_FOUND');
  }
  return project;
}

function populateIssueQuery(query) {
  return query
    .populate('project', 'name key owner members')
    .populate('assignee', 'name email role')
    .populate('reporter', 'name email role');
}

export async function getIssueAnalytics(req, res, next) {
  try {
    const projects = await getAccessibleProjectIds(req.user.id);
    const projectIds = projects.map((p) => p._id);

    const issues = await Issue.find({ project: { $in: projectIds } }).select(
      'project type priority severity status createdAt resolvedAt'
    );

    const analytics = {
      total: issues.length,
      open: 0,
      in_progress: 0,
      in_review: 0,
      resolved: 0,
      bugsTotal: 0,
      bugsOpen: 0,
      bugsResolved: 0,
      tasksTotal: 0,
      criticalCount: 0,
      highCount: 0,
      resolutionRatePercent: 0,
      avgResolutionHours: null,
      byProject: [],
    };

    const projectStats = new Map(
      projects.map((p) => [
        p._id.toString(),
        { projectId: p._id.toString(), name: p.name, key: p.key, total: 0, open: 0, resolved: 0 },
      ])
    );

    const durations = [];

    for (const issue of issues) {
      analytics[issue.status] += 1;

      if (issue.type === 'bug') {
        analytics.bugsTotal += 1;
        if (issue.status === 'resolved') analytics.bugsResolved += 1;
        else analytics.bugsOpen += 1;
      } else {
        analytics.tasksTotal += 1;
      }

      if (issue.status !== 'resolved') {
        if (issue.priority === 'critical' || issue.severity === 'critical') {
          analytics.criticalCount += 1;
        } else if (issue.priority === 'high' || issue.severity === 'high') {
          analytics.highCount += 1;
        }
      }

      if (issue.status === 'resolved' && issue.resolvedAt) {
        const hrs = calculateResolutionHours(issue.createdAt, issue.resolvedAt);
        if (hrs !== null) durations.push(hrs);
      }

      const pStat = projectStats.get(issue.project.toString());
      if (pStat) {
        pStat.total += 1;
        if (issue.status === 'resolved') pStat.resolved += 1;
        else pStat.open += 1;
      }
    }

    if (analytics.total > 0) {
      analytics.resolutionRatePercent = Math.round((analytics.resolved / analytics.total) * 100);
    }
    if (durations.length > 0) {
      const sum = durations.reduce((acc, val) => acc + val, 0);
      analytics.avgResolutionHours = Math.round((sum / durations.length) * 10) / 10;
    }

    analytics.byProject = Array.from(projectStats.values());
    res.status(200).json({ analytics });
  } catch (err) {
    next(err);
  }
}

export async function listIssues(req, res, next) {
  try {
    const {
      projectId,
      status,
      priority,
      severity,
      type,
      assigneeId,
      search,
      page = '1',
      limit = '50',
    } = req.query;

    const projects = await getAccessibleProjectIds(req.user.id);
    const accessibleIds = projects.map((p) => p._id.toString());

    const filter = { project: { $in: accessibleIds } };

    if (projectId) {
      if (!isValidObjectId(projectId)) {
        throw new AppError('Invalid projectId filter', 400, 'INVALID_QUERY');
      }
      if (!accessibleIds.includes(projectId)) {
        throw new AppError('Project not found or access denied', 404, 'PROJECT_NOT_FOUND');
      }
      filter.project = projectId;
    }

    if (status) {
      if (!ISSUE_STATUSES.includes(status)) {
        throw new AppError('Invalid status filter', 400, 'INVALID_QUERY');
      }
      filter.status = status;
    }

    if (priority) {
      if (!ISSUE_PRIORITIES.includes(priority)) {
        throw new AppError('Invalid priority filter', 400, 'INVALID_QUERY');
      }
      filter.priority = priority;
    }

    if (severity) {
      if (!ISSUE_SEVERITIES.includes(severity)) {
        throw new AppError('Invalid severity filter', 400, 'INVALID_QUERY');
      }
      filter.severity = severity;
    }

    if (type) {
      if (!ISSUE_TYPES.includes(type)) {
        throw new AppError('Invalid issue type filter', 400, 'INVALID_QUERY');
      }
      filter.type = type;
    }

    if (assigneeId) {
      if (assigneeId === 'unassigned') {
        filter.assignee = null;
      } else if (!isValidObjectId(assigneeId)) {
        throw new AppError('Invalid assigneeId filter', 400, 'INVALID_QUERY');
      } else {
        filter.assignee = assigneeId;
      }
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { key: regex },
        { title: regex },
        { description: regex },
        { labels: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [docs, total] = await Promise.all([
      populateIssueQuery(Issue.find(filter)).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Issue.countDocuments(filter),
    ]);

    res.status(200).json({
      issues: docs.map(serializeIssue),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getIssueById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid issue identifier', 400, 'INVALID_ID');
    }

    const issue = await populateIssueQuery(Issue.findById(id));
    if (!issue) {
      throw new AppError('Issue not found', 404, 'ISSUE_NOT_FOUND');
    }

    await assertProjectMember(issue.project._id.toString(), req.user.id);
    res.status(200).json({ issue: serializeIssue(issue) });
  } catch (err) {
    next(err);
  }
}

export async function createIssue(req, res, next) {
  try {
    const clean = validateIssueInput(req.body);
    const project = await assertProjectMember(clean.project, req.user.id);

    let assigneeName = null;
    if (clean.assignee) {
      const member = project.members.find((m) => m._id.toString() === clean.assignee);
      if (!member) {
        throw new AppError('Assignee must be a member of the selected project', 400, 'INVALID_ASSIGNEE');
      }
      assigneeName = member.name;
    }

    const updatedProject = await Project.findByIdAndUpdate(
      project._id,
      { $inc: { issueCounter: 1 } },
      { new: true }
    );
    const issueKey = `${updatedProject.key}-${updatedProject.issueCounter}`;
    const initialStatus = clean.status || 'open';

    const activity = [
      {
        actor: req.user.id,
        actorName: req.user.name,
        action: 'created',
        toValue: initialStatus,
        summary:
          clean.type === 'bug'
            ? `Reported ${clean.severity} severity bug (${issueKey})`
            : `Created ${clean.type} (${issueKey})`,
      },
    ];

    if (assigneeName) {
      activity.push({
        actor: req.user.id,
        actorName: req.user.name,
        action: 'assigned',
        toValue: assigneeName,
        summary: `Assigned to ${assigneeName}`,
      });
    }

    const created = await Issue.create({
      ...clean,
      key: issueKey,
      status: initialStatus,
      resolvedAt: initialStatus === 'resolved' ? new Date() : null,
      reporter: req.user.id,
      activity,
    });

    const populated = await populateIssueQuery(Issue.findById(created._id));
    res.status(201).json({ issue: serializeIssue(populated) });
  } catch (err) {
    next(err);
  }
}

export async function updateIssue(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid issue identifier', 400, 'INVALID_ID');
    }

    const issue = await Issue.findById(id);
    if (!issue) {
      throw new AppError('Issue not found', 404, 'ISSUE_NOT_FOUND');
    }

    const project = await assertProjectMember(issue.project.toString(), req.user.id);
    const clean = validateIssueInput(req.body, { partial: true });

    if (clean.project && clean.project !== issue.project.toString()) {
      throw new AppError('Moving an issue to another project is not supported', 400, 'INVALID_PROJECT_CHANGE');
    }

    if (clean.status !== undefined && clean.status !== issue.status) {
      if (!canTransitionStatus(issue.status, clean.status)) {
        throw new AppError(
          `Cannot transition issue directly from "${STATUS_LABELS[issue.status]}" to "${STATUS_LABELS[clean.status]}". Reopen to Open or In Progress first.`,
          400,
          'INVALID_STATUS_TRANSITION'
        );
      }

      if (clean.status === 'resolved') {
        issue.resolvedAt = new Date();
      } else if (issue.status === 'resolved') {
        issue.resolvedAt = null;
      }

      issue.activity.push({
        actor: req.user.id,
        actorName: req.user.name,
        action: 'status_changed',
        fromValue: issue.status,
        toValue: clean.status,
        summary: `Changed status from ${STATUS_LABELS[issue.status]} to ${STATUS_LABELS[clean.status]}`,
      });
    }

    if (clean.priority !== undefined && clean.priority !== issue.priority) {
      issue.activity.push({
        actor: req.user.id,
        actorName: req.user.name,
        action: 'priority_changed',
        fromValue: issue.priority,
        toValue: clean.priority,
        summary: `Changed priority from ${issue.priority} to ${clean.priority}`,
      });
    }

    if (clean.severity !== undefined && clean.severity !== issue.severity) {
      issue.activity.push({
        actor: req.user.id,
        actorName: req.user.name,
        action: 'severity_changed',
        fromValue: issue.severity,
        toValue: clean.severity,
        summary: `Changed severity from ${issue.severity} to ${clean.severity}`,
      });
    }

    if (clean.assignee !== undefined) {
      const prevId = issue.assignee ? issue.assignee.toString() : null;
      const nextId = clean.assignee;
      if (prevId !== nextId) {
        let nextName = 'Unassigned';
        if (nextId) {
          const member = project.members.find((m) => m._id.toString() === nextId);
          if (!member) {
            throw new AppError('Assignee must be a member of the project', 400, 'INVALID_ASSIGNEE');
          }
          nextName = member.name;
        }
        issue.activity.push({
          actor: req.user.id,
          actorName: req.user.name,
          action: 'assigned',
          fromValue: prevId || 'unassigned',
          toValue: nextName,
          summary: nextId ? `Assigned to ${nextName}` : 'Unassigned issue',
        });
      }
    }

    Object.assign(issue, clean);
    await issue.save();

    const populated = await populateIssueQuery(Issue.findById(issue._id));
    res.status(200).json({ issue: serializeIssue(populated) });
  } catch (err) {
    next(err);
  }
}

export async function deleteIssue(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid issue identifier', 400, 'INVALID_ID');
    }

    const issue = await Issue.findById(id);
    if (!issue) {
      throw new AppError('Issue not found', 404, 'ISSUE_NOT_FOUND');
    }

    await assertProjectMember(issue.project.toString(), req.user.id);
    await Issue.deleteOne({ _id: issue._id });

    res.status(200).json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
}

export async function addIssueComment(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      throw new AppError('Invalid issue identifier', 400, 'INVALID_ID');
    }

    const issue = await Issue.findById(id);
    if (!issue) {
      throw new AppError('Issue not found', 404, 'ISSUE_NOT_FOUND');
    }

    await assertProjectMember(issue.project.toString(), req.user.id);
    const { body } = validateCommentInput(req.body);

    issue.comments.push({
      author: req.user.id,
      authorName: req.user.name,
      body,
    });
    issue.activity.push({
      actor: req.user.id,
      actorName: req.user.name,
      action: 'commented',
      summary: 'Added a comment',
    });

    await issue.save();
    const populated = await populateIssueQuery(Issue.findById(issue._id));
    res.status(201).json({ issue: serializeIssue(populated) });
  } catch (err) {
    next(err);
  }
}

export async function deleteIssueComment(req, res, next) {
  try {
    const { id, commentId } = req.params;
    if (!isValidObjectId(id) || !isValidObjectId(commentId)) {
      throw new AppError('Invalid issue or comment identifier', 400, 'INVALID_ID');
    }

    const issue = await Issue.findById(id);
    if (!issue) {
      throw new AppError('Issue not found', 404, 'ISSUE_NOT_FOUND');
    }

    const project = await assertProjectMember(issue.project.toString(), req.user.id);
    const comment = issue.comments.id(commentId);
    if (!comment) {
      throw new AppError('Comment not found', 404, 'COMMENT_NOT_FOUND');
    }

    const isAuthor = comment.author.toString() === req.user.id;
    const isOwner = project.owner.toString() === req.user.id;
    if (!isAuthor && !isOwner) {
      throw new AppError('Only the comment author or project owner can delete this comment', 403, 'FORBIDDEN');
    }

    comment.deleteOne();
    await issue.save();

    const populated = await populateIssueQuery(Issue.findById(issue._id));
    res.status(200).json({ issue: serializeIssue(populated) });
  } catch (err) {
    next(err);
  }
}
