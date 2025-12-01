import { PrismaUserRepository } from '../infra/PrismaUserRepository';
import { PrismaTodoRepository } from '../infra/PrismaTodoRepository';
import { SimpleScheduler } from '../infra/SimpleScheduler';
import { TodoService } from '../core/TodoService';
import { ExpressHttpServer } from '../infra/ExpressHttpServer';

async function bootstrap() {
  // Wire up dependencies with Prisma repositories
  const userRepo = new PrismaUserRepository();
  const todoRepo = new PrismaTodoRepository();
  const scheduler = new SimpleScheduler();
  const todoService = new TodoService(todoRepo, userRepo);

  // Setup HTTP server
  const httpServer = new ExpressHttpServer(todoService, userRepo);

  // Schedule reminder processing every 60 seconds
  scheduler.scheduleRecurring('reminder-check', 60000, async () => {
    await todoService.processReminders();
  });

  // Start HTTP server
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  await httpServer.listen(port);

  console.log('Todo Reminder Service - Bootstrap Complete');
  console.log('Repositories and services initialized.');
  console.log(`HTTP server listening on port ${port}`);
  console.log('Reminder processing scheduled to run every 60 seconds');

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully...');
    scheduler.stop('reminder-check');
    await httpServer.close();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('SIGINT received, shutting down gracefully...');
    scheduler.stop('reminder-check');
    await httpServer.close();
    process.exit(0);
  });
}

bootstrap().catch(console.error);
