import { jest } from '@jest/globals';
import { AbstractScheduler } from '../../../src/common/abstract.scheduler';
import logger from '../../test.logger';

describe('AbstractScheduler', () => {
  it('should execute once after delay', async () => {
    // Given
    const callback = jest.fn();
    using scheduler = new TestScheduler(callback);

    // When
    scheduler.scheduleOneShot('test-data', 0.1);

    // Then
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(callback).toHaveBeenCalledWith('test-data');
        resolve();
      }, 200);
    });
  });

  it('should execute repeatedly at intervals', async () => {
    // Given
    const callback = jest.fn();
    using scheduler = new TestScheduler(callback);

    // When
    scheduler.schedulePeriodic('test-data', 0.1);

    // Then
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(callback).toHaveBeenCalledWith('test-data');
        expect(callback).toHaveBeenCalledTimes(2);
        scheduler.cancel();
        resolve();
      }, 250);
    });
  });

  it('should stop scheduled execution', async () => {
    // Given
    const callback = jest.fn();
    using scheduler = new TestScheduler(callback, 0.1);

    // When
    scheduler.scheduleOneShot('test-data');
    scheduler.cancel();

    // Then
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(callback).not.toHaveBeenCalled();
        resolve();
      }, 200);
    });
  });

  it('should stop periodic execution', async () => {
    // Given
    const callback = jest.fn();
    using scheduler = new TestScheduler(callback, 0.1);

    // When
    scheduler.schedulePeriodic('test-data');
    await new Promise((r) => setTimeout(r, 150));
    scheduler.cancel();

    // Then
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(callback).toHaveBeenCalledWith('test-data');
        expect(callback).toHaveBeenCalledTimes(1);
        resolve();
      }, 300);
    });
  });

  it('should stop scheduled execution on dispose', async () => {
    // Given
    const callback = jest.fn();
    const scheduler = new TestScheduler(callback, 0.1);

    // When
    scheduler.schedulePeriodic();
    scheduler[Symbol.dispose]();

    // Then
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(callback).not.toHaveBeenCalled();
        resolve();
      }, 200);
    });
  });

  it('should handle errors in execute method', async () => {
    // Given
    using scheduler = new TestScheduler(() => {
      throw new Error('Test error');
    }, 0.1);

    // When
    scheduler.scheduleOneShot();

    // Then
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        resolve();
      }, 200);
    });
  });
});

class TestScheduler extends AbstractScheduler<string> {
  constructor(
    private callback: (data: string | undefined) => void,
    interval?: number
  ) {
    super(interval, logger);
  }

  [Symbol.dispose](): void {
    this.cancel();
  }

  protected async execute(data: string | undefined): Promise<void> {
    return new Promise((resolve) => {
      this.callback(data);
      logger.info('Callback executed', { data });
      resolve();
    });
  }
}
