/**
 * All linting rules for StoryLint
 * Export all rules as an array for easy registration
 */

import type { LintRule } from '../types';
import { ipAssetRegisteredRule } from './ip-asset-registered';

/**
 * Array of all available linting rules
 * More rules will be added in Day 4
 */
export const allRules: LintRule[] = [
  ipAssetRegisteredRule,
  // More rules coming in Day 4:
  // - error-handler-missing
  // - no-hardcoded-addresses
  // - rpc-url-validated
  // - license-attached
];

/**
 * Export individual rules for direct import
 */
export { ipAssetRegisteredRule };
