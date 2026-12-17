import { UUID } from 'node:crypto';
import { AbstractScheduler } from '../common/abstract.scheduler';
import { Discoverer, DiscoveryEventType, Group, OnDiscoveryEvent, ServiceInfo, ServiceQuery } from '../hello.types';
import { Logger } from '@effectiverange/typescript-logger';

export class ScheduledDiscoverer extends AbstractScheduler<ServiceQuery> implements Discoverer {
  constructor(
    private readonly discoverer: Discoverer,
    logger?: Logger
  ) {
    super(undefined, logger);
  }

  [Symbol.dispose](): void {
    this.stop();
  }

  async start(group: Group, query?: ServiceQuery): Promise<void> {
    await this.discoverer.start(group, query);
  }

  stop(): void {
    super.cancel();
    this.discoverer.stop();
  }

  async discover(info?: ServiceQuery, logLevel?: string): Promise<void> {
    await this.discoverer.discover(info, logLevel);
  }

  register(handler: OnDiscoveryEvent, types?: Set<DiscoveryEventType>): void {
    this.discoverer.register(handler, types);
  }

  deregister(handler: OnDiscoveryEvent, types?: Set<DiscoveryEventType>): void {
    this.discoverer.deregister(handler, types);
  }

  getServices(): Record<UUID, ServiceInfo> {
    return this.discoverer.getServices();
  }

  protected async execute(data: ServiceQuery | undefined): Promise<void> {
    return this.discover(data, 'debug');
  }
}
