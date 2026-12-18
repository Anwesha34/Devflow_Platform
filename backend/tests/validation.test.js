import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateResolutionHours,
  canTransitionStatus,
  escapeRegex,
  validateIssueInput,
  validateProjectInput,
  validateRegisterInput,
} from '../src/middleware/validate.js';
import { AppError } from '../src/utils/AppError.js';

test('validateRegisterInput normalizes email and rejects weak passwords', () => {
  const valid = validateRegisterInput({
    name: '  Annasha Das ',
    email: '  Annasha@Example.COM ',
    password: 'StrongPassword123',
    role: 'tech_lead',
  });

  assert.equal(valid.name, 'Annasha Das');
  assert.equal(valid.email, 'annasha@example.com');
  assert.equal(valid.role, 'tech_lead');

  assert.throws(
    () =>
      validateRegisterInput({
        name: 'Annasha',
        email: 'bad-email',
        password: '123',
      }),
    (err) => err instanceof AppError && err.statusCode === 400 && err.details.length >= 2
  );
});

test('validateProjectInput uppercases project key and validates repo URL', () => {
  const valid = validateProjectInput({
    name: 'DevFlow API',
    key: 'dev',
    repoUrl: 'https://github.com/example/devflow',
  });

  assert.equal(valid.key, 'DEV');
  assert.throws(
    () => validateProjectInput({ name: 'DevFlow', key: '1ABC', repoUrl: 'ftp://bad-url' }),
    (err) => err instanceof AppError && err.statusCode === 400
  );
});

test('validateIssueInput deduplicates labels and sets default severity from priority', () => {
  const valid = validateIssueInput({
    projectId: '65f1a2b3c4d5e6f7a8b9c0d1',
    title: 'Fix OAuth redirect loop',
    description: 'Callback endpoint redirects infinitely when cookie is missing.',
    type: 'bug',
    priority: 'critical',
    labels: ['auth', 'auth', ' security '],
  });

  assert.equal(valid.severity, 'critical');
  assert.deepEqual(valid.labels, ['auth', 'security']);
});

test('canTransitionStatus enforces Bug Lifecycle state machine', () => {
  assert.equal(canTransitionStatus('open', 'in_progress'), true);
  assert.equal(canTransitionStatus('in_progress', 'resolved'), true);
  assert.equal(canTransitionStatus('resolved', 'open'), true);
  assert.equal(canTransitionStatus('resolved', 'in_review'), false);
});

test('escapeRegex escapes special regex characters safely', () => {
  assert.equal(escapeRegex('[ERR_502].*?'), '\\[ERR_502\\]\\.\\*\\?');
});

test('calculateResolutionHours computes accurate rounded hours', () => {
  const start = new Date('2026-12-18T10:00:00Z');
  const end = new Date('2026-12-18T12:30:00Z');
  assert.equal(calculateResolutionHours(start, end), 2.5);
  assert.equal(calculateResolutionHours(start, null), null);
});
