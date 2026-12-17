import { Radio } from 'zeromq/draft.js';
import { Sender } from '../hello.types';
import { childLogger, Logger } from '@effectiverange/typescript-logger';
import { PrefixedGroup } from '../common/prefixed.group';

export class RadioSender implements Sender {
  protected readonly log: Logger;
  private group: PrefixedGroup | null;

  constructor(
    private readonly radio: Radio,
    logger?: Logger
  ) {
    this.log = childLogger(this.constructor.name, logger);
    this.group = null;
  }

  [Symbol.dispose](): void {
    this.stop();
  }

  start(group: PrefixedGroup): void {
    if (this.group) {
      throw new Error('Sender already started');
    }

    try {
      this.radio.connect(group.url);
      this.group = group;
      this.log.debug('Sender started', { url: group.url, group: group.name });
    } catch (error: any) {
      this.log.error('Failed to start sender', { url: group.url, group: group.name, error: error.message });
      throw error;
    }
  }

  stop(): void {
    try {
      this.radio.close();
      this.group = null;
      this.log.debug('Sender stopped');
    } catch (error: any) {
      this.log.error('Failed to stop sender', { error: error.message });
      throw error;
    }
  }

  async send(data: object): Promise<void> {
    if (this.group) {
      try {
        const message = JSON.stringify(data);
        await this.radio.send(message, { group: this.group.name });
        this.log.debug('Message sent', { group: this.group.name, data: data });
      } catch (error: any) {
        this.log.error('Failed to send message', { group: this.group.name, data: data, error: error.message });
      }
    } else {
      this.log.warn('Cannot send message, sender not started', { data: data });
    }
  }
}
