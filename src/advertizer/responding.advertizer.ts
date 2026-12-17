import { DefaultAdvertizer } from './default.advertizer';
import { Group, OnMessage, Receiver, Sender, ServiceInfo } from '../hello.types';
import { Logger } from '@effectiverange/typescript-logger';
import { PrefixedGroup } from '../common/prefixed.group';
import { ServiceMatcher } from '../common/service.matcher';
import { ServiceQuerySchema } from '../common/service.schema';

export class RespondingAdvertizer extends DefaultAdvertizer {
  constructor(
    sender: Sender,
    private readonly receiver: Receiver,
    private readonly maxResponseDelay: number = 0.1,
    logger?: Logger
  ) {
    super(sender, logger);
  }

  async start(group: Group, info?: ServiceInfo): Promise<void> {
    await super.start(group, info);
    this.receiver.register(this.onMessage);
    await this.receiver.start(PrefixedGroup.query(group));
  }

  stop(): void {
    this.receiver.deregister(this.onMessage);
    this.receiver.stop();
    super.stop();
  }

  private onMessage: OnMessage = (message: object) => this.handleMessage(message);

  private async handleMessage(message: object): Promise<void> {
    if (this.info) {
      try {
        const query = ServiceQuerySchema.parse(message);
        const matcher = new ServiceMatcher(query);
        this.log.debug('Service query received', { group: this.group, query: query });
        await this.handleQuery(matcher, this.info);
      } catch (error: any) {
        this.log.warn('Invalid service query received', { group: this.group, received: message, error: error.issues });
      }
    }
  }

  private async handleQuery(matcher: ServiceMatcher, info: ServiceInfo): Promise<void> {
    if (matcher.matches(info)) {
      const delay = Math.floor(Math.random() * this.maxResponseDelay * 1000);
      this.log.info('Responding to query', { group: this.group, query: matcher.query, service: info, delay: delay });
      await new Promise((resolve) => setTimeout(resolve, delay));
      await this.advertise(info);
    }
  }
}
