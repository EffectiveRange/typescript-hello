import os from 'node:os';
import winston, { Logger } from 'winston';

const UTC = 'UTC';
const GMT = 'GMT';
const ZERO_OFFSET = '+00:00';

const { combine, timestamp, colorize, printf } = winston.format;
const { Console } = winston.transports;

const timestampFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: UTC,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  fractionalSecondDigits: 3,
  timeZoneName: 'longOffset',
  hour12: false
});

const timeZonedFormat = (): string => {
  const parts = timestampFormatter.formatToParts(new Date());
  const map = Object.fromEntries(
    parts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value])
  );

  const rawOffset = map.timeZoneName ?? UTC;
  const normalizedOffset = rawOffset === UTC || rawOffset === GMT ? ZERO_OFFSET : rawOffset.replace(/^GMT/, '');
  const offset = normalizedOffset === ZERO_OFFSET ? 'Z' : normalizedOffset;

  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}.${map.fractionalSecond ?? '000'} ${offset}`;
};

const consoleFormat = combine(
  colorize({ all: true }),
  timestamp({ format: timeZonedFormat }),
  printf(({ timestamp, level, message, stack, ...meta }) => {
    const contextString = meta['context'] ? ` [${meta['context']}]` : '';
    delete meta['context'];

    const metaString = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';

    return `${timestamp} [${level}]: ${stack || message}${contextString}${metaString}`;
  })
);

export const defaultLogger = winston.createLogger({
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

export type { Logger };

export function childLogger(context: string, logger?: Logger): Logger {
  return (logger ?? defaultLogger).child({ context });
}
