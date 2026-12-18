import mongoose from 'mongoose';
import {
  ISSUE_PRIORITIES,
  ISSUE_SEVERITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
} from '../models/Issue.js';
import { USER_ROLES } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PROJECT_KEY_REGEX = /^[A-Z][A-Z0-9]{1,5}$/;
const HTTP_URL_REGEX = /^https?:\/\/.+/i;

export const ALLOWED_STATUS_TRANSITIONS = {
  open: ['open', 'in_progress', 'in_review', 'resolved'],
  in_progress: ['in_progress', 'in_review', 'resolved', 'open'],
  in_review: ['in_review', 'resolved', 'in_progress', 'open'],
  resolved: ['resolved', 'open', 'in_progress'],
};

export function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function canTransitionStatus(currentStatus, nextStatus) {
  const allowed = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}

export function calculateResolutionHours(createdAt, resolvedAt) {
  if (!createdAt || !resolvedAt) return null;
  const diffMs = new Date(resolvedAt).getTime() - new Date(createdAt).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return null;
  return Math.round((diffMs / 3600000) * 10) / 10;
}

function throwIfErrors(errors) {
  if (errors.length > 0) {
    throw new AppError(errors[0].message, 400, 'VALIDATION_ERROR', errors);
  }
}

export function validateRegisterInput(body = {}) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const role = body.role ? String(body.role).trim() : 'developer';

  if (name.length < 2 || name.length > 80) {
    errors.push({ field: 'name', message: 'Name must be between 2 and 80 characters' });
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'Please provide a valid email address' });
  }
  if (password.length < 8 || password.length > 100) {
    errors.push({ field: 'password', message: 'Password must be at least 8 characters' });
  }
  if (!USER_ROLES.includes(role)) {
    errors.push({ field: 'role', message: `Role must be one of: ${USER_ROLES.join(', ')}` });
  }

  throwIfErrors(errors);
  return { name, email, password, role };
}

export function validateLoginInput(body = {}) {
  const errors = [];
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!EMAIL_REGEX.test(email)) {
    errors.push({ field: 'email', message: 'Please provide a valid email address' });
  }
  if (!password) {
    errors.push({ field: 'password', message: 'Password is required' });
  }

  throwIfErrors(errors);
  return { email, password };
}

export function validateProjectInput(body = {}, { partial = false } = {}) {
  const errors = [];
  const clean = {};

  if (!partial || body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 3 || name.length > 80) {
      errors.push({ field: 'name', message: 'Project name must be between 3 and 80 characters' });
    } else {
      clean.name = name;
    }
  }

  if (!partial || body.key !== undefined) {
    const key = typeof body.key === 'string' ? body.key.trim().toUpperCase() : '';
    if (!PROJECT_KEY_REGEX.test(key)) {
      errors.push({
        field: 'key',
        message: 'Project key must be 2–6 uppercase letters/numbers starting with a letter (e.g. DEV)',
      });
    } else {
      clean.key = key;
    }
  }

  if (body.description !== undefined) {
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (description.length > 500) {
      errors.push({ field: 'description', message: 'Description cannot exceed 500 characters' });
    } else {
      clean.description = description;
    }
  }

  if (body.repoUrl !== undefined) {
    const repoUrl = typeof body.repoUrl === 'string' ? body.repoUrl.trim() : '';
    if (repoUrl && !HTTP_URL_REGEX.test(repoUrl)) {
      errors.push({ field: 'repoUrl', message: 'Repository URL must start with http:// or https://' });
    } else {
      clean.repoUrl = repoUrl;
    }
  }

  throwIfErrors(errors);
  return clean;
}

