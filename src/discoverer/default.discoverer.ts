import { UUID } from 'node:crypto';
import {
  Discoverer,
  DiscoveryEvent,
  DiscoveryEventType,
  Group,
  OnDiscoveryEvent,
  OnMessage,
  Receiver,
  Sender,
  ServiceInfo,
  ServiceQuery
} from '../hello.types';
import { childLogger, Logger } from '@effectiverange/typescript-logger';
import { PrefixedGroup } from '../common/prefixed.group';
import { ServiceMatcher } from '../common/service.matcher';
import { ServiceInfoSchema } from '../common/service.schema';

export class DefaultDiscoverer implements Discoverer {
  protected readonly log: Logger;
  private group: Group | null = null;
  private matcher: ServiceMatcher | null = null;
  private readonly handlers: Map<DiscoveryEventType, Set<OnDiscoveryEvent>> = new Map(
    Object.values(DiscoveryEventType).map((type) => [type, new Set<OnDiscoveryEvent>()])
  );
  private readonly services: Record<string, ServiceInfo> = {};

  constructor(
    private readonly sender: Sender,
    private readonly receiver: Receiver,
    logger?: Logger
  ) {
    this.log = childLogger(this.constructor.name, logger);
  }

  [Symbol.dispose](): void {
    this.stop();
  }

  async start(group: Group, query?: ServiceQuery): Promise<void> {
    this.group = group;
    if (query) {
      this.matcher = new ServiceMatcher(query);
    }
    this.sender.start(PrefixedGroup.query(group));
    this.receiver.register(this.onMessage);
    await this.receiver.start(PrefixedGroup.hello(group));
  }

  stop(): void {
    this.group = null;
    this.matcher = null;
    this.handlers.clear();
    this.receiver.deregister(this.onMessage);
    this.receiver.stop();
    this.sender.stop();
  }

  async discover(query?: ServiceQuery, logLevel?: string): Promise<void> {
    if (this.group) {
      if (query) {
        this.matcher = new ServiceMatcher(query);
      }
      if (this.matcher) {
        await this.sender.send(this.matcher.query);
        this.log.log(logLevel || 'info', 'Service discovery initiated', {
          group: this.group,
          query: this.matcher.query
        });
      } else {
        this.log.warn('Cannot discover services, no query provided', { group: this.group });
      }
    } else {
      this.log.warn('Cannot discover services, discoverer not started', { query: this.matcher?.query });
    }
  }

  register(handler: OnDiscoveryEvent, types?: Set<DiscoveryEventType>): void {
    for (const type of types ? types : this.getEventTypes()) {
      this.handlers.get(type)?.add(handler);
    }
  }

  deregister(handler: OnDiscoveryEvent, types?: Set<DiscoveryEventType>): void {
    for (const type of types ? types : this.getEventTypes()) {
      this.handlers.get(type)?.delete(handler);
    }
  }

  getServices(): Record<UUID, ServiceInfo> {
    return { ...this.services };
  }

  private getEventTypes(): Set<DiscoveryEventType> {
    return new Set(Object.values(DiscoveryEventType));
  }

  private onMessage: OnMessage = (message: object) => this.handleMessage(message);

  private async handleMessage(message: object): Promise<void> {
    if (this.group && this.matcher) {
      try {
        const serviceInfo = ServiceInfoSchema.parse(message);
        this.log.debug('Service info received', { group: this.group, service: serviceInfo });
        await this.handleService(this.group, this.matcher, serviceInfo);
      } catch (error: any) {
        this.log.warn('Invalid service info received', { group: this.group, received: message, error: error.issues });
      }
    }
  }

  private async handleService(group: Group, matcher: ServiceMatcher, service: ServiceInfo): Promise<void> {
    if (matcher.matches(service)) {
      const stored = this.services[service.uuid];
      const event = this.createEvent(group, matcher, stored, service);

      await this.handleEvent(event);
    }
  }

  private createEvent(
    group: Group,
    matcher: ServiceMatcher,
    stored: ServiceInfo | undefined,
    service: ServiceInfo
  ): DiscoveryEvent {
    if (stored) {
      if (JSON.stringify(stored) !== JSON.stringify(service)) {
        this.log.info('Service updated', { group: group, old_service: stored, new_service: service });
        return { group, query: matcher.query, service, type: DiscoveryEventType.UPDATED };
      } else {
        this.log.debug('Service unchanged', { group: group, service: service });
        return { group, query: matcher.query, service, type: DiscoveryEventType.UNCHANGED };
      }
    } else {
      this.log.info('New service discovered', { group: group, service: service });
      return { group, query: matcher.query, service, type: DiscoveryEventType.DISCOVERED };
    }
  }

  private async handleEvent(event: DiscoveryEvent): Promise<void> {
    this.services[event.service.uuid] = event.service;

    const handlersForType = this.handlers.get(event.type);

    if (handlersForType) {
      await Promise.all(Array.from(handlersForType).map((handler) => this.executeHandler(handler, event)));
    }
  }

  private async executeHandler(handler: OnDiscoveryEvent, event: DiscoveryEvent): Promise<void> {
    try {
      await handler(event);
    } catch (error: any) {
      this.log.error('Handler failed to process message', { event: event, error: error.message });
    }
  }
}
