import { Todo } from '../domain/Todo';
import { ITodoRepository } from '../core/ITodoRepository';
import { prisma } from './prisma';

export class PrismaTodoRepository implements ITodoRepository {
  async create(
    todoData: Omit<Todo, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Todo> {
    const todo = await prisma.todo.create({
      data: {
        userId: todoData.userId,
        title: todoData.title,
        description: todoData.description,
        status: todoData.status,
        remindAt: todoData.remindAt,
      },
    });

    return {
      id: todo.id,
      userId: todo.userId,
      title: todo.title,
      description: todo.description || undefined,
      status: todo.status as Todo['status'],
      createdAt: todo.createdAt,
      updatedAt: todo.updatedAt,
      remindAt: todo.remindAt || undefined,
    };
  }

  async update(
    id: string,
    updates: Partial<Omit<Todo, 'id' | 'userId' | 'createdAt'>>
  ): Promise<Todo | null> {
    const todo = await prisma.todo.findUnique({ where: { id } });
    if (!todo) {
      return null;
    }

    const updated = await prisma.todo.update({
      where: { id },
      data: {
        title: updates.title,
        description: updates.description,
        status: updates.status,
        updatedAt: updates.updatedAt,
        remindAt: updates.remindAt,
      },
    });

    return {
      id: updated.id,
      userId: updated.userId,
      title: updated.title,
      description: updated.description || undefined,
      status: updated.status as Todo['status'],
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      remindAt: updated.remindAt || undefined,
    };
  }

  async findById(id: string): Promise<Todo | null> {
    const todo = await prisma.todo.findUnique({ where: { id } });
    if (!todo) {
      return null;
    }

    return {
      id: todo.id,
      userId: todo.userId,
      title: todo.title,
      description: todo.description || undefined,
      status: todo.status as Todo['status'],
      createdAt: todo.createdAt,
      updatedAt: todo.updatedAt,
      remindAt: todo.remindAt || undefined,
    };
  }

  async findByUserId(userId: string): Promise<Todo[]> {
    const todos = await prisma.todo.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return todos.map((todo) => ({
      id: todo.id,
      userId: todo.userId,
      title: todo.title,
      description: todo.description || undefined,
      status: todo.status as Todo['status'],
      createdAt: todo.createdAt,
      updatedAt: todo.updatedAt,
      remindAt: todo.remindAt || undefined,
    }));
  }

  async findDueReminders(currentTime: Date): Promise<Todo[]> {
    const todos = await prisma.todo.findMany({
      where: {
        status: 'PENDING',
        remindAt: {
          not: null,
          lte: currentTime,
        },
      },
    });

    return todos.map((todo) => ({
      id: todo.id,
      userId: todo.userId,
      title: todo.title,
      description: todo.description || undefined,
      status: todo.status as Todo['status'],
      createdAt: todo.createdAt,
      updatedAt: todo.updatedAt,
      remindAt: todo.remindAt || undefined,
    }));
  }
}
