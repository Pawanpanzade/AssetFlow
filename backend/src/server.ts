import app from './app';
import { connectDB } from './config/db';
import { env } from './config/env';
import { logger } from './config/logger';
import { disconnectDB } from './config/db';
import { processEmailOutbox } from './services/email.service';
import { processOverdueBorrowings } from './services/borrowing.service';
import { withWorkerLease } from './services/worker.service';

async function bootstrap(): Promise<void> {
  await connectDB();

  const server = app.listen(env.port, () => {
    logger.info(`AssetFlow backend listening on port ${env.port} [${env.nodeEnv}]`);
  });
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      logger.error(
        `Port ${env.port} is already in use. Stop the existing AssetFlow backend or use a different PORT before starting another instance.`,
      );
    } else {
      logger.error('Backend server error', { error: error.message });
    }
    void disconnectDB().finally(() => process.exit(1));
  });
  const emailWorker = setInterval(() => {
    void withWorkerLease('email-outbox', processEmailOutbox);
  }, 60_000);
  const overdueWorker = setInterval(() => {
    void withWorkerLease('overdue-borrowings', processOverdueBorrowings);
  }, 60_000);

  const shutdown = (signal: string) => {
    logger.info(`${signal} received. Shutting down gracefully.`);
    clearInterval(emailWorker);
    clearInterval(overdueWorker);
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error('Failed to start server', { error: err instanceof Error ? err.message : err });
  process.exit(1);
});
