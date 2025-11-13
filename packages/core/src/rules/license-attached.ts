/**
 * Rule: story/license-attached
 * Ensures that licenses are attached to IP assets before minting license tokens
 */

import type { LintRule, LintContext, LintIssue } from '../types';
import { parseTypeScript, findMemberCallExpressions, isFunctionCalledBefore, getLineNumber } from '../ast-parser';

/**
 * Check if licenses are attached before minting license tokens
 */
export const licenseAttachedRule: LintRule = {
  name: 'story/license-attached',
  description: 'IP Assets should have licenses attached before minting license tokens',
  severity: 'warning',
  category: 'story-protocol',

  check: (context: LintContext): LintIssue[] => {
    const issues: LintIssue[] = [];

    try {
      const ast = parseTypeScript(context.sourceCode);

      // Find all calls to client.license.mintLicenseTokens()
      const mintLicenseTokensCalls = findMemberCallExpressions(ast, 'client.license.mintLicenseTokens');

      // Find all calls to client.license.attach()
      const attachCalls = findMemberCallExpressions(ast, 'client.license.attach');
      const hasLicenseAttach = attachCalls.length > 0;

      // For each mintLicenseTokens call, check if license.attach was called
      for (const { node } of mintLicenseTokensCalls) {
        const { line, column } = getLineNumber(node);

        if (!hasLicenseAttach) {
          issues.push({
            ruleName: 'story/license-attached',
            severity: 'warning',
            message: 'Minting license tokens without attaching a license first may fail',
            filePath: context.filePath,
            line,
            column,
            suggestion:
              'Attach a license to the IP asset before minting tokens:\n\n' +
              '// First, attach license terms to the IP\n' +
              'await client.license.attach({\n' +
              '  ipId: "0x...",\n' +
              '  licenseTermIds: ["0x..."],\n' +
              '});\n\n' +
              '// Then, mint license tokens\n' +
              'await client.license.mintLicenseTokens({\n' +
              '  licenseTermsId: "0x...",\n' +
              '  licensorIpId: "0x...",\n' +
              '  amount: 1,\n' +
              '});',
          });
        } else {
          // Check if attach is called before mintLicenseTokens
          const attachCalledFirst = isFunctionCalledBefore(ast, 'attach', 'mintLicenseTokens');

          if (!attachCalledFirst) {
            issues.push({
              ruleName: 'story/license-attached',
              severity: 'warning',
              message: 'license.mintLicenseTokens() should be called after license.attach()',
              filePath: context.filePath,
              line,
              column,
              suggestion: 'Ensure license.attach() is called before license.mintLicenseTokens() in the execution flow.',
            });
          }
        }
      }

      // Additional check: Warn if there's no license attachment at all in files that do IP operations
      const registerCalls = findMemberCallExpressions(ast, 'client.ipAsset.register');
      const hasIPRegistration = registerCalls.length > 0;

      if (hasIPRegistration && !hasLicenseAttach && mintLicenseTokensCalls.length === 0) {
        // IP is registered but no license operations - this is informational
        if (registerCalls.length > 0) {
          const { line, column } = getLineNumber(registerCalls[0].node);

          issues.push({
            ruleName: 'story/license-attached',
            severity: 'info',
            message: 'IP Asset is registered but no license is attached. Consider attaching license terms.',
            filePath: context.filePath,
            line,
            column,
            suggestion:
              'After registering an IP asset, attach license terms:\n\n' +
              'await client.license.attach({\n' +
              '  ipId: registeredIpId,\n' +
              '  licenseTermIds: [licenseTermsId],\n' +
              '});',
          });
        }
      }
    } catch (error) {
      issues.push({
        ruleName: 'story/license-attached',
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
