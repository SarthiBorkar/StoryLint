/**
 * All linting rules for StoryLint
 * Export all rules as an array for easy registration
 */

import type { LintRule } from '../types';
import { ipAssetRegisteredRule } from './ip-asset-registered';
import { errorHandlerMissingRule } from './error-handler-missing';
import { noHardcodedAddressesRule } from './no-hardcoded-addresses';
import { rpcUrlValidatedRule } from './rpc-url-validated';
import { licenseAttachedRule } from './license-attached';

/**
 * Array of all available linting rules
 * Phase 1 includes 5 core rules
 */
export const allRules: LintRule[] = [
  ipAssetRegisteredRule,
  errorHandlerMissingRule,
  noHardcodedAddressesRule,
  rpcUrlValidatedRule,
  licenseAttachedRule,
];

/**
 * Export individual rules for direct import
 */
export {
  ipAssetRegisteredRule,
  errorHandlerMissingRule,
  noHardcodedAddressesRule,
  rpcUrlValidatedRule,
  licenseAttachedRule,
};
