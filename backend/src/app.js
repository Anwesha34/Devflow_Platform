import cors from 'cors';
import express from 'express';
import { getEnvConfig } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import issueRoutes from './routes/issueRoutes.js';
import projectRoutes from './routes/projectRoutes.js';

export function createApp() {
  const app = express();
  const { clientOrigin } = getEnvConfig();

  app.use(
    cors({
      origin: clientOrigin.split(',').map((origin) => origin.trim()),
      credentials: false,
    })
  );
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'devflow-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/issues', issueRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
