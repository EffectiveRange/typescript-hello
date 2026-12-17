import { ServiceInfo, ServiceQuery } from '../hello.types';

export class ServiceMatcher {
  private readonly nameMatcher: RegExp;
  private readonly roleMatcher: RegExp;

  constructor(public readonly query: ServiceQuery) {
    this.nameMatcher = new RegExp(query.name);
    this.roleMatcher = new RegExp(query.role);
  }

  matches(info: ServiceInfo): boolean {
    return this.nameMatcher.test(info.name) && this.roleMatcher.test(info.role);
  }
}
