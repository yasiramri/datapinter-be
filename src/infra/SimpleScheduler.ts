import { IScheduler } from '../core/IScheduler';

export class SimpleScheduler implements IScheduler {
  private intervals = new Map<string, NodeJS.Timeout>();

  scheduleRecurring(
    name: string,
    intervalMs: number,
    fn: () => void | Promise<void>
  ): void {
    // Stop existing interval if it exists to prevent duplicates
    if (this.intervals.has(name)) {
      this.stop(name);
    }

    const interval = setInterval(async () => {
      try {
        await fn();
      } catch (error) {
        // Log error but don't crash the process
        console.error(`Error in scheduled task "${name}":`, error);
      }
    }, intervalMs);

    this.intervals.set(name, interval);
  }

  stop(name: string): void {
    const interval = this.intervals.get(name);
    if (interval) {
      clearInterval(interval);
      this.intervals.delete(name);
    }
  }
}
