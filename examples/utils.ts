import { createLogger, Logger } from '@effectiverange/typescript-logger';

export function createExampleLogger(application: string): Logger {
  return createLogger({ application, appVersion: '0.0.0', level: 'info' });
}

export function setupShutdown(): Promise<void> {
  return new Promise((resolve) => {
    process.once('SIGINT', resolve);
    process.once('SIGTERM', resolve);
  });
}
