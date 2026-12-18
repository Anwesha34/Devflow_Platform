import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { getEnvConfig } from './config/env.js';

async function startServer() {
  const { port, mongoUri } = getEnvConfig();
  await connectDatabase(mongoUri);
  console.log(`Connected to MongoDB at ${mongoUri}`);

  const app = createApp();
  app.listen(port, () => {
    console.log(`DevFlow API listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DevFlow server:', err);
  process.exit(1);
});
