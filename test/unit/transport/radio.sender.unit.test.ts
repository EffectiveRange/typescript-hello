// noinspection JSVoidFunctionReturnValueUsed

import { createMock, type DeepMocked } from '@golevelup/ts-jest';
import { randomUUID } from 'node:crypto';
import { Radio } from 'zeromq/draft';
import { type ServiceInfo, ServiceQuery } from '../../../src';
import { PrefixedGroup } from '../../../src/common/prefixed.group';
import { RadioSender } from '../../../src/transport/radio.sender';
import logger from '../../test.logger';

let radio: DeepMocked<Radio>;

beforeEach(() => {
  radio = createMock<Radio>();
});

describe('RadioSender', () => {
  it('should throw error when restarted without stopping', async () => {
    // Given
    using sender = new RadioSender(radio, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });

    sender.start(group);

    // When, Then
    expect(() => sender.start(group)).toThrow('Sender already started');
  });

  it('should throw error when fails to connect socket', async () => {
    // Given
    using sender = new RadioSender(radio, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });
    radio.connect.mockImplementation(() => {
      throw new Error('Connection failed');
    });

    // When, Then
    expect(() => sender.start(group)).toThrow('Connection failed');
  });

  it('should close socket on dispose', async () => {
    // Given
    const sender = new RadioSender(radio, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });

    sender.start(group);

    // When
    sender[Symbol.dispose]();

    // Then
    expect(radio.close).toHaveBeenCalledTimes(1);
  });

  it('should close socket on stop', async () => {
    // Given
    using sender = new RadioSender(radio, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });

    sender.start(group);

    // When
    sender.stop();

    // Then
    expect(radio.close).toHaveBeenCalledTimes(1);
  });

  it('should throw error when fails to close socket', async () => {
    // Given
    using sender = new RadioSender(radio, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });

    radio.close.mockImplementationOnce(() => {
      throw new Error('Close failed');
    });

    sender.start(group);

    // When, Then
    expect(() => sender.stop()).toThrow('Close failed');
  });

  it('should send message successfully', async () => {
    // Given
    using sender = new RadioSender(radio, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });
    const data: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };
    const message = JSON.stringify(data);

    radio.send.mockResolvedValue();
    sender.start(group);

    // When
    await sender.send(data);

    // Then
    expect(radio.send).toHaveBeenCalledWith(message, { group: group.name });
  });

  it('should not send message if not started', async () => {
    // Given
    using sender = new RadioSender(radio, logger);
    const data: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    // When
    await sender.send(data);

    // Then
    expect(radio.send).not.toHaveBeenCalled();
  });

  it('should handle error when fails to send message', async () => {
    // Given
    using sender = new RadioSender(radio, logger);
    const group = PrefixedGroup.query({ url: 'udp://239.0.0.1:5555', name: 'test-group' });
    const data: ServiceQuery = { name: 'test-.*', role: 'test-role' };
    const message = JSON.stringify(data);

    radio.send.mockRejectedValue(new Error('Send failed'));
    sender.start(group);

    // When
    await sender.send(data);

    // Then
    expect(radio.send).toHaveBeenCalledWith(message, { group: group.name });
  });
});
