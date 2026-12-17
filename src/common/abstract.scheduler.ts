import { Scheduler } from '../hello.types';
import { childLogger, Logger } from '@effectiverange/typescript-logger';

export abstract class AbstractScheduler<T> implements Scheduler<T> {
  protected readonly log: Logger;
  private timeout: NodeJS.Timeout | null = null;
  private oneShot: boolean = false;

  protected constructor(
    private readonly interval: number = 60,
    logger?: Logger
  ) {
    this.log = childLogger(this.constructor.name, logger);
  }

  scheduleOneShot(data?: T, interval?: number): void {
    this.cancel();
    this.oneShot = true;
    this.timeout = setTimeout(this.safeExecute.bind(this), this.getMillis(interval), data);
    this.log.info('One-shot execution scheduled', { data, interval: interval || this.interval });
  }

  schedulePeriodic(data?: T, interval?: number): void {
    this.cancel();
    this.oneShot = false;
    this.timeout = setInterval(this.safeExecute.bind(this), this.getMillis(interval), data);
    this.log.info('Periodic execution scheduled', { data, interval: interval || this.interval });
  }

  cancel(): void {
    if (this.timeout !== null) {
      if (this.oneShot) {
        clearTimeout(this.timeout);
      } else {
        clearInterval(this.timeout);
      }
      this.timeout = null;
    }
  }

  protected abstract execute(data: T | undefined): Promise<void>;

  private getMillis(interval: number | undefined): number {
    return (interval || this.interval) * 1000;
  }

  private async safeExecute(data: T | undefined): Promise<void> {
    try {
      return await this.execute(data);
    } catch (error) {
      this.log.error('Error during scheduled execution', { error });
    }
  }
}
