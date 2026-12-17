import { UUID } from 'node:crypto';
import type { PrefixedGroup } from './common/prefixed.group';

export enum GroupPrefix {
  HELLO = 'hello',
  QUERY = 'query'
}

export type Group = {
  name: string;
  url: string;
};

export type ServiceInfo = {
  uuid: UUID;
  name: string;
  role: string;
  urls: Record<string, string>;
  info?: Record<string, any>;
  address?: string;
};

export type ServiceQuery = {
  name: string;
  role: string;
};

export interface Sender {
  start(group: PrefixedGroup): void;

  stop(): void;

  send(data: object): Promise<void>;

  [Symbol.dispose](): void;
}

export interface OnMessage {
  (data: object): Promise<void>;
}

export interface Receiver {
  start(group: PrefixedGroup): Promise<void>;

  stop(): void;

  register(handler: OnMessage): void;

  deregister(handler: OnMessage): void;

  [Symbol.dispose](): void;
}

export interface Advertizer {
  start(group: Group, info?: ServiceInfo): Promise<void>;

  stop(): void;

  advertise(info?: ServiceInfo, logLevel?: string): Promise<void>;

  [Symbol.dispose](): void;
}

export enum DiscoveryEventType {
  DISCOVERED = 'discovered',
  UNCHANGED = 'unchanged',
  UPDATED = 'updated'
}

export type DiscoveryEvent = {
  group: Group;
  query: ServiceQuery;
  service: ServiceInfo;
  type: DiscoveryEventType;
};

export interface OnDiscoveryEvent {
  (event: DiscoveryEvent): Promise<void>;
}

export interface Discoverer {
  start(group: Group, query?: ServiceQuery): Promise<void>;

  stop(): void;

  discover(query?: ServiceQuery, logLevel?: string): Promise<void>;

  register(handler: OnDiscoveryEvent, types?: Set<DiscoveryEventType>): void;

  deregister(handler: OnDiscoveryEvent, types?: Set<DiscoveryEventType>): void;

  getServices(): Record<UUID, ServiceInfo>;

  [Symbol.dispose](): void;
}

export interface Scheduler<T> {
  scheduleOneShot(data?: T, interval?: number): void;

  schedulePeriodic(data?: T, interval?: number): void;

  cancel(): void;
}
