import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Issue } from '../src/models/Issue.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';

const TEST_MONGO_URI =
  process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/devflow_test_suite';

const app = createApp();

before(async () => {
  process.env.NODE_ENV = 'test';
  await connectDatabase(TEST_MONGO_URI);
});

beforeEach(async () => {
  await Promise.all([
    Issue.deleteMany({}),
    Project.deleteMany({}),
    User.deleteMany({}),
  ]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await disconnectDatabase();
});

async function registerUser(overrides = {}) {
  const payload = {
    name: 'Annasha Das',
    email: `annasha-${Date.now()}-${Math.random().toString(16).slice(2)}@devflow.test`,
    password: 'Password123!',
    role: 'tech_lead',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  assert.equal(res.status, 201);
  return { token: res.body.token, user: res.body.user };
}

test('GET /api/health returns service status and rejects unauthenticated protected requests', async () => {
  const health = await request(app).get('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.status, 'ok');

  const unauth = await request(app).get('/api/projects');
  assert.equal(unauth.status, 401);
  assert.equal(unauth.body.error.code, 'UNAUTHORIZED');
});

test('Auth register prevents duplicate email and login validates password', async () => {
  const email = 'duplicate@devflow.test';
  await registerUser({ email, password: 'Password123!' });

  const dup = await request(app).post('/api/auth/register').send({
    name: 'Second User',
    email,
    password: 'Password123!',
  });
  assert.equal(dup.status, 409);
  assert.equal(dup.body.error.code, 'EMAIL_IN_USE');

  const badLogin = await request(app).post('/api/auth/login').send({
    email,
    password: 'WrongPassword!',
  });
  assert.equal(badLogin.status, 401);

  const goodLogin = await request(app).post('/api/auth/login').send({
    email,
    password: 'Password123!',
  });
  assert.equal(goodLogin.status, 200);
  assert.ok(goodLogin.body.token);
});

test('Full Bug Lifecycle workflow: report -> assign teammate -> in_progress -> resolved -> activity & comments', async () => {
  const lead = await registerUser({ name: 'Annasha Lead', email: 'lead@devflow.test' });
  const dev = await registerUser({ name: 'Arjun Dev', email: 'arjun@devflow.test', role: 'developer' });
  const outsider = await registerUser({ name: 'Outsider', email: 'outsider@devflow.test' });

  // 1. Create project
  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${lead.token}`)
    .send({
      name: 'Cloud Gateway',
      key: 'GW',
      description: 'API routing and auth edge gateway',
    });
  assert.equal(projRes.status, 201);
  const projectId = projRes.body.project.id;

  // 2. Invite teammate
  const memberRes = await request(app)
    .post(`/api/projects/${projectId}/members`)
    .set('Authorization', `Bearer ${lead.token}`)
    .send({ email: 'arjun@devflow.test' });
  assert.equal(memberRes.status, 200);
  assert.equal(memberRes.body.project.members.length, 2);

  // 3. Report a critical bug
  const bugRes = await request(app)
    .post('/api/issues')
    .set('Authorization', `Bearer ${lead.token}`)
    .send({
      projectId,
      title: 'Gateway returns 502 on keepalive timeout',
      description: 'Upstream connection closes silently under concurrent load.',
      type: 'bug',
      priority: 'critical',
      severity: 'critical',
      environment: 'production',
      stepsToReproduce: '1. Send 50 concurrent POST requests\n2. Observe 502 response',
      labels: ['gateway', '502'],
    });
  assert.equal(bugRes.status, 201);
  const issueId = bugRes.body.issue.id;
  assert.equal(bugRes.body.issue.key, 'GW-1');
  assert.equal(bugRes.body.issue.status, 'open');

  // 4. Outsider cannot access project issue (authorization check)
  const forbiddenRes = await request(app)
    .get(`/api/issues/${issueId}`)
    .set('Authorization', `Bearer ${outsider.token}`);
  assert.equal(forbiddenRes.status, 404);

  // 5. Lead assigns bug to teammate
  const assignRes = await request(app)
    .patch(`/api/issues/${issueId}`)
    .set('Authorization', `Bearer ${lead.token}`)
    .send({ assigneeId: dev.user.id });
  assert.equal(assignRes.status, 200);
  assert.equal(assignRes.body.issue.assignee.email, 'arjun@devflow.test');

  // 6. Teammate moves bug to In Progress and adds comment
  const progressRes = await request(app)
    .patch(`/api/issues/${issueId}`)
    .set('Authorization', `Bearer ${dev.token}`)
    .send({ status: 'in_progress' });
  assert.equal(progressRes.status, 200);
  assert.equal(progressRes.body.issue.status, 'in_progress');

  const commentRes = await request(app)
    .post(`/api/issues/${issueId}/comments`)
    .set('Authorization', `Bearer ${dev.token}`)
    .send({ body: 'Increased upstream keepalive_timeout to 65s in staging.' });
  assert.equal(commentRes.status, 201);
  assert.equal(commentRes.body.issue.comments.length, 1);

  // 7. Teammate marks bug Resolved and resolvedAt is recorded
  const resolveRes = await request(app)
    .patch(`/api/issues/${issueId}`)
    .set('Authorization', `Bearer ${dev.token}`)
    .send({ status: 'resolved' });
  assert.equal(resolveRes.status, 200);
  assert.equal(resolveRes.body.issue.status, 'resolved');
  assert.ok(resolveRes.body.issue.resolvedAt);

  // Activity timeline should record: created, assigned, status->in_progress, comment, status->resolved
  const actions = resolveRes.body.issue.activity.map((a) => a.action);
  assert.deepEqual(actions, [
    'created',
    'assigned',
    'status_changed',
    'commented',
    'status_changed',
  ]);

  // 8. Invalid transition directly from resolved -> in_review is rejected
  const invalidTransition = await request(app)
    .patch(`/api/issues/${issueId}`)
    .set('Authorization', `Bearer ${dev.token}`)
    .send({ status: 'in_review' });
  assert.equal(invalidTransition.status, 400);
  assert.equal(invalidTransition.body.error.code, 'INVALID_STATUS_TRANSITION');

  // 9. Analytics reflects resolved bug
  const analyticsRes = await request(app)
    .get('/api/issues/analytics')
    .set('Authorization', `Bearer ${lead.token}`);
  assert.equal(analyticsRes.status, 200);
  assert.equal(analyticsRes.body.analytics.bugsTotal, 1);
  assert.equal(analyticsRes.body.analytics.bugsResolved, 1);
  assert.equal(analyticsRes.body.analytics.resolutionRatePercent, 100);
});

test('Search and filtering works safely with special regex characters', async () => {
  const user = await registerUser();
  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${user.token}`)
    .send({ name: 'Platform API', key: 'PLT' });
  const projectId = projRes.body.project.id;

  await request(app)
    .post('/api/issues')
    .set('Authorization', `Bearer ${user.token}`)
    .send({
      projectId,
      title: 'Handle [ERR_502] from proxy',
      description: 'Gracefully handle proxy errors with brackets.',
      type: 'bug',
      priority: 'high',
    });

  const searchRes = await request(app)
    .get('/api/issues?search=[ERR_502]&type=bug&priority=high')
    .set('Authorization', `Bearer ${user.token}`);

  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.body.issues.length, 1);
  assert.equal(searchRes.body.issues[0].key, 'PLT-1');
});