export function validateIssueInput(body = {}, { partial = false } = {}) {
  const errors = [];
  const clean = {};

  if (!partial || body.projectId !== undefined) {
    if (!partial && !isValidObjectId(body.projectId)) {
      errors.push({ field: 'projectId', message: 'Valid projectId is required' });
    } else if (body.projectId !== undefined) {
      if (!isValidObjectId(body.projectId)) {
        errors.push({ field: 'projectId', message: 'Invalid projectId' });
      } else {
        clean.project = body.projectId;
      }
    }
  }

  if (!partial || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 4 || title.length > 140) {
      errors.push({ field: 'title', message: 'Title must be between 4 and 140 characters' });
    } else {
      clean.title = title;
    }
  }

  if (!partial || body.description !== undefined) {
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (description.length < 5 || description.length > 3000) {
      errors.push({ field: 'description', message: 'Description must be between 5 and 3000 characters' });
    } else {
      clean.description = description;
    }
  }

  if (!partial || body.type !== undefined) {
    const type = body.type || 'task';
    if (!ISSUE_TYPES.includes(type)) {
      errors.push({ field: 'type', message: `Type must be one of: ${ISSUE_TYPES.join(', ')}` });
    } else {
      clean.type = type;
    }
  }

  if (!partial || body.priority !== undefined) {
    const priority = body.priority || 'medium';
    if (!ISSUE_PRIORITIES.includes(priority)) {
      errors.push({ field: 'priority', message: `Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}` });
    } else {
      clean.priority = priority;
    }
  }

  if (body.severity !== undefined) {
    if (!ISSUE_SEVERITIES.includes(body.severity)) {
      errors.push({ field: 'severity', message: `Severity must be one of: ${ISSUE_SEVERITIES.join(', ')}` });
    } else {
      clean.severity = body.severity;
    }
  } else if (!partial) {
    clean.severity = clean.priority || 'medium';
  }

  if (body.status !== undefined) {
    if (!ISSUE_STATUSES.includes(body.status)) {
      errors.push({ field: 'status', message: `Status must be one of: ${ISSUE_STATUSES.join(', ')}` });
    } else {
      clean.status = body.status;
    }
  }

  if (body.environment !== undefined) {
    const env = typeof body.environment === 'string' ? body.environment.trim() : '';
    if (!['production', 'staging', 'local', ''].includes(env)) {
      errors.push({ field: 'environment', message: 'Environment must be production, staging, or local' });
    } else {
      clean.environment = env;
    }
  }

  if (body.stepsToReproduce !== undefined) {
    const steps = typeof body.stepsToReproduce === 'string' ? body.stepsToReproduce.trim() : '';
    if (steps.length > 2000) {
      errors.push({ field: 'stepsToReproduce', message: 'Steps to reproduce cannot exceed 2000 characters' });
    } else {
      clean.stepsToReproduce = steps;
    }
  }

  if (body.assigneeId !== undefined) {
    if (body.assigneeId === null || body.assigneeId === '') {
      clean.assignee = null;
    } else if (!isValidObjectId(body.assigneeId)) {
      errors.push({ field: 'assigneeId', message: 'Invalid assigneeId' });
    } else {
      clean.assignee = body.assigneeId;
    }
  }

  if (body.labels !== undefined) {
    const raw = Array.isArray(body.labels)
      ? body.labels
      : typeof body.labels === 'string'
        ? body.labels.split(',')
        : [];
    clean.labels = [...new Set(raw.map((l) => String(l).trim()).filter(Boolean))].slice(0, 8);
  }

  if (body.dueDate !== undefined) {
    if (body.dueDate === null || body.dueDate === '') {
      clean.dueDate = null;
    } else {
      const parsed = new Date(body.dueDate);
      if (Number.isNaN(parsed.getTime())) {
        errors.push({ field: 'dueDate', message: 'Due date must be a valid date' });
      } else {
        clean.dueDate = parsed;
      }
    }
  }

  throwIfErrors(errors);
  return clean;
}

export function validateCommentInput(body = {}) {
  const text = typeof body.body === 'string' ? body.body.trim() : '';
  if (text.length < 1 || text.length > 1500) {
    throw new AppError('Comment must be between 1 and 1500 characters', 400, 'VALIDATION_ERROR', [
      { field: 'body', message: 'Comment must be between 1 and 1500 characters' },
    ]);
  }
  return { body: text };
}
