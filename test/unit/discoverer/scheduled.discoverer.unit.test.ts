// noinspection JSVoidFunctionReturnValueUsed

import { createMock, type DeepMocked } from '@golevelup/ts-jest';
import { UUID } from 'node:crypto';
import { Discoverer, DiscoveryEvent, Group, OnDiscoveryEvent, ServiceInfo, ServiceQuery } from '../../../src';
import { ScheduledDiscoverer } from '../../../src/discoverer/scheduled.discoverer';
import logger from '../../test.logger';

let discoverer: DeepMocked<Discoverer>;

beforeEach(() => {
  discoverer = createMock<Discoverer>();
});

describe('ScheduledDiscoverer', () => {
  it('should start the underlying discoverer on start', async () => {
    // Given
    using scheduler = new ScheduledDiscoverer(discoverer, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    // When
    await scheduler.start(group);

    // Then
    expect(discoverer.start).toHaveBeenCalledWith(group, undefined);
  });

  it('should stop the underlying discoverer on stop', async () => {
    // Given
    const scheduler = new ScheduledDiscoverer(discoverer, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    await scheduler.start(group);

    // When
    scheduler.stop();

    // Then
    expect(discoverer.stop).toHaveBeenCalledTimes(1);
  });

  it('should stop the underlying discoverer on dispose', async () => {
    // Given
    const scheduler = new ScheduledDiscoverer(discoverer, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    await scheduler.start(group);

    // When
    scheduler[Symbol.dispose]();

    // Then
    expect(discoverer.stop).toHaveBeenCalledTimes(1);
  });

  it('should send discovery query after a delay', async () => {
    // Given
    using scheduler = new ScheduledDiscoverer(discoverer, logger);
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    // When
    scheduler.scheduleOneShot(query, 0.1);

    // Then
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(discoverer.discover).toHaveBeenCalledWith(query, 'debug');
        resolve();
      }, 200);
    });
  });

  it('should send discovery query periodically', async () => {
    // Given
    using scheduler = new ScheduledDiscoverer(discoverer, logger);

    // When
    scheduler.schedulePeriodic(undefined, 0.1);

    // Then
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(discoverer.discover).toHaveBeenCalledTimes(2);
        resolve();
      }, 250);
    });
  });

  it('should register discovery event handler with the underlying discoverer', async () => {
    // Given
    using scheduler = new ScheduledDiscoverer(discoverer, logger);
    const handler: OnDiscoveryEvent = async (_event: DiscoveryEvent): Promise<void> => {};

    // When
    scheduler.register(handler);

    // Then
    expect(discoverer.register).toHaveBeenCalledWith(handler, undefined);
  });

  it('should deregister discovery event handler with the underlying discoverer', async () => {
    // Given
    using scheduler = new ScheduledDiscoverer(discoverer, logger);
    const handler: OnDiscoveryEvent = async (_event: DiscoveryEvent): Promise<void> => {};

    // When
    scheduler.deregister(handler);

    // Then
    expect(discoverer.deregister).toHaveBeenCalledWith(handler, undefined);
  });

  it('should return services from the underlying discoverer', async () => {
    // Given
    using scheduler = new ScheduledDiscoverer(discoverer, logger);
    const services: Record<UUID, ServiceInfo> = {
      '123e4567-e89b-12d3-a456-426614174000': {
        uuid: '123e4567-e89b-12d3-a456-426614174000',
        name: 'test-service',
        role: 'test-role',
        urls: { test: 'http://localhost:8080' }
      }
    };

    discoverer.getServices.mockReturnValue(services);

    // When
    const result = scheduler.getServices();

    // Then
    expect(result).toEqual(services);
  });
});
