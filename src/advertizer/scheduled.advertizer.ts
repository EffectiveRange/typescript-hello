import { AbstractScheduler } from '../common/abstract.scheduler';
import { Advertizer, Group, ServiceInfo } from '../hello.types';
import { Logger } from '@effectiverange/typescript-logger';

export class ScheduledAdvertizer extends AbstractScheduler<ServiceInfo> implements Advertizer {
  constructor(
    private readonly advertizer: Advertizer,
    logger?: Logger
  ) {
    super(undefined, logger);
  }

  [Symbol.dispose](): void {
    this.stop();
  }

  async start(group: Group, info?: ServiceInfo): Promise<void> {
    await this.advertizer.start(group, info);
  }

  stop(): void {
    super.cancel();
    this.advertizer.stop();
  }

  async advertise(info?: ServiceInfo, logLevel?: string): Promise<void> {
    await this.advertizer.advertise(info, logLevel);
  }

  protected async execute(data: ServiceInfo | undefined): Promise<void> {
    return this.advertise(data, 'debug');
  }
}
