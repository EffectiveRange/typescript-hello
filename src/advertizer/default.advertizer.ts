import { Advertizer, Group, Sender, ServiceInfo } from '../hello.types';
import { childLogger, Logger } from '@effectiverange/typescript-logger';
import { PrefixedGroup } from '../common/prefixed.group';

export class DefaultAdvertizer implements Advertizer {
  protected readonly log: Logger;
  protected group: Group | null = null;
  protected info: ServiceInfo | null = null;

  constructor(
    private readonly sender: Sender,
    logger?: Logger
  ) {
    this.log = childLogger(this.constructor.name, logger);
  }

  [Symbol.dispose](): void {
    this.stop();
  }

  async start(group: Group, info?: ServiceInfo): Promise<void> {
    this.sender.start(PrefixedGroup.hello(group));
    this.group = group;
    this.info = info || null;
  }

  stop(): void {
    this.group = null;
    this.sender.stop();
  }

  async advertise(info?: ServiceInfo, logLevel?: string): Promise<void> {
    if (this.group) {
      if (info) {
        this.info = info;
      }
      if (this.info) {
        await this.sender.send(this.info);
        this.log.log(logLevel || 'info', 'Service advertised', { service: this.info, group: this.group });
      } else {
        this.log.warn('Cannot advertise service, no service info to advertise', { group: this.group.name });
      }
    } else {
      this.log.warn('Cannot advertise service, advertizer not started', { service: this.info });
    }
  }
}
