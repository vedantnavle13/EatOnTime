const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const app = require('./app');
const connectDB = require('./config/db');
const logger = require('./utils/logger');
const fs = require('fs');

// ─── Ensure log and upload directories exist ──────────────────────────────────
['logs', 'uploads'].forEach((dir) => {
  const dirPath = path.join(__dirname, '..', dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
});

// ─── Handle uncaught synchronous exceptions ───────────────────────────────────
process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION! Shutting down...', err);
  logger.error(err.name, err.message);
  process.exit(1);
});

// ─── Connect to DB and start server ──────────────────────────────────────────
const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, () => {
    logger.info(`🚀 TableMint server running on port ${PORT} in ${process.env.NODE_ENV} mode`);
    logger.info(`📊 Health check: http://localhost:${PORT}/health`);
    logger.info(`🍽️  API base: http://localhost:${PORT}/api`);
  });

  // ─── Handle unhandled promise rejections ────────────────────────────────────
  process.on('unhandledRejection', (err) => {
    logger.error('UNHANDLED REJECTION! Shutting down...', err);
    server.close(() => {
      process.exit(1);
    });
  });

  // ─── Graceful shutdown on SIGTERM (e.g. from Docker/process manager) ────────
  process.on('SIGTERM', () => {
    logger.info('SIGTERM received. Shutting down gracefully...');
    server.close(() => {
      logger.info('Process terminated.');
    });
  });
};

startServer();
