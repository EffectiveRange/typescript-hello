// noinspection JSVoidFunctionReturnValueUsed

import { createMock, type DeepMocked } from '@golevelup/ts-jest';
import { randomUUID } from 'node:crypto';
import { Dish } from 'zeromq/draft';
import { Message } from 'zeromq';
import { type ServiceInfo, ServiceQuery } from '../../../src';
import { DishReceiver } from '../../../src/transport/dish.receiver';
import { PrefixedGroup } from '../../../src/common/prefixed.group';
import logger from '../../test.logger';

let dish: DeepMocked<Dish>;

beforeEach(() => {
  dish = createMock<Dish>();
});

describe('DishReceiver', () => {
  it('should throw error when restarted without stopping', async () => {
    // Given
    using receiver = new DishReceiver(dish, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });

    await receiver.start(group);

    // When, Then
    await expect(receiver.start(group)).rejects.toThrow('Receiver already started');
  });

  it('should throw error when fails to connect socket', async () => {
    // Given
    using receiver = new DishReceiver(dish, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });
    dish.bind.mockImplementation(() => {
      throw new Error('Bind failed');
    });

    // When, Then
    await expect(() => receiver.start(group)).rejects.toThrow('Bind failed');
  });

  it('should close socket on dispose', async () => {
    // Given
    const receiver = new DishReceiver(dish, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });

    await receiver.start(group);

    // When
    receiver[Symbol.dispose]();

    // Then
    expect(dish.close).toHaveBeenCalledTimes(1);
  });

  it('should close socket on stop', async () => {
    // Given
    using receiver = new DishReceiver(dish, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });

    await receiver.start(group);

    // When
    receiver.stop();

    // Then
    expect(dish.close).toHaveBeenCalledTimes(1);
  });

  it('should throw error when fails to close socket', async () => {
    // Given
    using receiver = new DishReceiver(dish, logger);
    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });

    dish.close.mockImplementationOnce(() => {
      throw new Error('Close failed');
    });

    await receiver.start(group);

    // When, Then
    expect(() => receiver.stop()).toThrow('Close failed');
  });

  it('should register handler', () => {
    // Given
    using receiver = new DishReceiver(dish, logger);
    const handler = async (_data: object): Promise<void> => {};

    // When
    receiver.register(handler);

    // Then
    expect(receiver['handlers'].has(handler)).toBe(true);
  });

  it('should deregister handler', () => {
    // Given
    using receiver = new DishReceiver(dish, logger);
    const handler = async (_data: object): Promise<void> => {};

    receiver.register(handler);

    // When
    receiver.deregister(handler);

    // Then
    expect(receiver['handlers'].has(handler)).toBe(false);
  });

  it('should receive message and calls handler', async () => {
    // Given
    const data: ServiceQuery = { name: 'test-.*', role: 'test-role' };
    const stubDish = new StubDish([Buffer.from(JSON.stringify(data))]);
    using receiver = new DishReceiver(stubDish as any, logger);
    const mockedHandler = createMock<Handler>();

    receiver.register((message) => mockedHandler.handle(message));

    const group = PrefixedGroup.query({ url: 'udp://239.0.0.1:5555', name: 'test-group' });
    await receiver.start(group);

    // When
    await new Promise(process.nextTick);

    // Then
    expect(mockedHandler.handle).toHaveBeenCalledWith(data);
  });

  it('should receive messages and calls all handlers', async () => {
    // Given
    const data1: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service-1',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };
    const data2: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service-2',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };
    const stubDish = new StubDish([Buffer.from(JSON.stringify(data1)), Buffer.from(JSON.stringify(data2))]);
    using receiver = new DishReceiver(stubDish as any, logger);
    const mockedHandler1 = createMock<Handler>();
    const mockedHandler2 = createMock<Handler>();

    receiver.register((message) => mockedHandler1.handle(message));
    receiver.register((message) => mockedHandler2.handle(message));

    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });
    await receiver.start(group);

    // When
    await new Promise(process.nextTick);

    // Then
    expect(mockedHandler1.handle).toHaveBeenNthCalledWith(1, data1);
    expect(mockedHandler1.handle).toHaveBeenNthCalledWith(2, data2);
    expect(mockedHandler2.handle).toHaveBeenNthCalledWith(1, data1);
    expect(mockedHandler2.handle).toHaveBeenNthCalledWith(2, data2);
    expect(mockedHandler1.handle.mock.invocationCallOrder[0]).toBeLessThan(
      mockedHandler1.handle.mock.invocationCallOrder[1]
    );
    expect(mockedHandler2.handle.mock.invocationCallOrder[0]).toBeLessThan(
      mockedHandler2.handle.mock.invocationCallOrder[1]
    );
  });

  it('should continue processing other handlers if one fails', async () => {
    // Given
    const data: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };
    const stubDish = new StubDish([Buffer.from(JSON.stringify(data))]);
    using receiver = new DishReceiver(stubDish as any, logger);
    const mockedHandler1 = createMock<Handler>();
    const mockedHandler2 = createMock<Handler>();

    mockedHandler1.handle.mockRejectedValueOnce(new Error('Handler failed'));
    mockedHandler2.handle.mockResolvedValue();

    receiver.register((message) => mockedHandler1.handle(message));
    receiver.register((message) => mockedHandler2.handle(message));

    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });
    await receiver.start(group);

    // When
    await new Promise(process.nextTick);

    // Then
    expect(mockedHandler1.handle).toHaveBeenCalledWith(data);
    expect(mockedHandler2.handle).toHaveBeenCalledWith(data);
  });

  it('should ignore malformed messages', async () => {
    // Given
    const message = Buffer.from('not-a-valid-json');
    const stubDish = new StubDish([message]);
    using receiver = new DishReceiver(stubDish as any, logger);
    const mockedHandler = createMock<Handler>();

    receiver.register((data) => mockedHandler.handle(data));

    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });
    await receiver.start(group);

    // When
    await new Promise(process.nextTick);

    // Then
    expect(mockedHandler.handle).not.toHaveBeenCalled();
  });
});

interface Handler {
  handle(data: object): Promise<void>;
}

class StubDish {
  private readonly messages: Message[];

  constructor(messages: Message[]) {
    this.messages = messages;
  }

  async *[Symbol.asyncIterator](): AsyncIterator<Message[]> {
    for (const message of this.messages) {
      yield [message];
    }
  }

  bind(_addr: string): Promise<void> {
    return Promise.resolve();
  }

  join(_group: Buffer | string): void {
    // No-op
  }

  close(): void {
    // No-op
  }
}
