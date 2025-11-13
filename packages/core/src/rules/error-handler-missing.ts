/**
 * Rule: story/error-handler-missing
 * Ensures that all Story SDK calls are wrapped in try/catch blocks
 */

import type { LintRule, LintContext, LintIssue } from '../types';
import { parseTypeScript, findMemberCallExpressions, isInsideTryCatch, getLineNumber } from '../ast-parser';

/**
 * Check if Story SDK calls are properly wrapped in try/catch
 */
export const errorHandlerMissingRule: LintRule = {
  name: 'story/error-handler-missing',
  description: 'All Story SDK calls should be wrapped in try/catch blocks',
  severity: 'error',
  category: 'best-practice',

  check: (context: LintContext): LintIssue[] => {
    const issues: LintIssue[] = [];

    try {
      const ast = parseTypeScript(context.sourceCode);

      // Find all Story SDK method calls that should be wrapped
      const storyMethodPrefixes = [
        'client.ipAsset',
        'client.license',
        'client.royalty',
        'client.permission',
        'client.dispute',
      ];

      const allStoryCalls: Array<{ node: any; path: any; methodName: string }> = [];

      // Collect all Story SDK calls
      for (const prefix of storyMethodPrefixes) {
        // Common methods for each namespace
        const methods = ['register', 'attach', 'mintLicenseTokens', 'payRoyaltyOnBehalf', 'setPermission', 'raiseDispute'];

        for (const method of methods) {
          const memberPath = `${prefix}.${method}`;
          const calls = findMemberCallExpressions(ast, memberPath);

          for (const call of calls) {
            allStoryCalls.push({ ...call, methodName: memberPath });
          }
        }
      }

      // Check each call to see if it's inside a try/catch
      for (const { node, path, methodName } of allStoryCalls) {
        if (!isInsideTryCatch(path)) {
          const { line, column } = getLineNumber(node);

          issues.push({
            ruleName: 'story/error-handler-missing',
            severity: 'error',
            message: `Story SDK call ${methodName}() must be wrapped in a try/catch block`,
            filePath: context.filePath,
            line,
            column,
            suggestion:
              'Wrap Story Protocol SDK calls in try/catch to handle potential errors:\n\n' +
              'try {\n' +
              `  const result = await ${methodName}({ ... });\n` +
              '} catch (error) {\n' +
              '  console.error("Error:", error);\n' +
              '  // Handle error appropriately\n' +
              '}',
          });
        }
      }
    } catch (error) {
      issues.push({
        ruleName: 'story/error-handler-missing',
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
