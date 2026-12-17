import { Hello } from '../../src';
import { DefaultAdvertizer } from '../../src/advertizer/default.advertizer';
import { DefaultDiscoverer } from '../../src/discoverer/default.discoverer';
import { RespondingAdvertizer } from '../../src/advertizer/responding.advertizer';
import { ScheduledAdvertizer } from '../../src/advertizer/scheduled.advertizer';
import { ScheduledDiscoverer } from '../../src/discoverer/scheduled.discoverer';

describe('HelloBuilder', () => {
  it('should create a default advertizer', () => {
    // When
    const advertizer = Hello.builder().advertizer().default(false);

    // Then
    expect(advertizer).toBeInstanceOf(DefaultAdvertizer);
    expect(advertizer).not.toBeInstanceOf(RespondingAdvertizer);
  });

  it('should create a responding default advertizer', () => {
    // When
    const advertizer = Hello.builder().advertizer().default();

    // Then
    expect(advertizer).toBeInstanceOf(RespondingAdvertizer);
  });

  it('should create a scheduled advertizer', () => {
    // When
    const advertizer = Hello.builder().advertizer().scheduled(false);

    // Then
    expect(advertizer).toBeInstanceOf(ScheduledAdvertizer);
    const scheduledAdvertizer = advertizer as ScheduledAdvertizer;
    expect(scheduledAdvertizer['advertizer']).not.toBeInstanceOf(RespondingAdvertizer);
  });

  it('should create a responding scheduled advertizer', () => {
    // When
    const advertizer = Hello.builder().advertizer().scheduled();

    // Then
    expect(advertizer).toBeInstanceOf(ScheduledAdvertizer);
    const scheduledAdvertizer = advertizer as ScheduledAdvertizer;
    expect(scheduledAdvertizer['advertizer']).toBeInstanceOf(RespondingAdvertizer);
  });

  it('should create a default discoverer', () => {
    // When
    const discoverer = Hello.builder().discoverer().default();

    // Then
    expect(discoverer).toBeInstanceOf(DefaultDiscoverer);
  });

  it('should create a scheduled discoverer', () => {
    // When
    const discoverer = Hello.builder().discoverer().scheduled();

    // Then
    expect(discoverer).toBeInstanceOf(ScheduledDiscoverer);
  });
});
