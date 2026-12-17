import { Hello } from '../../src';
import { DefaultAdvertizer } from '../../src/advertizer/default.advertizer';
import { DefaultDiscoverer } from '../../src/discoverer/default.discoverer';
import { HelloBuilder } from '../../src/hello.builder';
import { RespondingAdvertizer } from '../../src/advertizer/responding.advertizer';
import { ScheduledAdvertizer } from '../../src/advertizer/scheduled.advertizer';
import { ScheduledDiscoverer } from '../../src/discoverer/scheduled.discoverer';
import logger from '../test.logger';

describe('Hello factory', () => {
  it('should create a default advertizer', () => {
    // When
    const advertizer = Hello.defaultAdvertizer(false, undefined, logger);

    // Then
    expect(advertizer).toBeInstanceOf(DefaultAdvertizer);
    expect(advertizer).not.toBeInstanceOf(RespondingAdvertizer);
  });

  it('should create a responding default advertizer', () => {
    // When
    const advertizer = Hello.defaultAdvertizer(true, 0.1, logger);

    // Then
    expect(advertizer).toBeInstanceOf(RespondingAdvertizer);
  });

  it('should create a scheduled advertizer', () => {
    // When
    const advertizer = Hello.scheduledAdvertizer(false, undefined, logger);

    // Then
    expect(advertizer).toBeInstanceOf(ScheduledAdvertizer);
    const scheduledAdvertizer = advertizer as ScheduledAdvertizer;
    expect(scheduledAdvertizer['advertizer']).not.toBeInstanceOf(RespondingAdvertizer);
  });

  it('should create a responding scheduled advertizer', () => {
    // When
    const advertizer = Hello.scheduledAdvertizer(true, 0.1, logger);

    // Then
    expect(advertizer).toBeInstanceOf(ScheduledAdvertizer);
    const scheduledAdvertizer = advertizer as ScheduledAdvertizer;
    expect(scheduledAdvertizer['advertizer']).toBeInstanceOf(RespondingAdvertizer);
  });

  it('should create a default discoverer', () => {
    // When
    const discoverer = Hello.defaultDiscoverer(logger);

    // Then
    expect(discoverer).toBeInstanceOf(DefaultDiscoverer);
  });

  it('should create a scheduled discoverer', () => {
    // When
    const discoverer = Hello.scheduledDiscoverer(logger);

    // Then
    expect(discoverer).toBeInstanceOf(ScheduledDiscoverer);
  });

  it('should create a builder', () => {
    // When
    const builder = Hello.builder(logger);

    // Then
    expect(builder).toBeInstanceOf(HelloBuilder);
  });
});
