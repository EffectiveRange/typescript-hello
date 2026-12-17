import { Dish, Radio } from 'zeromq/draft.js';
import { DefaultAdvertizer } from './advertizer/default.advertizer';
import { DefaultDiscoverer } from './discoverer/default.discoverer';
import { DishReceiver } from './transport/dish.receiver';
import { HelloBuilder } from './hello.builder';
import { Logger } from '@effectiverange/typescript-logger';
import { RadioSender } from './transport/radio.sender';
import { RespondingAdvertizer } from './advertizer/responding.advertizer';
import { ScheduledAdvertizer } from './advertizer/scheduled.advertizer';
import { ScheduledDiscoverer } from './discoverer/scheduled.discoverer';

export class Hello {
  static defaultAdvertizer(responder?: boolean, maxResponseDelay?: number, logger?: Logger): DefaultAdvertizer {
    const radio = new Radio();
    const sender = new RadioSender(radio, logger);

    if (responder !== false) {
      const dish = new Dish();
      const receiver = new DishReceiver(dish, logger);
      return new RespondingAdvertizer(sender, receiver, maxResponseDelay, logger);
    } else {
      return new DefaultAdvertizer(sender, logger);
    }
  }

  static scheduledAdvertizer(responder?: boolean, maxResponseDelay?: number, logger?: Logger): ScheduledAdvertizer {
    const advertizer = this.defaultAdvertizer(responder, maxResponseDelay, logger);
    return new ScheduledAdvertizer(advertizer, logger);
  }

  static defaultDiscoverer(logger?: Logger): DefaultDiscoverer {
    const radio = new Radio();
    const sender = new RadioSender(radio, logger);
    const dish = new Dish();
    const receiver = new DishReceiver(dish, logger);
    return new DefaultDiscoverer(sender, receiver, logger);
  }

  static scheduledDiscoverer(logger?: Logger): ScheduledDiscoverer {
    const discoverer = this.defaultDiscoverer(logger);
    return new ScheduledDiscoverer(discoverer, logger);
  }

  static builder(logger?: Logger): HelloBuilder {
    return new HelloBuilder(logger);
  }
}
