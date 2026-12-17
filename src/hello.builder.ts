import { DefaultAdvertizer } from './advertizer/default.advertizer';
import { DefaultDiscoverer } from './discoverer/default.discoverer';
import { Hello } from './hello.factory';
import { Logger } from '@effectiverange/typescript-logger';
import { ScheduledAdvertizer } from './advertizer/scheduled.advertizer';
import { ScheduledDiscoverer } from './discoverer/scheduled.discoverer';

export class AdvertizerBuilder {
  constructor(private readonly logger?: Logger) {}

  default(responder?: boolean, maxResponseDelay?: number): DefaultAdvertizer {
    return Hello.defaultAdvertizer(responder, maxResponseDelay, this.logger);
  }

  scheduled(responder?: boolean, maxResponseDelay?: number): ScheduledAdvertizer {
    return Hello.scheduledAdvertizer(responder, maxResponseDelay, this.logger);
  }
}

export class DiscovererBuilder {
  constructor(private readonly logger?: Logger) {}

  default(): DefaultDiscoverer {
    return Hello.defaultDiscoverer(this.logger);
  }

  scheduled(): ScheduledDiscoverer {
    return Hello.scheduledDiscoverer(this.logger);
  }
}

export class HelloBuilder {
  constructor(private readonly logger?: Logger) {}

  advertizer(): AdvertizerBuilder {
    return new AdvertizerBuilder(this.logger);
  }

  discoverer(): DiscovererBuilder {
    return new DiscovererBuilder(this.logger);
  }
}
