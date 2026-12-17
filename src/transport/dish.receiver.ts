import { Dish } from 'zeromq/draft.js';
import { OnMessage, Receiver } from '../hello.types';
import { childLogger, Logger } from '@effectiverange/typescript-logger';
import { PrefixedGroup } from '../common/prefixed.group';

export class DishReceiver implements Receiver {
  protected readonly log: Logger;
  private readonly handlers: Set<OnMessage>;
  private group: PrefixedGroup | null;

  constructor(
    private readonly dish: Dish,
    logger?: Logger
  ) {
    this.log = childLogger(this.constructor.name, logger);
    this.handlers = new Set<OnMessage>();
    this.group = null;
  }

  [Symbol.dispose](): void {
    this.stop();
  }

  async start(group: PrefixedGroup): Promise<void> {
    if (this.group) {
      throw new Error('Receiver already started');
    }

    try {
      await this.dish.bind(group.url);
      this.dish.join(group.name);
      this.group = group;

      this.receiveLoop().catch((error: any) => {
        this.log.error('Receive loop error', { error: error.message });
      });

      this.log.debug('Receiver started', { url: group.url, group: group.name });
    } catch (error: any) {
      this.log.error('Failed to start receiver', { url: group.url, group: group.name, error: error.message });
      throw error;
    }
  }

  stop(): void {
    try {
      this.dish.close();
      this.group = null;
      this.log.debug('Receiver stopped');
    } catch (error: any) {
      this.log.error('Failed to stop receiver', { error: error.message });
      throw error;
    }
  }

  register(handler: OnMessage): void {
    this.handlers.add(handler);
  }

  deregister(handler: OnMessage): void {
    this.handlers.delete(handler);
  }

  private async receiveLoop(): Promise<void> {
    for await (const [received] of this.dish) {
      const message = received.toString();
      let data: object;

      try {
        data = JSON.parse(message);
        this.log.debug('Message received', { data: data });
      } catch (error: any) {
        this.log.error('Failed to parse message', { data: message, error: error.message });
        continue;
      }

      Array.from(this.handlers).map((handler) => this.executeHandler(handler, data));
    }
  }

  private async executeHandler(handler: OnMessage, data: object): Promise<void> {
    try {
      await handler(data);
    } catch (error: any) {
      this.log.error('Handler failed to process message', { data: data, error: error.message });
    }
  }
}
