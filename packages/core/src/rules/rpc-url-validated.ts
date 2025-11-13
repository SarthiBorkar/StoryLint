/**
 * Rule: story/rpc-url-validated
 * Ensures that StoryClient is configured with a valid RPC URL transport
 */

import type { LintRule, LintContext, LintIssue } from '../types';
import { parseTypeScript, findCallExpressions, getLineNumber } from '../ast-parser';
import traverse from '@babel/traverse';
import * as t from '@babel/types';

/**
 * Check if StoryClient is configured with transport
 */
export const rpcUrlValidatedRule: LintRule = {
  name: 'story/rpc-url-validated',
  description: 'StoryClient must be configured with a valid RPC transport',
  severity: 'error',
  category: 'story-protocol',

  check: (context: LintContext): LintIssue[] => {
    const issues: LintIssue[] = [];

    try {
      const ast = parseTypeScript(context.sourceCode);

      // Find all StoryClient constructor calls
      traverse(ast, {
        NewExpression(path) {
          const { node } = path;

          // Check if this is a StoryClient instantiation
          if (t.isIdentifier(node.callee) && node.callee.name === 'StoryClient') {
            const { line, column } = getLineNumber(node);

            // Check if there are any arguments
            if (node.arguments.length === 0) {
              issues.push({
                ruleName: 'story/rpc-url-validated',
                severity: 'error',
                message: 'StoryClient must be initialized with a configuration object including transport',
                filePath: context.filePath,
                line,
                column,
                suggestion:
                  'Provide a configuration object with transport:\n\n' +
                  'import { http } from "viem";\n' +
                  'import { StoryClient } from "@story-protocol/core-sdk";\n\n' +
                  'const client = new StoryClient({\n' +
                  '  transport: http(process.env.RPC_PROVIDER_URL),\n' +
                  '  chainId: "iliad", // or "mainnet"\n' +
                  '});',
              });
              return;
            }

            // Check if the first argument is an object
            const configArg = node.arguments[0];

            if (t.isObjectExpression(configArg)) {
              // Check if 'transport' property exists
              const hasTransport = configArg.properties.some((prop) => {
                if (t.isObjectProperty(prop) && t.isIdentifier(prop.key)) {
                  return prop.key.name === 'transport';
                }
                return false;
              });

              if (!hasTransport) {
                issues.push({
                  ruleName: 'story/rpc-url-validated',
                  severity: 'error',
                  message: 'StoryClient configuration must include a "transport" property',
                  filePath: context.filePath,
                  line,
                  column,
                  suggestion:
                    'Add a transport property to the configuration:\n\n' +
                    'import { http } from "viem";\n\n' +
                    'const client = new StoryClient({\n' +
                    '  transport: http(process.env.RPC_PROVIDER_URL),\n' +
                    '  chainId: "iliad",\n' +
                    '});',
                });
              }

              // Also check for chainId
              const hasChainId = configArg.properties.some((prop) => {
                if (t.isObjectProperty(prop) && t.isIdentifier(prop.key)) {
                  return prop.key.name === 'chainId' || prop.key.name === 'chain';
                }
                return false;
              });

              if (!hasChainId) {
                issues.push({
                  ruleName: 'story/rpc-url-validated',
                  severity: 'warning',
                  message: 'StoryClient configuration should include a "chainId" property',
                  filePath: context.filePath,
                  line,
                  column,
                  suggestion:
                    'Specify the chain ID:\n\n' +
                    'const client = new StoryClient({\n' +
                    '  transport: http(process.env.RPC_PROVIDER_URL),\n' +
                    '  chainId: "iliad", // or "mainnet"\n' +
                    '});',
                });
              }
            } else if (t.isIdentifier(configArg) || t.isMemberExpression(configArg)) {
              // Configuration is passed as a variable - we can't validate it statically
              // Issue a warning
              issues.push({
                ruleName: 'story/rpc-url-validated',
                severity: 'info',
                message: 'StoryClient configuration is passed as a variable. Ensure it includes "transport" and "chainId" properties.',
                filePath: context.filePath,
                line,
                column,
                suggestion: 'When using a config variable, make sure it includes:\n- transport: http(rpcUrl)\n- chainId: "iliad" or "mainnet"',
              });
            } else {
              // Empty object or other expression
              issues.push({
                ruleName: 'story/rpc-url-validated',
                severity: 'error',
                message: 'StoryClient requires proper configuration with transport and chainId',
                filePath: context.filePath,
                line,
                column,
                suggestion: 'Provide a valid configuration object with transport and chainId properties.',
              });
            }
          }
        },
      });
    } catch (error) {
      issues.push({
        ruleName: 'story/rpc-url-validated',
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
