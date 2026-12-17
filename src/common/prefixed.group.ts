import { Group, GroupPrefix } from '../hello.types';

export class PrefixedGroup implements Group {
  readonly name: string;
  readonly url: string;

  constructor(
    readonly prefix: GroupPrefix,
    readonly group: Group
  ) {
    this.name = `${this.prefix}:${this.group.name}`;
    this.url = group.url;
  }

  static hello(group: Group): PrefixedGroup {
    return new PrefixedGroup(GroupPrefix.HELLO, group);
  }

  static query(group: Group): PrefixedGroup {
    return new PrefixedGroup(GroupPrefix.QUERY, group);
  }
}
