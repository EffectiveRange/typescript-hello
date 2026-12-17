import { randomUUID } from 'node:crypto';
import { Group, Hello, ServiceInfo } from '../src';
import { createExampleLogger, setupShutdown } from './utils';

const logger = createExampleLogger('camera-advertising-example');

async function main(): Promise<void> {
  const shutdown = setupShutdown();

  // Define the group to advertise the camera service on
  const group: Group = { name: 'effective-range/sniper', url: 'udp://239.0.1.1:5555' };

  // Define the service information for the camera
  const address = '192.168.1.10';
  const service: ServiceInfo = {
    uuid: randomUUID(),
    name: 'er-sniper-camera-1',
    role: 'camera',
    address,
    urls: {
      api: `grpc://${address}:50051`,
      stream: `http://${address}:8000/video_feed`
    },
    info: {
      site: 'er-sniper-site-1',
      range: 'er-sniper-range-1'
    }
  };

  // Use a scheduled advertizer to periodically announce the camera service
  using advertizer = Hello.builder(logger).advertizer().scheduled();

  // Start the advertizer with the specified group
  await advertizer.start(group);

  // Immediately advertise the service information
  await advertizer.advertise(service);

  // Schedule periodic advertisements every 10 seconds
  advertizer.schedulePeriodic(service, 10);

  logger.info('Advertising camera service, press Ctrl+C to stop', { service: service.name, group: group.name });
  await shutdown;
  logger.info('Shutting down');
}

main().catch((error) => {
  logger.error('Camera service failed', { error });
  process.exitCode = 1;
});
