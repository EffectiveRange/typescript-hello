import { randomUUID } from 'node:crypto';
import { Dish, Radio } from 'zeromq/draft';
import { type Group, type ServiceInfo, ServiceQuery } from '../../../src';
import { DishReceiver } from '../../../src/transport/dish.receiver';
import { PrefixedGroup } from '../../../src/common/prefixed.group';
import { RadioSender } from '../../../src/transport/radio.sender';
import { RespondingAdvertizer } from '../../../src/advertizer/responding.advertizer';
import logger from '../../test.logger';

describe('RespondingAdvertizer', () => {
  it('should advertise the service in response to a matching query', async () => {
    // Given
    const dish1 = new Dish();
    const radio1 = new Radio();
    using sender = new RadioSender(radio1, logger);
    using receiver = new DishReceiver(dish1, logger);
    using advertizer = new RespondingAdvertizer(sender, receiver, undefined, logger);

    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    const dish2 = new Dish();
    const radio2 = new Radio();
    await dish2.bind(group.url);
    dish2.join(PrefixedGroup.hello(group).name);
    radio2.connect(group.url);

    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    await advertizer.start(group, service);

    const query: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    // When
    await radio2.send(JSON.stringify(query), { group: PrefixedGroup.query(group).name });

    // Then
    const [message] = await dish2.receive();
    const receivedData = JSON.parse(message.toString()) as ServiceInfo;
    expect(receivedData.uuid).toBe(service.uuid);
    expect(receivedData.name).toBe('test-service');
    expect(receivedData.role).toBe('test-role');
    expect(receivedData.urls.test).toBe('http://localhost:8080');

    dish2.close();
    radio2.close();
  });
});
