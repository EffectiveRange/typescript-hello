import { randomUUID } from 'node:crypto';
import { Dish, Radio } from 'zeromq/draft';
import { Group, type ServiceInfo, ServiceQuery } from '../../../src';
import { DefaultDiscoverer } from '../../../src/discoverer/default.discoverer';
import { DishReceiver } from '../../../src/transport/dish.receiver';
import { PrefixedGroup } from '../../../src/common/prefixed.group';
import { RadioSender } from '../../../src/transport/radio.sender';
import logger from '../../test.logger';

describe('DefaultDiscoverer', () => {
  it('should initiate service discovery', async () => {
    // Given
    const dish1 = new Dish();
    const radio1 = new Radio();
    using sender = new RadioSender(radio1, logger);
    using receiver = new DishReceiver(dish1, logger);
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);

    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    const dish2 = new Dish();
    await dish2.bind(group.url);
    dish2.join(PrefixedGroup.query(group).name);

    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    await discoverer.start(group);

    // When
    await discoverer.discover(query);

    // Then
    const [message] = await dish2.receive();
    const receivedData = JSON.parse(message.toString()) as ServiceQuery;
    expect(receivedData.name).toBe('test-.*');
    expect(receivedData.role).toBe('test-role');

    dish2.close();
  });

  it('should discover matching service', async () => {
    // Given
    const dish1 = new Dish();
    const radio1 = new Radio();
    const sender = new RadioSender(radio1, logger);
    const receiver = new DishReceiver(dish1, logger);
    using discoverer = new DefaultDiscoverer(sender, receiver, logger);

    const receivedPromise = new Promise<void>((resolve) => {
      discoverer.register(async (_event) => {
        resolve();
      });
    });

    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    const radio2 = new Radio();
    radio2.connect(group.url);

    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    await discoverer.start(group, query);

    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    // When
    await radio2.send(JSON.stringify(service), { group: PrefixedGroup.hello(group).name });

    // Then
    await receivedPromise;

    const discoveredService = discoverer.getServices()[service.uuid];
    expect(discoveredService).toStrictEqual(service);

    radio2.close();
  });
});
