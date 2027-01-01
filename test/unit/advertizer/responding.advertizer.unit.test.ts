// noinspection JSVoidFunctionReturnValueUsed

import { createMock, type DeepMocked } from '@golevelup/ts-jest';
import { randomUUID } from 'node:crypto';
import { type Group, OnMessage, Receiver, Sender, type ServiceInfo, ServiceQuery } from '../../../src';
import { PrefixedGroup } from '../../../src/common/prefixed.group';
import { RespondingAdvertizer } from '../../../src/advertizer/responding.advertizer';
import logger from '../../test.logger';

let sender: DeepMocked<Sender>;
let receiver: DeepMocked<Receiver>;

beforeEach(() => {
  sender = createMock<Sender>();
  receiver = createMock<Receiver>();
});

describe('RespondingAdvertizer', () => {
  it('should start the sender and receiver on start', async () => {
    // Given
    using advertizer = new RespondingAdvertizer(sender, receiver, undefined, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    // When
    await advertizer.start(group);

    // Then
    expect(sender.start).toHaveBeenCalledWith(PrefixedGroup.hello(group));
    expect(receiver.start).toHaveBeenCalledWith(PrefixedGroup.query(group));
  });

  it('should stop the sender and receiver on stop', async () => {
    // Given
    const advertizer = new RespondingAdvertizer(sender, receiver, undefined, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    await advertizer.start(group);

    // When
    advertizer.stop();

    // Then
    expect(sender.stop).toHaveBeenCalledTimes(1);
    expect(receiver.stop).toHaveBeenCalledTimes(1);
  });

  it('should stop the sender and receiver on dispose', async () => {
    // Given
    const advertizer = new RespondingAdvertizer(sender, receiver, undefined, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    await advertizer.start(group);

    // When
    advertizer[Symbol.dispose]();

    // Then
    expect(sender.stop).toHaveBeenCalledTimes(1);
    expect(receiver.stop).toHaveBeenCalledTimes(1);
  });

  it('should advertise the service in response to a matching query', async () => {
    // Given
    using advertizer = new RespondingAdvertizer(sender, receiver, undefined, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    let queryHandler: OnMessage | undefined;
    receiver.register.mockImplementation((handler) => {
      queryHandler = handler;
    });

    await advertizer.start(group, service);

    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    // When
    await queryHandler?.(query);

    // Then
    expect(sender.send).toHaveBeenCalledWith(service);
  });

  it('should not advertise the service in response to a non-matching query', async () => {
    // Given
    using advertizer = new RespondingAdvertizer(sender, receiver, undefined, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    let queryCallback: OnMessage | undefined;
    receiver.register.mockImplementation((callback) => {
      queryCallback = callback;
    });

    await advertizer.start(group, service);

    const query: ServiceQuery = { name: 'non-matching', role: 'test-role' };

    // When
    await queryCallback?.(query);

    // Then
    expect(sender.send).not.toHaveBeenCalled();
  });

  it('should not advertise the service in response to an invalid query', async () => {
    // Given
    using advertizer = new RespondingAdvertizer(sender, receiver, undefined, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    let queryCallback: OnMessage | undefined;
    receiver.register.mockImplementation((callback) => {
      queryCallback = callback;
    });

    await advertizer.start(group, service);

    const invalidQuery = { invalid: 'data' };

    // When
    await queryCallback?.(invalidQuery);

    // Then
    expect(sender.send).not.toHaveBeenCalled();
  });
});
