/**
 * Human-readable output formatter for StoryLint
 * Formats linting results with colors and clear formatting
 */

import chalk from 'chalk';
import type { LintResult, LintIssue } from '@storylint/core';

/**
 * Format lint results in human-readable format with colors
 * @param result - Lint result object
 * @returns Formatted string output
 */
export function formatHumanReadable(result: LintResult): string {
  const lines: string[] = [];

  // Header
  lines.push('');
  lines.push(chalk.blue.bold('═'.repeat(70)));
  lines.push(chalk.blue.bold('  StoryLint Analysis Results'));
  lines.push(chalk.blue.bold('═'.repeat(70)));
  lines.push('');

  // Group issues by file
  const issuesByFile = groupIssuesByFile(result.issues);

  if (Object.keys(issuesByFile).length === 0) {
    lines.push(chalk.green.bold('  ✅ No issues found!'));
    lines.push('');
  } else {
    // Display issues for each file
    for (const [filePath, issues] of Object.entries(issuesByFile)) {
      lines.push(chalk.cyan.bold(`\n  📄 ${filePath}`));
      lines.push(chalk.gray('  ' + '─'.repeat(68)));

      for (const issue of issues) {
        lines.push(formatIssue(issue));
      }
    }
  }

  // Summary
  lines.push('');
  lines.push(chalk.blue.bold('═'.repeat(70)));
  lines.push(chalk.blue.bold('  Summary'));
  lines.push(chalk.blue.bold('═'.repeat(70)));
  lines.push('');

  lines.push(`  Files scanned: ${chalk.bold(result.filesScanned.toString())}`);
  lines.push(`  Duration: ${chalk.bold(result.duration + 'ms')}`);
  lines.push('');

  // Error count
  if (result.errorCount > 0) {
    lines.push(`  ${chalk.red.bold('🔴 Errors:')} ${chalk.red.bold(result.errorCount.toString())}`);
  } else {
    lines.push(`  ${chalk.green('✅ Errors:')} ${chalk.green('0')}`);
  }

  // Warning count
  if (result.warningCount > 0) {
    lines.push(`  ${chalk.yellow.bold('⚠️  Warnings:')} ${chalk.yellow.bold(result.warningCount.toString())}`);
  } else {
    lines.push(`  ${chalk.gray('⚠️  Warnings:')} ${chalk.gray('0')}`);
  }

  // Info count
  if (result.infoCount > 0) {
    lines.push(`  ${chalk.blue('ℹ️  Info:')} ${chalk.blue(result.infoCount.toString())}`);
  } else {
    lines.push(`  ${chalk.gray('ℹ️  Info:')} ${chalk.gray('0')}`);
  }

  lines.push('');

  // Final message
  if (result.errorCount === 0 && result.warningCount === 0) {
    lines.push(chalk.green.bold('  ✨ All checks passed!'));
  } else if (result.errorCount > 0) {
    lines.push(chalk.red.bold('  ❌ Found issues that need attention'));
  } else {
    lines.push(chalk.yellow.bold('  ⚠️  Found warnings to review'));
  }

  lines.push('');
  lines.push(chalk.blue.bold('═'.repeat(70)));
  lines.push('');

  return lines.join('\n');
}

/**
 * Format a single issue with colors
 * @param issue - Lint issue to format
 * @returns Formatted string
 */
function formatIssue(issue: LintIssue): string {
  const lines: string[] = [];

  // Severity indicator with color
  const severityPrefix = getSeverityPrefix(issue.severity);
  const location = chalk.gray(`${issue.line}:${issue.column}`);

  lines.push('');
  lines.push(`  ${severityPrefix} ${chalk.bold(issue.message)}`);
  lines.push(`     ${chalk.gray('at')} ${location} ${chalk.gray('[')}${chalk.cyan(issue.ruleName)}${chalk.gray(']')}`);

  // Show suggestion if available
  if (issue.suggestion) {
    const suggestionLines = issue.suggestion.split('\n').slice(0, 3);
    lines.push(`     ${chalk.gray('💡 Suggestion:')}`);

    for (const line of suggestionLines) {
      if (line.trim()) {
        lines.push(`        ${chalk.gray(line)}`);
      }
    }

    if (issue.suggestion.split('\n').length > 3) {
      lines.push(`        ${chalk.gray('...')}`);
    }
  }

  return lines.join('\n');
}

/**
 * Get severity prefix with appropriate color and emoji
 * @param severity - Severity level
 * @returns Formatted severity string
 */
function getSeverityPrefix(severity: string): string {
  switch (severity) {
    case 'error':
      return chalk.red.bold('🔴 ERROR  ');
    case 'warning':
      return chalk.yellow.bold('⚠️  WARNING');
    case 'info':
      return chalk.blue('ℹ️  INFO   ');
    default:
      return chalk.gray('• INFO   ');
  }
}

/**
 * Group issues by file path
 * @param issues - Array of issues
 * @returns Object mapping file paths to issues
 */
function groupIssuesByFile(issues: LintIssue[]): Record<string, LintIssue[]> {
  const grouped: Record<string, LintIssue[]> = {};

  for (const issue of issues) {
    if (!grouped[issue.filePath]) {
      grouped[issue.filePath] = [];
    }
    grouped[issue.filePath].push(issue);
  }

  // Sort issues within each file by line number
  for (const filePath of Object.keys(grouped)) {
    grouped[filePath].sort((a, b) => {
      if (a.line !== b.line) {
        return a.line - b.line;
      }
      return a.column - b.column;
    });
  }

  return grouped;
}

/**
 * Format a simple progress message
 * @param message - Message to display
 * @returns Formatted string
 */
export function formatProgress(message: string): string {
  return chalk.gray(`  ${message}`);
}

/**
 * Format an error message
 * @param message - Error message
 * @returns Formatted string
 */
export function formatError(message: string): string {
  return chalk.red.bold(`  ❌ Error: ${message}`);
}

/**
 * Format a success message
 * @param message - Success message
 * @returns Formatted string
 */
export function formatSuccess(message: string): string {
  return chalk.green.bold(`  ✅ ${message}`);
}
