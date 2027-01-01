// noinspection JSVoidFunctionReturnValueUsed

import { createMock, type DeepMocked } from '@golevelup/ts-jest';
import { jest } from '@jest/globals';
import { randomUUID } from 'node:crypto';
import {
  DiscoveryEvent,
  DiscoveryEventType,
  Group,
  OnDiscoveryEvent,
  OnMessage,
  Receiver,
  Sender,
  type ServiceInfo,
  ServiceQuery
} from '../../../src';
import { DefaultDiscoverer } from '../../../src/discoverer/default.discoverer';
import { PrefixedGroup } from '../../../src/common/prefixed.group';
import logger from '../../test.logger';

let sender: DeepMocked<Sender>;
let receiver: DeepMocked<Receiver>;

beforeEach(() => {
  sender = createMock<Sender>();
  receiver = createMock<Receiver>();
});

describe('DefaultDiscoverer', () => {
  it('should start the sender and receiver on start', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    // When
    await discoverer.start(group);

    // Then
    expect(sender.start).toHaveBeenCalledWith(PrefixedGroup.query(group));
    expect(receiver.start).toHaveBeenCalledWith(PrefixedGroup.hello(group));
  });

  it('should stop the sender and receiver on stop', async () => {
    // Given
    const discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    await discoverer.start(group);

    // When
    discoverer.stop();

    // Then
    expect(sender.stop).toHaveBeenCalledTimes(1);
    expect(receiver.stop).toHaveBeenCalledTimes(1);
  });

  it('should stop the sender and receiver on dispose', async () => {
    // Given
    const discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    await discoverer.start(group);

    // When
    discoverer[Symbol.dispose]();

    // Then
    expect(sender.stop).toHaveBeenCalledTimes(1);
    expect(receiver.stop).toHaveBeenCalledTimes(1);
  });

  it('should send discovery query passed to discover', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    await discoverer.start(group);

    // When
    await discoverer.discover(query);

    // Then
    expect(sender.send).toHaveBeenCalledWith(query);
  });

  it('should send discovery query passed to start', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    await discoverer.start(group, query);

    // When
    await discoverer.discover();

    // Then
    expect(sender.send).toHaveBeenCalledWith(query);
  });

  it('should not send discovery query if discoverer not started', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    // When
    await discoverer.discover(query);

    // Then
    expect(sender.send).not.toHaveBeenCalled();
  });

  it('should not send discovery query if no query provided', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    await discoverer.start(group);

    // When
    await discoverer.discover();

    // Then
    expect(sender.send).not.toHaveBeenCalled();
  });

  it('should register discovery event handler for all event types', () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const handler: OnDiscoveryEvent = async (_event: DiscoveryEvent): Promise<void> => {};

    // When
    discoverer.register(handler);

    // Then
    expect(discoverer['handlers'].get(DiscoveryEventType.DISCOVERED)?.has(handler)).toBe(true);
    expect(discoverer['handlers'].get(DiscoveryEventType.UNCHANGED)?.has(handler)).toBe(true);
    expect(discoverer['handlers'].get(DiscoveryEventType.UPDATED)?.has(handler)).toBe(true);
  });

  it('should register discovery event handler for single event type', () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const handler: OnDiscoveryEvent = async (_event: DiscoveryEvent): Promise<void> => {};

    // When
    discoverer.register(handler, new Set([DiscoveryEventType.DISCOVERED]));

    // Then
    expect(discoverer['handlers'].get(DiscoveryEventType.DISCOVERED)?.has(handler)).toBe(true);
    expect(discoverer['handlers'].get(DiscoveryEventType.UNCHANGED)?.has(handler)).toBe(false);
    expect(discoverer['handlers'].get(DiscoveryEventType.UPDATED)?.has(handler)).toBe(false);
  });

  it('should deregister discovery event handler for all event types', () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const handler: OnDiscoveryEvent = async (_event: DiscoveryEvent): Promise<void> => {};

    discoverer.register(handler);

    // When
    discoverer.deregister(handler);

    // Then
    expect(discoverer['handlers'].get(DiscoveryEventType.DISCOVERED)?.has(handler)).toBe(false);
    expect(discoverer['handlers'].get(DiscoveryEventType.UNCHANGED)?.has(handler)).toBe(false);
    expect(discoverer['handlers'].get(DiscoveryEventType.UPDATED)?.has(handler)).toBe(false);
  });

  it('should deregister discovery event handler for single event type', () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const handler: OnDiscoveryEvent = async (_event: DiscoveryEvent): Promise<void> => {};

    discoverer.register(handler);

    // When
    discoverer.deregister(handler, new Set([DiscoveryEventType.UNCHANGED]));

    // Then
    expect(discoverer['handlers'].get(DiscoveryEventType.DISCOVERED)?.has(handler)).toBe(true);
    expect(discoverer['handlers'].get(DiscoveryEventType.UNCHANGED)?.has(handler)).toBe(false);
    expect(discoverer['handlers'].get(DiscoveryEventType.UPDATED)?.has(handler)).toBe(true);
  });

  it('should call discovered handler on a matching new service info', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    const receivedPromise = new Promise<void>((resolve) => {
      discoverer.register(
        async (_event) => {
          resolve();
        },
        new Set([DiscoveryEventType.DISCOVERED])
      );
    });

    let serviceHandler: OnMessage | undefined;
    receiver.register.mockImplementation((handler) => {
      serviceHandler = handler;
    });

    await discoverer.start(group, query);

    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    // When
    await serviceHandler?.(service);

    // Then
    await receivedPromise;
    expect(discoverer.getServices()[service.uuid]).toStrictEqual(service);
  });

  it('should omit null info and address from the discovered service info', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    const receivedPromise = new Promise<void>((resolve) => {
      discoverer.register(
        async (_event) => {
          resolve();
        },
        new Set([DiscoveryEventType.DISCOVERED])
      );
    });

    let serviceHandler: OnMessage | undefined;
    receiver.register.mockImplementation((handler) => {
      serviceHandler = handler;
    });

    await discoverer.start(group, query);

    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    // When
    await serviceHandler?.({ ...service, info: null, address: null });

    // Then
    await receivedPromise;
    expect(discoverer.getServices()[service.uuid]).toStrictEqual(service);
  });

  it('should call updated handler on a matching updated service info', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    let serviceHandler: OnMessage | undefined;
    receiver.register.mockImplementation((handler) => {
      serviceHandler = handler;
    });

    await discoverer.start(group, query);

    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    await serviceHandler?.(service);

    const receivedPromise = new Promise<void>((resolve) => {
      discoverer.register(
        async (_event) => {
          resolve();
        },
        new Set([DiscoveryEventType.UPDATED])
      );
    });

    const updatedService: ServiceInfo = {
      ...service,
      urls: { test: 'http://localhost:8081' }
    };

    // When
    await serviceHandler?.(updatedService);

    // Then
    await receivedPromise;
    expect(discoverer.getServices()[service.uuid]).toStrictEqual(updatedService);
  });

  it('should call unchanged handler if service info matches query but unchanged', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    let serviceHandler: OnMessage | undefined;
    receiver.register.mockImplementation((handler) => {
      serviceHandler = handler;
    });

    await discoverer.start(group, query);

    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    await serviceHandler?.(service);

    const receivedPromise = new Promise<void>((resolve) => {
      discoverer.register(
        async (_event) => {
          resolve();
        },
        new Set([DiscoveryEventType.UNCHANGED])
      );
    });

    // When
    await serviceHandler?.(service);

    // Then
    await receivedPromise;
  });

  it('should not call handler if service info does not match query', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    const receivedPromise = new Promise<void>((resolve, reject) => {
      discoverer.register(async (_event) => {
        reject(new Error('Handler should not be called'));
      });

      setTimeout(() => {
        resolve();
      }, 100);
    });

    let serviceHandler: OnMessage | undefined;
    receiver.register.mockImplementation((handler) => {
      serviceHandler = handler;
    });

    await discoverer.start(group, query);

    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'non-matching',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    // When
    await serviceHandler?.(service);

    // Then
    await receivedPromise;
  });

  it.each([null, 'not-an-object', 42])('should not call handler if message is not an object: %p', async (message) => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    const handler = jest.fn<OnDiscoveryEvent>();
    discoverer.register(handler);

    let serviceHandler: OnMessage | undefined;
    receiver.register.mockImplementation((h) => {
      serviceHandler = h;
    });

    await discoverer.start(group, query);

    // When
    await serviceHandler?.(message as never);

    // Then
    expect(handler).not.toHaveBeenCalled();
  });

  it('should not call handler if service info is invalid', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    const receivedPromise = new Promise<void>((resolve, reject) => {
      discoverer.register(async (_event) => {
        reject(new Error('Handler should not be called'));
      });

      setTimeout(() => {
        resolve();
      }, 100);
    });

    let serviceHandler: OnMessage | undefined;
    receiver.register.mockImplementation((handler) => {
      serviceHandler = handler;
    });

    await discoverer.start(group, query);

    const invalidService = { invalid: 'data' };

    // When
    await serviceHandler?.(invalidService);

    // Then
    await receivedPromise;
  });

  it('should handle error thrown by handler', async () => {
    // Given
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    const receivedPromise = new Promise<void>((resolve) => {
      discoverer.register(async (_event) => {
        resolve();
        throw new Error('Handler error');
      });
    });

    let serviceHandler: OnMessage | undefined;
    receiver.register.mockImplementation((handler) => {
      serviceHandler = handler;
    });

    await discoverer.start(group, query);

    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    // When
    await serviceHandler?.(service);

    // Then
    await receivedPromise;
  });
});
