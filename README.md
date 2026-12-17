[![CI](https://github.com/EffectiveRange/typescript-hello/actions/workflows/ci.yaml/badge.svg)](https://github.com/EffectiveRange/typescript-hello/actions/workflows/ci.yaml)

# typescript-hello

A service advertizer/discovery protocol library using ZeroMQ.

Services announce themselves on a multicast group (advertizers) and other nodes find them by querying the same group
(discoverers). It is the TypeScript counterpart of [python-hello](https://github.com/EffectiveRange/python-hello).

## Features

- **Advertizer**: announces a `ServiceInfo` (uuid, name, role, URLs, address and free-form info) on a group
    - the `default` advertizer sends an announcement on demand
    - by default it is a responding advertizer: it also listens for queries and answers matching ones after a random
      delay (up to `maxResponseDelay` seconds, default `0.1`), so responses from many services don't collide
    - the `scheduled` advertizer wraps the above and re-advertises periodically or once after a delay
- **Discoverer**: sends a `ServiceQuery` (`name` and `role` are regular expressions) and collects matching services
    - emits `discovered`, `updated` and `unchanged` events to registered handlers (optionally filtered by event type)
    - keeps the discovered services, available through `getServices()`
    - the `scheduled` discoverer re-sends the query periodically or once after a delay
- **Transport**: ZeroMQ RADIO/DISH (draft) sockets, with received messages validated using zod
- **Pluggable logging**: accepts a `Logger` from [@effectiverange/typescript-logger](https://github.com/EffectiveRange/typescript-logger), logs nothing by default
- Resources are released on `stop()` or automatically with `using` (`Symbol.dispose`)

## Installation

The package is published to GitHub Packages. Configure the registry for the `@effectiverange` scope in your project's
`.npmrc`, using a token with the `read:packages` permission:

```
@effectiverange:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

Then install the library (it brings in `@effectiverange/typescript-logger` and winston as dependencies):

```bash
npm install @effectiverange/typescript-hello
```

Requires a platform supported by [zeromq](https://www.npmjs.com/package/zeromq) with draft sockets (RADIO/DISH).

## Usage

### Advertising a service

```ts
import { randomUUID } from 'node:crypto';
import { Hello } from '@effectiverange/typescript-hello';

const group = { name: 'effective-range/sniper', url: 'udp://239.0.1.1:5555' };
const service = {
  uuid: randomUUID(),
  name: 'er-sniper-camera-1',
  role: 'camera',
  urls: { api: 'grpc://192.168.1.10:50051' }
};

using advertizer = Hello.builder().advertizer().scheduled();

await advertizer.start(group);
await advertizer.advertise(service); // announce immediately
advertizer.schedulePeriodic(service, 10); // then every 10 seconds
```

### Discovering services

```ts
import { DiscoveryEventType, Hello } from '@effectiverange/typescript-hello';

const group = { name: 'effective-range/sniper', url: 'udp://239.0.1.1:5555' };

using discoverer = Hello.builder().discoverer().default();

discoverer.register(
  async (event) => {
    console.log(event.type, event.service);
  },
  new Set([DiscoveryEventType.DISCOVERED, DiscoveryEventType.UPDATED])
);

await discoverer.start(group);
await discoverer.discover({ name: '.+', role: 'camera' });
```

### Factory and builder

| Builder                                                                 | Factory                                                    |
| ----------------------------------------------------------------------- | ---------------------------------------------------------- |
| `Hello.builder().advertizer().default(responder?, maxResponseDelay?)`   | `Hello.defaultAdvertizer(responder?, maxResponseDelay?)`   |
| `Hello.builder().advertizer().scheduled(responder?, maxResponseDelay?)` | `Hello.scheduledAdvertizer(responder?, maxResponseDelay?)` |
| `Hello.builder().discoverer().default()`                                | `Hello.defaultDiscoverer()`                                |
| `Hello.builder().discoverer().scheduled()`                              | `Hello.scheduledDiscoverer()`                              |

Pass `responder = false` to get a plain advertizer that doesn't answer queries.

### Scheduling

Scheduled advertizers and discoverers implement `Scheduler`; intervals are in seconds (default `60`):

```ts
advertizer.scheduleOneShot(service, 5); // advertise once after 5 seconds
advertizer.schedulePeriodic(service, 10); // advertise every 10 seconds
advertizer.cancel(); // cancel the pending schedule
```

### Logging

Pass a `Logger` as the last argument of the builder or factory methods. Every component logs through a child logger
with its class name as `context`. Without a logger the library is silent.

```ts
import { createLogger } from '@effectiverange/typescript-logger';

const logger = createLogger({ application: 'my-app', appVersion: '1.0.0', level: 'debug' });

Hello.builder(logger).advertizer().scheduled();
Hello.defaultDiscoverer(logger);
```

## Examples

Runnable examples are in the [examples](examples) directory:

- [camera.advertising.example.ts](examples/camera.advertising.example.ts): advertises a camera service periodically
- [camera.discovery.example.ts](examples/camera.discovery.example.ts): discovers camera services and logs the events

```bash
npm run example:discovery
npm run example:advertising
```

## Development

```bash
export GITHUB_TOKEN=<token with read:packages>
npm install
npm run build
npm run lint
npm test
```
