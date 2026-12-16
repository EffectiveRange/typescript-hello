import { DiscoveryEvent, Group, Hello, ServiceQuery } from '../src';
import { defaultLogger as logger } from '../src/logger';
import { setupShutdown } from './utils';

async function main(): Promise<void> {
  const shutdown = setupShutdown();

  // Define the group to discover camera services on
  const group: Group = { name: 'effective-range/sniper', url: 'udp://239.0.1.1:5555' };

  // Define the query to discover matching camera services (name and role are regular expressions)
  const query: ServiceQuery = { name: '.+', role: 'camera' };

  // Use a discoverer to find camera services
  using discoverer = Hello.builder(logger).discoverer().default();

  // Register an event handler to process discovery events
  discoverer.register(async (event: DiscoveryEvent) => {
    logger.info('Service discovery event', { type: event.type, service: event.service });
  });

  // Start the discoverer with the specified group
  await discoverer.start(group);

  // Send a service query to trigger advertisement from matching services
  await discoverer.discover(query);

  await shutdown;
}

main().catch((error) => {
  logger.error('Camera discovery failed', { error });
  process.exitCode = 1;
});
