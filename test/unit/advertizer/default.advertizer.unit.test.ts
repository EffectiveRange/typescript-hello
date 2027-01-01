// noinspection JSVoidFunctionReturnValueUsed

import { createMock, type DeepMocked } from '@golevelup/ts-jest';
import { randomUUID } from 'node:crypto';
import { type Group, Sender, type ServiceInfo } from '../../../src';
import { DefaultAdvertizer } from '../../../src/advertizer/default.advertizer';
import { PrefixedGroup } from '../../../src/common/prefixed.group';
import logger from '../../test.logger';

let sender: DeepMocked<Sender>;

beforeEach(() => {
  sender = createMock<Sender>();
});

describe('DefaultAdvertizer', () => {
  it('should start the sender on start', async () => {
    // Given
    using advertizer = new DefaultAdvertizer(sender, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    // When
    await advertizer.start(group);

    // Then
    expect(sender.start).toHaveBeenCalledWith(PrefixedGroup.hello(group));
  });

  it('should stop the sender on stop', async () => {
    // Given
    const advertizer = new DefaultAdvertizer(sender, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    await advertizer.start(group);

    // When
    advertizer.stop();

    // Then
    expect(sender.stop).toHaveBeenCalledTimes(1);
  });

  it('should stop the sender on dispose', async () => {
    // Given
    const advertizer = new DefaultAdvertizer(sender, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    await advertizer.start(group);

    // When
    advertizer[Symbol.dispose]();

    // Then
    expect(sender.stop).toHaveBeenCalledTimes(1);
  });

  it('should advertise the service passed to advertise', async () => {
    // Given
    using advertizer = new DefaultAdvertizer(sender, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    await advertizer.start(group);

    // When
    await advertizer.advertise(service);

    // Then
    expect(sender.send).toHaveBeenCalledWith(service);
  });

  it('should advertise the service passed to start', async () => {
    // Given
    using advertizer = new DefaultAdvertizer(sender, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    await advertizer.start(group, service);

    // When
    await advertizer.advertise();

    // Then
    expect(sender.send).toHaveBeenCalledWith(service);
  });

  it('should not advertise if not started', async () => {
    // Given
    using advertizer = new DefaultAdvertizer(sender, logger);
    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    // When
    await advertizer.advertise(service);

    // Then
    expect(sender.send).not.toHaveBeenCalled();
  });

  it('should not advertise if no service info', async () => {
    // Given
    using advertizer = new DefaultAdvertizer(sender, logger);
    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };
    await advertizer.start(group);

    // When
    await advertizer.advertise();

    // Then
    expect(sender.send).not.toHaveBeenCalled();
  });
});
