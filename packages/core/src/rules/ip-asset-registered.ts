/**
 * Rule: story/ip-asset-registered
 * Ensures that IP assets are registered before calling license.attach() or other operations
 */

import type { LintRule, LintContext, LintIssue } from '../types';
import { parseTypeScript, findMemberCallExpressions, isFunctionCalledBefore, getLineNumber } from '../ast-parser';

/**
 * Check if IP asset registration is called before license operations
 */
export const ipAssetRegisteredRule: LintRule = {
  name: 'story/ip-asset-registered',
  description: 'IP Asset must be registered before calling license operations',
  severity: 'error',
  category: 'story-protocol',

  check: (context: LintContext): LintIssue[] => {
    const issues: LintIssue[] = [];

    try {
      // Parse the source code
      const ast = parseTypeScript(context.sourceCode);

      // Find all calls to client.license.attach()
      const licenseAttachCalls = findMemberCallExpressions(ast, 'client.license.attach');

      // Find all calls to client.license.mintLicenseTokens()
      const mintLicenseTokensCalls = findMemberCallExpressions(ast, 'client.license.mintLicenseTokens');

      // Find all calls to client.royalty.* methods
      const royaltyPayCalls = findMemberCallExpressions(ast, 'client.royalty.payRoyaltyOnBehalf');

      // Combine all operations that require prior IP registration
      const operationsThatNeedRegistration = [
        ...licenseAttachCalls,
        ...mintLicenseTokensCalls,
        ...royaltyPayCalls,
      ];

      // Check if register was called in the file
      const registerCalls = findMemberCallExpressions(ast, 'client.ipAsset.register');
      const hasRegistration = registerCalls.length > 0;

      // For each operation, check if registration exists
      for (const { node, path } of operationsThatNeedRegistration) {
        if (!hasRegistration) {
          const { line, column } = getLineNumber(node);

          // Determine which operation was called
          let operationName = 'license operation';
          if (licenseAttachCalls.some((call) => call.node === node)) {
            operationName = 'license.attach()';
          } else if (mintLicenseTokensCalls.some((call) => call.node === node)) {
            operationName = 'license.mintLicenseTokens()';
          } else if (royaltyPayCalls.some((call) => call.node === node)) {
            operationName = 'royalty.payRoyaltyOnBehalf()';
          }

          issues.push({
            ruleName: 'story/ip-asset-registered',
            severity: 'error',
            message: `IP Asset must be registered before calling ${operationName}`,
            filePath: context.filePath,
            line,
            column,
            suggestion: 'Call client.ipAsset.register() before performing license or royalty operations. Example:\n\n' +
              'const ipId = await client.ipAsset.register({\n' +
              '  nftContract: "0x...",\n' +
              '  tokenId: "1"\n' +
              '});\n\n' +
              'Then use the returned ipId in subsequent operations.',
          });
        }
      }

      // Additional check: Verify order within the same file
      // If both register and attach exist, make sure register comes first
      if (hasRegistration && licenseAttachCalls.length > 0) {
        const registerCallsFirst = isFunctionCalledBefore(ast, 'register', 'attach');

        if (!registerCallsFirst) {
          for (const { node } of licenseAttachCalls) {
            const { line, column } = getLineNumber(node);

            issues.push({
              ruleName: 'story/ip-asset-registered',
              severity: 'warning',
              message: 'license.attach() should be called after client.ipAsset.register()',
              filePath: context.filePath,
              line,
              column,
              suggestion: 'Ensure that client.ipAsset.register() is called before client.license.attach() in the execution flow.',
            });
          }
        }
      }
    } catch (error) {
      // If parsing fails, return an issue
      issues.push({
        ruleName: 'story/ip-asset-registered',
        severity: 'error',
        message: `Failed to parse file: ${error instanceof Error ? error.message : String(error)}`,
        filePath: context.filePath,
        line: 0,
        column: 0,
      });
    }

    return issues;
  },
};
