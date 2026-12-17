import { Dish, Radio } from 'zeromq/draft';
import { type ServiceQuery } from '../../../src';
import { DishReceiver } from '../../../src/transport/dish.receiver';
import { PrefixedGroup } from '../../../src/common/prefixed.group';
import logger from '../../test.logger';

describe('DishReceiver', () => {
  it('should receive message', async () => {
    // Given
    const radio = new Radio();
    const dish = new Dish();
    using receiver = new DishReceiver(dish, logger);

    const receivedPromise = new Promise<void>((resolve) => {
      receiver.register(async (data: object): Promise<void> => {
        const receivedData = data as ServiceQuery;
        expect(receivedData.name).toBe('test-.*');
        expect(receivedData.role).toBe('test-role');
        resolve();
      });
    });

    const group = PrefixedGroup.query({ url: 'udp://239.0.0.1:5555', name: 'test-group' });
    await receiver.start(group);
    radio.connect(group.url);

    const data: ServiceQuery = { name: 'test-.*', role: 'test-role' };

    // When
    await radio.send(JSON.stringify(data), { group: group.name });

    // Then
    await receivedPromise;
    radio.close();
  });
});
