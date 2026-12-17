import contract from '../../../docs/ritora-openapi.json?raw';
import { describeContract, type ApiGuide } from './openapi';

/** The contract exactly as it is kept in docs/ritora-openapi.json. */
export function contractText(): string {
  return contract;
}

export function contractGuide(): ApiGuide {
  return describeContract(JSON.parse(contract));
}
