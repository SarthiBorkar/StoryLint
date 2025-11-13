/**
 * Rule: story/no-hardcoded-addresses
 * Prevents hardcoded Ethereum addresses in code
 */

import type { LintRule, LintContext, LintIssue } from '../types';
import { parseTypeScript, findStringLiterals } from '../ast-parser';

/**
 * Regular expression to match Ethereum addresses (0x followed by 40 hex characters)
 */
const ETHEREUM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

/**
 * Check for hardcoded Ethereum addresses
 */
export const noHardcodedAddressesRule: LintRule = {
  name: 'story/no-hardcoded-addresses',
  description: 'Ethereum addresses should not be hardcoded in the source code',
  severity: 'error',
  category: 'security',

  check: (context: LintContext): LintIssue[] => {
    const issues: LintIssue[] = [];

    try {
      const ast = parseTypeScript(context.sourceCode);

      // Find all string literals matching Ethereum address pattern
      const addressMatches = findStringLiterals(ast, ETHEREUM_ADDRESS_PATTERN);

      for (const match of addressMatches) {
        // Check if this looks like a real address (not all zeros or ones)
        const isAllZeros = /^0x0+$/.test(match.value);
        const isAllOnes = /^0x[fF]+$/.test(match.value);
        const isTestAddress = /^0x(0{40}|1{40}|[fF]{40})$/.test(match.value);

        // Skip obvious test addresses, but flag others
        if (!isTestAddress && !isAllZeros && !isAllOnes) {
          issues.push({
            ruleName: 'story/no-hardcoded-addresses',
            severity: 'error',
            message: `Hardcoded Ethereum address detected: ${match.value}`,
            filePath: context.filePath,
            line: match.line,
            column: match.column,
            suggestion:
              'Use environment variables or configuration files for addresses:\n\n' +
              '// ✅ Good: Use environment variables\n' +
              'const address = process.env.NFT_CONTRACT_ADDRESS;\n\n' +
              '// ✅ Good: Load from config\n' +
              'const address = config.contracts.nftAddress;\n\n' +
              '// ❌ Bad: Hardcoded address\n' +
              `const address = "${match.value}";`,
            codeSnippet: match.value,
          });
        }
      }

      // Also check for common variable names that might contain addresses
      const suspiciousPatterns = [
        /0x[a-fA-F0-9]{8,}/,  // Partial addresses or other hex strings
      ];

      for (const pattern of suspiciousPatterns) {
        const matches = findStringLiterals(ast, pattern);

        for (const match of matches) {
          // Only flag if it looks like it could be an address fragment
          if (match.value.length >= 10 && match.value.startsWith('0x')) {
            // Check if it's not already flagged as a full address
            const alreadyFlagged = addressMatches.some(
              (addr) => addr.line === match.line && addr.column === match.column
            );

            if (!alreadyFlagged) {
              issues.push({
                ruleName: 'story/no-hardcoded-addresses',
                severity: 'warning',
                message: `Potential hardcoded address fragment detected: ${match.value}`,
                filePath: context.filePath,
                line: match.line,
                column: match.column,
                suggestion: 'If this is an address or address fragment, consider using environment variables or a configuration file.',
                codeSnippet: match.value,
              });
            }
          }
        }
      }
    } catch (error) {
      issues.push({
        ruleName: 'story/no-hardcoded-addresses',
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
