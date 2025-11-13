/**
 * Analyze command implementation for StoryLint
 * Scans files and runs linting rules
 */

import { readFileSync, writeFileSync } from 'fs';
import { RuleEngine, allRules, getConfig, type LintIssue, type LintResult } from '@storylint/core';
import { scanFiles, getFileSummary } from '../utils/file-scanner';
import { formatHumanReadable, formatProgress, formatError, formatSuccess } from '../formatters/human';
import { formatJSON } from '../formatters/json';

/**
 * Options for the analyze command
 */
export interface AnalyzeCommandOptions {
  /** Path to analyze (file or directory) */
  path: string;
  /** Path to configuration file */
  config?: string;
  /** Output format ('human' or 'json') */
  format?: 'human' | 'json';
  /** Exit with non-zero code if errors found */
  failOnError?: boolean;
  /** Output file path */
  output?: string;
  /** Automatically fix issues */
  fix?: boolean;
}

/**
 * Execute the analyze command
 * @param options - Command options
 * @returns Exit code (0 for success, 1 for errors)
 */
export async function executeAnalyze(options: AnalyzeCommandOptions): Promise<number> {
  const startTime = Date.now();

  try {
    // Load configuration
    console.log(formatProgress('Loading configuration...'));
    const config = getConfig(options.config);

    // Initialize rule engine
    console.log(formatProgress('Initializing rule engine...'));
    const engine = new RuleEngine();
    engine.registerRules(allRules);

    console.log(formatProgress(`Registered ${engine.getAllRules().length} linting rules`));

    // Scan for files
    console.log(formatProgress(`Scanning files in: ${options.path}`));
    const files = scanFiles(options.path, {
      extensions: ['.ts', '.tsx', '.js', '.jsx'],
      exclude: config.exclude || ['node_modules', 'dist', 'build'],
    });

    if (files.length === 0) {
      console.log(formatError('No files found to analyze'));
      return 1;
    }

    const summary = getFileSummary(files);
    console.log(formatProgress(`Found ${summary.totalFiles} file(s) to analyze`));

    // Analyze each file
    console.log(formatProgress('Analyzing files...\n'));
    const allIssues: LintIssue[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const progress = `[${i + 1}/${files.length}]`;

      process.stdout.write(`  ${progress} ${file}...\r`);

      try {
        const sourceCode = readFileSync(file, 'utf-8');

        const issues = await engine.lint({
          filePath: file,
          sourceCode,
          config,
        });

        allIssues.push(...issues);
      } catch (error) {
        console.error(formatError(`Failed to analyze ${file}: ${error}`));
      }
    }

    console.log(''); // Clear progress line

    // Build result object
    const duration = Date.now() - startTime;
    const result: LintResult = {
      issues: allIssues,
      filesScanned: files.length,
      errorCount: allIssues.filter((i) => i.severity === 'error').length,
      warningCount: allIssues.filter((i) => i.severity === 'warning').length,
      infoCount: allIssues.filter((i) => i.severity === 'info').length,
      duration,
    };

    // Format output
    let output: string;

    if (options.format === 'json') {
      output = formatJSON(result);
    } else {
      output = formatHumanReadable(result);
    }

    // Write to file if specified
    if (options.output) {
      writeFileSync(options.output, output, 'utf-8');
      console.log(formatSuccess(`Results written to: ${options.output}`));
    } else {
      // Print to console
      console.log(output);
    }

    // Determine exit code
    if (options.failOnError && result.errorCount > 0) {
      return 1;
    }

    return 0;
  } catch (error) {
    console.error(formatError(error instanceof Error ? error.message : String(error)));
    return 1;
  }
}
