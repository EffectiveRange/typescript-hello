import { randomUUID } from 'node:crypto';
import { Dish, Radio } from 'zeromq/draft';
import { type ServiceInfo } from '../../../src';
import { PrefixedGroup } from '../../../src/common/prefixed.group';
import { RadioSender } from '../../../src/transport/radio.sender';
import logger from '../../test.logger';

describe('RadioSender', () => {
  it('should send message', async () => {
    // Given
    const dish = new Dish();
    const radio = new Radio();
    using sender = new RadioSender(radio, logger);

    const group = PrefixedGroup.hello({ url: 'udp://239.0.0.1:5555', name: 'test-group' });
    await dish.bind(group.url);
    dish.join(group.name);
    sender.start(group);

    const data: ServiceInfo = {
      uuid: randomUUID(),
      name: 'test-service',
      role: 'test-role',
      urls: { test: 'http://localhost:8080' }
    };

    // When
    await sender.send(data);

    // Then
    const [message] = await dish.receive();
    const receivedData = JSON.parse(message.toString()) as ServiceInfo;
    expect(receivedData.uuid).toBe(data.uuid);
    expect(receivedData.name).toBe('test-service');
    expect(receivedData.role).toBe('test-role');
    expect(receivedData.urls.test).toBe('http://localhost:8080');
    dish.close();
  });
});
