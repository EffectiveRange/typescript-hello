import os from 'node:os';
import winston from 'winston';

const { combine, timestamp, colorize, printf } = winston.format;
const { Console } = winston.transports;

const consoleFormat = combine(
  colorize({ all: true }),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  printf(({ timestamp, level, message, stack, ...meta }) => {
    const metaString = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';

    return `${timestamp} [${level}]: ${stack || message}${metaString}`;
  })
);

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'debug',
  defaultMeta: {
    hostname: os.hostname(),
    application: 'typescript-hello',
    app_version: process.env.APP_VERSION || 'unknown'
  },
  transports: [
    new Console({
      format: consoleFormat
    })
  ]
});

export default logger;
