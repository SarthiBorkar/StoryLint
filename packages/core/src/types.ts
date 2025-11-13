/**
 * Type definitions for StoryLint
 * Core interfaces and types used throughout the application
 */

/**
 * Severity level for linting issues
 */
export type Severity = 'error' | 'warning' | 'info';

/**
 * Represents a linting issue found in the code
 */
export interface LintIssue {
  /** Name of the rule that triggered this issue */
  ruleName: string;
  /** Severity level of the issue */
  severity: Severity;
  /** Human-readable message describing the issue */
  message: string;
  /** File path where the issue was found */
  filePath: string;
  /** Line number where the issue occurs */
  line: number;
  /** Column number where the issue occurs */
  column: number;
  /** Suggested fix or recommendation */
  suggestion?: string;
  /** Code snippet showing the problematic code */
  codeSnippet?: string;
}

/**
 * Context provided to each linting rule
 */
export interface LintContext {
  /** Path to the file being linted */
  filePath: string;
  /** Source code content */
  sourceCode: string;
  /** Configuration object */
  config: StoryLintConfig;
  /** Abstract Syntax Tree (AST) of the source code */
  ast?: any;
}

/**
 * Interface that all linting rules must implement
 */
export interface LintRule {
  /** Unique name of the rule (e.g., 'story/ip-asset-registered') */
  name: string;
  /** Human-readable description of what this rule checks */
  description: string;
  /** Default severity level */
  severity: Severity;
  /** Category of the rule */
  category: 'story-protocol' | 'best-practice' | 'security';
  /**
   * Check function that analyzes code and returns issues
   * @param context - The linting context
   * @returns Array of issues found, or empty array if no issues
   */
  check: (context: LintContext) => Promise<LintIssue[]> | LintIssue[];
  /**
   * Optional autofix function
   * @param context - The linting context
   * @param issue - The issue to fix
   * @returns Fixed source code, or null if cannot be auto-fixed
   */
  fix?: (context: LintContext, issue: LintIssue) => Promise<string | null> | string | null;
}

/**
 * Configuration for StoryLint
 */
export interface StoryLintConfig {
  /** Configuration version */
  version: string;
  /** Network to use (mainnet, testnet, etc.) */
  network?: string;
  /** RPC provider URL */
  rpcProvider?: string;
  /** Rule configuration - maps rule name to severity or 'off' */
  rules: Record<string, Severity | 'off'>;
  /** Whether to enable automatic fixing */
  autoFix?: boolean;
  /** Files/patterns to exclude from linting */
  exclude?: string[];
  /** Files/patterns to include in linting */
  include?: string[];
}

/**
 * Options for the analyze command
 */
export interface AnalyzeOptions {
  /** Path to analyze (file or directory) */
  path: string;
  /** Configuration file path */
  config?: string;
  /** Output format */
  format?: 'human' | 'json';
  /** Exit with non-zero code if errors found */
  failOnError?: boolean;
  /** Output file path */
  output?: string;
  /** Fix issues automatically */
  fix?: boolean;
}

/**
 * Result of running the linter
 */
export interface LintResult {
  /** All issues found */
  issues: LintIssue[];
  /** Number of files scanned */
  filesScanned: number;
  /** Number of errors */
  errorCount: number;
  /** Number of warnings */
  warningCount: number;
  /** Number of info messages */
  infoCount: number;
  /** Total time taken in milliseconds */
  duration: number;
}
