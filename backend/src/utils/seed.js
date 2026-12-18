import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { getEnvConfig } from '../config/env.js';
import { Issue } from '../models/Issue.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';

async function seedDatabase() {
  const { mongoUri } = getEnvConfig();
  await connectDatabase(mongoUri);

  const leadEmail = 'annasha@devflow.dev';
  const teammateEmail = 'arjun@devflow.dev';

  let lead = await User.findOne({ email: leadEmail });
  if (!lead) {
    lead = await User.create({
      name: 'Annasha Das',
      email: leadEmail,
      passwordHash: await bcrypt.hash('DemoPass123!', 10),
      role: 'tech_lead',
    });
  }

  let teammate = await User.findOne({ email: teammateEmail });
  if (!teammate) {
    teammate = await User.create({
      name: 'Arjun Mehta',
      email: teammateEmail,
      passwordHash: await bcrypt.hash('DemoPass123!', 10),
      role: 'developer',
    });
  }

  const oldProjects = await Project.find({ owner: lead._id }).select('_id');
  const oldIds = oldProjects.map((p) => p._id);
  await Issue.deleteMany({ project: { $in: oldIds } });
  await Project.deleteMany({ _id: { $in: oldIds } });

  const project = await Project.create({
    name: 'DevFlow Core Platform',
    key: 'DEV',
    description: 'Core issue tracking, bug lifecycle workflow, and team collaboration API.',
    repoUrl: 'https://github.com/annasha/devflow-platform',
    owner: lead._id,
    members: [lead._id, teammate._id],
    issueCounter: 2,
  });

  await Issue.insertMany([
    {
      project: project._id,
      key: 'DEV-1',
      title: 'Fix race condition in concurrent issue key counter',
      description: 'Use atomic $inc on Project.issueCounter so parallel POST /api/issues calls never duplicate keys.',
      type: 'bug',
      priority: 'critical',
      severity: 'critical',
      status: 'in_progress',
      environment: 'production',
      stepsToReproduce: '1. Send two POST /api/issues requests simultaneously\n2. Observe duplicate key error',
      assignee: teammate._id,
      reporter: lead._id,
      labels: ['mongodb', 'concurrency'],
      activity: [
        {
          actor: lead._id,
          actorName: lead.name,
          action: 'created',
          toValue: 'open',
          summary: 'Reported critical bug (DEV-1)',
        },
        {
          actor: lead._id,
          actorName: lead.name,
          action: 'assigned',
          toValue: teammate.name,
          summary: `Assigned to ${teammate.name}`,
        },
        {
          actor: teammate._id,
          actorName: teammate.name,
          action: 'status_changed',
          fromValue: 'open',
          toValue: 'in_progress',
          summary: 'Changed status from Open to In Progress',
        },
      ],
      comments: [
        {
          author: teammate._id,
          authorName: teammate.name,
          body: 'Switching counter increment to findByIdAndUpdate with $inc.',
        },
      ],
    },
    {
      project: project._id,
      key: 'DEV-2',
      title: 'Add team member invite by email in Project Settings',
      description: 'Allow project owners to invite registered developers so issues can be assigned across the team.',
      type: 'feature',
      priority: 'high',
      severity: 'medium',
      status: 'resolved',
      environment: 'staging',
      assignee: lead._id,
      reporter: lead._id,
      labels: ['collaboration', 'api'],
      resolvedAt: new Date(),
      activity: [
        {
          actor: lead._id,
          actorName: lead.name,
          action: 'created',
          toValue: 'open',
          summary: 'Created feature (DEV-2)',
        },
        {
          actor: lead._id,
          actorName: lead.name,
          action: 'status_changed',
          fromValue: 'open',
          toValue: 'resolved',
          summary: 'Changed status from Open to Resolved',
        },
      ],
    },
  ]);

  console.log(`Seeded DevFlow demo users:\n  Lead: ${leadEmail} / DemoPass123!\n  Teammate: ${teammateEmail} / DemoPass123!`);
  await disconnectDatabase();
}

seedDatabase().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
