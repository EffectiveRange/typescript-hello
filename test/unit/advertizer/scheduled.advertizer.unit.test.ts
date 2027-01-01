// noinspection JSVoidFunctionReturnValueUsed

import { createMock, type DeepMocked } from '@golevelup/ts-jest';
import { randomUUID } from 'node:crypto';
import type { Advertizer, Group, ServiceInfo } from '../../../src';
import { ScheduledAdvertizer } from '../../../src/advertizer/scheduled.advertizer';
import logger from '../../test.logger';

let advertizer: DeepMocked<Advertizer>;

beforeEach(() => {
  advertizer = createMock<Advertizer>();
});

describe('ScheduledAdvertizer', () => {
  it('should start the underlying advertizer on start', async () => {
    // Given
    using scheduler = new ScheduledAdvertizer(advertizer, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    // When
    await scheduler.start(group);

    // Then
    expect(advertizer.start).toHaveBeenCalledWith(group, undefined);
  });

  it('should stop the underlying advertizer on stop', async () => {
    // Given
    const scheduler = new ScheduledAdvertizer(advertizer, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    await scheduler.start(group);

    // When
    scheduler.stop();

    // Then
    expect(advertizer.stop).toHaveBeenCalledTimes(1);
  });

  it('should stop the underlying advertizer on dispose', async () => {
    // Given
    const scheduler = new ScheduledAdvertizer(advertizer, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    await scheduler.start(group);

    // When
    scheduler[Symbol.dispose]();

    // Then
    expect(advertizer.stop).toHaveBeenCalledTimes(1);
  });

  it('should advertise the service after a delay', async () => {
    // Given
    using scheduler = new ScheduledAdvertizer(advertizer, logger);
    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    // When
    scheduler.scheduleOneShot(service, 0.1);

    // Then
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(advertizer.advertise).toHaveBeenCalledWith(service, 'debug');
        resolve();
      }, 200);
    });
  });

  it('should advertise the service periodically', async () => {
    // Given
    using scheduler = new ScheduledAdvertizer(advertizer, logger);

    // When
    scheduler.schedulePeriodic(undefined, 0.1);

    // Then
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(advertizer.advertise).toHaveBeenCalledTimes(2);
        resolve();
      }, 250);
    });
  });
});
