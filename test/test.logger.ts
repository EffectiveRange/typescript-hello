import { createLogger } from '@effectiverange/typescript-logger';

export const logger = createLogger({
  application: 'typescript-hello',
  appVersion: '0.0.0',
  level: 'debug'
});

export default logger;
