import { Rule, attr } from './index';
import { isEuMarkedNip } from './euNip';
import { generatePolishNip } from '../generators/nip';

export const nip: Rule = {
  type: 'nip',
  icon: '🏢',
  test: f => !isEuMarkedNip(f) && /(?<![a-z])nip(?![a-z])|tax[_-]?id/i.test(attr(f)),
  generate: () => generatePolishNip(),
};
