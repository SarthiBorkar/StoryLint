/**
 * JSON output formatter for StoryLint
 * Formats linting results as JSON for CI/CD integration
 */

import type { LintResult } from '@storylint/core';

/**
 * Format lint results as JSON
 * @param result - Lint result object
 * @param pretty - Whether to pretty-print the JSON (default: true)
 * @returns JSON string
 */
export function formatJSON(result: LintResult, pretty: boolean = true): string {
  const output = {
    version: '1.0',
    timestamp: new Date().toISOString(),
    summary: {
      filesScanned: result.filesScanned,
      duration: result.duration,
      errorCount: result.errorCount,
      warningCount: result.warningCount,
      infoCount: result.infoCount,
      totalIssues: result.issues.length,
    },
    issues: result.issues.map((issue) => ({
      ruleName: issue.ruleName,
      severity: issue.severity,
      message: issue.message,
      filePath: issue.filePath,
      line: issue.line,
      column: issue.column,
      suggestion: issue.suggestion || null,
      codeSnippet: issue.codeSnippet || null,
    })),
    status: result.errorCount === 0 ? (result.warningCount === 0 ? 'pass' : 'warning') : 'fail',
  };

  if (pretty) {
    return JSON.stringify(output, null, 2);
  }

  return JSON.stringify(output);
}

/**
 * Format lint results for GitHub Actions annotations
 * @param result - Lint result object
 * @returns Array of annotation strings
 */
export function formatGitHubActions(result: LintResult): string[] {
  const annotations: string[] = [];

  for (const issue of result.issues) {
    const level = issue.severity === 'error' ? 'error' : 'warning';
    const annotation = `::${level} file=${issue.filePath},line=${issue.line},col=${issue.column}::${issue.message} [${issue.ruleName}]`;
    annotations.push(annotation);
  }

  return annotations;
}
