/**
 * AST Parser for StoryLint
 * Uses Babel to parse TypeScript/JavaScript code and traverse the AST
 */

import { parse, ParserOptions } from '@babel/parser';
import traverse, { NodePath } from '@babel/traverse';
import * as t from '@babel/types';

/**
 * Default parser options for TypeScript/JavaScript
 */
const DEFAULT_PARSER_OPTIONS: ParserOptions = {
  sourceType: 'module',
  plugins: [
    'typescript',
    'jsx',
    'decorators-legacy',
    'classProperties',
    'objectRestSpread',
    'asyncGenerators',
    'dynamicImport',
    'optionalChaining',
    'nullishCoalescingOperator',
  ],
};

/**
 * Parse TypeScript or JavaScript source code into an AST
 * @param sourceCode - The source code to parse
 * @param options - Optional parser options
 * @returns Parsed AST
 * @throws Error if parsing fails
 */
export function parseTypeScript(
  sourceCode: string,
  options: Partial<ParserOptions> = {}
): t.File {
  try {
    return parse(sourceCode, {
      ...DEFAULT_PARSER_OPTIONS,
      ...options,
    });
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to parse source code: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Find all call expressions matching a specific function name
 * @param ast - The AST to search
 * @param functionName - Name of the function to find (e.g., 'register', 'attach')
 * @returns Array of call expression nodes with their paths
 */
export function findCallExpressions(
  ast: t.File,
  functionName: string
): Array<{ node: t.CallExpression; path: NodePath<t.CallExpression> }> {
  const callExpressions: Array<{ node: t.CallExpression; path: NodePath<t.CallExpression> }> = [];

  traverse(ast, {
    CallExpression(path) {
      const { node } = path;

      // Handle direct function calls: functionName()
      if (t.isIdentifier(node.callee) && node.callee.name === functionName) {
        callExpressions.push({ node, path });
        return;
      }

      // Handle member expressions: obj.functionName()
      if (t.isMemberExpression(node.callee)) {
        if (t.isIdentifier(node.callee.property) && node.callee.property.name === functionName) {
          callExpressions.push({ node, path });
        }
      }
    },
  });

  return callExpressions;
}

/**
 * Find all call expressions matching a member path (e.g., 'client.ipAsset.register')
 * @param ast - The AST to search
 * @param memberPath - Dot-separated path (e.g., 'client.license.attach')
 * @returns Array of call expression nodes with their paths
 */
export function findMemberCallExpressions(
  ast: t.File,
  memberPath: string
): Array<{ node: t.CallExpression; path: NodePath<t.CallExpression> }> {
  const parts = memberPath.split('.');
  const callExpressions: Array<{ node: t.CallExpression; path: NodePath<t.CallExpression> }> = [];

  traverse(ast, {
    CallExpression(path) {
      const { node } = path;

      if (matchesMemberPath(node.callee, parts)) {
        callExpressions.push({ node, path });
      }
    },
  });

  return callExpressions;
}

/**
 * Helper to check if a node matches a member path
 */
function matchesMemberPath(node: t.Node, parts: string[]): boolean {
  if (parts.length === 1) {
    return t.isIdentifier(node) && node.name === parts[0];
  }

  if (t.isMemberExpression(node)) {
    const property = node.property;
    const lastPart = parts[parts.length - 1];

    if (t.isIdentifier(property) && property.name === lastPart) {
      return matchesMemberPath(node.object, parts.slice(0, -1));
    }
  }

  return false;
}

/**
 * Find all import declarations from a specific module
 * @param ast - The AST to search
 * @param moduleName - Name of the module (e.g., '@story-protocol/core-sdk')
 * @returns Array of import declaration nodes
 */
export function findImports(
  ast: t.File,
  moduleName: string
): Array<{ node: t.ImportDeclaration; path: NodePath<t.ImportDeclaration> }> {
  const imports: Array<{ node: t.ImportDeclaration; path: NodePath<t.ImportDeclaration> }> = [];

  traverse(ast, {
    ImportDeclaration(path) {
      const { node } = path;

      if (node.source.value === moduleName) {
        imports.push({ node, path });
      }
    },
  });

  return imports;
}

/**
 * Get the line and column number from an AST node
 * @param node - The AST node
 * @returns Object with line and column, or defaults if not available
 */
export function getLineNumber(node: t.Node): { line: number; column: number } {
  if (node.loc) {
    return {
      line: node.loc.start.line,
      column: node.loc.start.column,
    };
  }

  return { line: 0, column: 0 };
}

/**
 * Check if a node is inside a try-catch block
 * @param path - Node path to check
 * @returns True if inside a try block
 */
export function isInsideTryCatch(path: NodePath): boolean {
  let currentPath: NodePath | null = path;

  while (currentPath) {
    if (t.isTryStatement(currentPath.node)) {
      return true;
    }
    currentPath = currentPath.parentPath;
  }

  return false;
}

/**
 * Check if a specific function was called before another in the same scope
 * @param ast - The AST to search
 * @param beforeFn - Function that should be called first (e.g., 'register')
 * @param afterFn - Function that should be called after (e.g., 'attach')
 * @returns True if beforeFn is called before afterFn
 */
export function isFunctionCalledBefore(
  ast: t.File,
  beforeFn: string,
  afterFn: string
): boolean {
  let beforeFound = false;
  let orderViolation = false;

  traverse(ast, {
    CallExpression(path) {
      const { node } = path;

      // Check if this is a call to afterFn
      if (matchesFunctionName(node.callee, afterFn)) {
        if (!beforeFound) {
          orderViolation = true;
        }
      }

      // Check if this is a call to beforeFn
      if (matchesFunctionName(node.callee, beforeFn)) {
        beforeFound = true;
      }
    },
  });

  return beforeFound && !orderViolation;
}

/**
 * Helper to match function names in call expressions
 */
function matchesFunctionName(callee: t.Expression | t.V8IntrinsicIdentifier, functionName: string): boolean {
  if (t.isIdentifier(callee) && callee.name === functionName) {
    return true;
  }

  if (t.isMemberExpression(callee)) {
    if (t.isIdentifier(callee.property) && callee.property.name === functionName) {
      return true;
    }
  }

  return false;
}

/**
 * Extract string literals matching a pattern
 * @param ast - The AST to search
 * @param pattern - Regular expression pattern to match
 * @returns Array of matching string literals with their locations
 */
export function findStringLiterals(
  ast: t.File,
  pattern: RegExp
): Array<{ value: string; line: number; column: number; node: t.StringLiteral }> {
  const matches: Array<{ value: string; line: number; column: number; node: t.StringLiteral }> = [];

  traverse(ast, {
    StringLiteral(path) {
      const { node } = path;

      if (pattern.test(node.value)) {
        const { line, column } = getLineNumber(node);
        matches.push({ value: node.value, line, column, node });
      }
    },
  });

  return matches;
}

/**
 * Get the source code snippet for a node
 * @param sourceCode - Original source code
 * @param node - AST node
 * @returns Code snippet as string
 */
export function getCodeSnippet(sourceCode: string, node: t.Node): string {
  if (!node.loc) {
    return '';
  }

  const lines = sourceCode.split('\n');
  const startLine = node.loc.start.line - 1;
  const endLine = node.loc.end.line - 1;

  if (startLine === endLine) {
    return lines[startLine].substring(node.loc.start.column, node.loc.end.column);
  }

  const snippet = lines.slice(startLine, endLine + 1);
  return snippet.join('\n');
}
