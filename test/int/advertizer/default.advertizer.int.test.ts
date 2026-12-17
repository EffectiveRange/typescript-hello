import { randomUUID } from 'node:crypto';
import { Dish, Radio } from 'zeromq/draft';
import { type Group, type ServiceInfo } from '../../../src';
import { DefaultAdvertizer } from '../../../src/advertizer/default.advertizer';
import { PrefixedGroup } from '../../../src/common/prefixed.group';
import { RadioSender } from '../../../src/transport/radio.sender';
import logger from '../../test.logger';

describe('DefaultAdvertizer', () => {
  it('should advertise the service', async () => {
    // Given
    const radio = new Radio();
    using sender = new RadioSender(radio, logger);
    using advertizer = new DefaultAdvertizer(sender, logger);

    const group: Group = { url: 'udp://239.0.0.1:5555', name: 'test-group' };

    const dish = new Dish();
    await dish.bind(group.url);
    dish.join(PrefixedGroup.hello(group).name);

    await advertizer.start(group);

    const service: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    // When
    await advertizer.advertise(service);

    // Then
    const [message] = await dish.receive();
    const receivedData = JSON.parse(message.toString()) as ServiceInfo;
    expect(receivedData.name).toBe('test-service');
    expect(receivedData.role).toBe('test-role');
    expect(receivedData.urls.test).toBe('http://localhost:8080');

    dish.close();
  });
});
