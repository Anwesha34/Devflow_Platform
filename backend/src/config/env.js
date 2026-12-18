import dotenv from 'dotenv';

dotenv.config();

export function getEnvConfig() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const jwtSecret =
    process.env.JWT_SECRET || (nodeEnv === 'test' ? 'devflow-test-jwt-secret-key-32-chars!!' : '');

  if (!jwtSecret) {
    if (nodeEnv === 'production') {
      throw new Error('JWT_SECRET environment variable is required in production.');
    }
    console.warn('Warning: JWT_SECRET not set in .env; using local development fallback secret.');
  }

  return {
    nodeEnv,
    port: Number(process.env.PORT) || 5000,
    mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/devflow',
    jwtSecret: jwtSecret || 'devflow-local-dev-jwt-secret-change-in-env',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  };
}
