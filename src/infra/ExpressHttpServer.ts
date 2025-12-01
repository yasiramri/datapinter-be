import express, { Express, Request, Response } from 'express';
import { IHttpServer, RouteHandler } from './HttpServerShell';
import { TodoService } from '../core/TodoService';
import { IUserRepository } from '../core/IUserRepository';

export class ExpressHttpServer implements IHttpServer {
  private app: Express;
  private server: any;
  private todoService: TodoService;
  private userRepo: IUserRepository;

  constructor(todoService: TodoService, userRepo: IUserRepository) {
    this.app = express();
    this.todoService = todoService;
    this.userRepo = userRepo;
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    this.app.use(express.json());
  }

  private setupRoutes(): void {
    // POST /users - Create a new user
    this.app.post('/users', async (req: Request, res: Response) => {
      try {
        const { email, name } = req.body;

        if (!email || typeof email !== 'string' || email.trim().length === 0) {
          return res.status(400).json({
            error: 'Email is required and must be a non-empty string',
          });
        }

        if (!name || typeof name !== 'string' || name.trim().length === 0) {
          return res
            .status(400)
            .json({ error: 'Name is required and must be a non-empty string' });
        }

        const user = await this.userRepo.create({
          email: email.trim(),
          name: name.trim(),
        });

        return res.status(201).json(user);
      } catch (error: any) {
        if (error.message && error.message.includes('Unique constraint')) {
          return res
            .status(409)
            .json({ error: 'User with this email already exists' });
        }
        console.error('Error creating user:', error);
        return res.status(500).json({ error: 'Internal server error' });
      }
    });

    // POST /todos - Create a new todo
    this.app.post('/todos', async (req: Request, res: Response) => {
      try {
        const { userId, title, description, remindAt } = req.body;

        if (!userId || typeof userId !== 'string') {
          return res
            .status(400)
            .json({ error: 'userId is required and must be a string' });
        }

        const todo = await this.todoService.createTodo({
          userId,
          title,
          description,
          remindAt,
        });

        return res.status(201).json(todo);
      } catch (error: any) {
        if (error.message && error.message.includes('not found')) {
          return res.status(404).json({ error: error.message });
        }
        if (
          error.message &&
          error.message.includes('must be a non-empty string')
        ) {
          return res.status(400).json({ error: error.message });
        }
        console.error('Error creating todo:', error);
        return res.status(500).json({ error: 'Internal server error' });
      }
    });

    // GET /todos?userId=... - Get todos for a user
    this.app.get('/todos', async (req: Request, res: Response) => {
      try {
        const userId = req.query.userId as string;

        if (!userId) {
          return res
            .status(400)
            .json({ error: 'userId query parameter is required' });
        }

        const todos = await this.todoService.getTodosByUser(userId);
        return res.status(200).json(todos);
      } catch (error: any) {
        console.error('Error fetching todos:', error);
        return res.status(500).json({ error: 'Internal server error' });
      }
    });

    // PATCH /todos/:id/complete - Mark a todo as DONE
    this.app.patch(
      '/todos/:id/complete',
      async (req: Request, res: Response) => {
        try {
          const { id } = req.params;

          const todo = await this.todoService.completeTodo(id);
          return res.status(200).json(todo);
        } catch (error: any) {
          if (error.message && error.message.includes('not found')) {
            return res.status(404).json({ error: error.message });
          }
          console.error('Error completing todo:', error);
          return res.status(500).json({ error: 'Internal server error' });
        }
      }
    );
  }

  listen(port: number): Promise<void> {
    return new Promise((resolve) => {
      this.server = this.app.listen(port, () => {
        console.log(`HTTP server listening on port ${port}`);
        resolve();
      });
    });
  }

  registerRoute(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    path: string,
    handler: RouteHandler
  ): void {
    // This method is for compatibility with IHttpServer interface
    // Routes are already set up in setupRoutes()
    // If needed, we can add dynamic route registration here
    switch (method) {
      case 'GET':
        this.app.get(path, handler);
        break;
      case 'POST':
        this.app.post(path, handler);
        break;
      case 'PUT':
        this.app.put(path, handler);
        break;
      case 'PATCH':
        this.app.patch(path, handler);
        break;
      case 'DELETE':
        this.app.delete(path, handler);
        break;
    }
  }

  async close(): Promise<void> {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          console.log('HTTP server closed');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}
