/**
 * Rule Engine for StoryLint
 * Manages and executes linting rules against source code
 */

import type { LintRule, LintContext, LintIssue, StoryLintConfig, Severity } from './types';

/**
 * Main rule engine class that manages and executes linting rules
 */
export class RuleEngine {
  private rules: Map<string, LintRule> = new Map();

  /**
   * Register a linting rule
   * @param rule - The rule to register
   * @throws Error if a rule with the same name is already registered
   */
  registerRule(rule: LintRule): void {
    if (this.rules.has(rule.name)) {
      throw new Error(`Rule "${rule.name}" is already registered`);
    }

    this.rules.set(rule.name, rule);
  }

  /**
   * Register multiple rules at once
   * @param rules - Array of rules to register
   */
  registerRules(rules: LintRule[]): void {
    for (const rule of rules) {
      this.registerRule(rule);
    }
  }

  /**
   * Get a registered rule by name
   * @param ruleName - Name of the rule to retrieve
   * @returns The rule if found, undefined otherwise
   */
  getRule(ruleName: string): LintRule | undefined {
    return this.rules.get(ruleName);
  }

  /**
   * Get all registered rules
   * @returns Array of all registered rules
   */
  getAllRules(): LintRule[] {
    return Array.from(this.rules.values());
  }

  /**
   * Get enabled rules based on configuration
   * @param config - Configuration object
   * @returns Array of enabled rules
   */
  getEnabledRules(config: StoryLintConfig): LintRule[] {
    const enabledRules: LintRule[] = [];

    for (const rule of this.rules.values()) {
      const ruleConfig = config.rules[rule.name];

      // Rule is enabled if it's not explicitly set to 'off'
      if (ruleConfig && ruleConfig !== 'off') {
        enabledRules.push(rule);
      }
    }

    return enabledRules;
  }

  /**
   * Run linting on source code
   * @param context - Linting context
   * @returns Promise resolving to array of issues found
   */
  async lint(context: LintContext): Promise<LintIssue[]> {
    const allIssues: LintIssue[] = [];
    const enabledRules = this.getEnabledRules(context.config);

    for (const rule of enabledRules) {
      try {
        const issues = await Promise.resolve(rule.check(context));

        // Override severity based on config
        const configuredSeverity = context.config.rules[rule.name];
        const finalIssues = issues.map((issue) => {
          // Use configured severity if it's a valid severity level
          if (
            configuredSeverity &&
            configuredSeverity !== 'off' &&
            ['error', 'warning', 'info'].includes(configuredSeverity)
          ) {
            return {
              ...issue,
              severity: configuredSeverity as Severity,
            };
          }
          return issue;
        });

        allIssues.push(...finalIssues);
      } catch (error) {
        // If a rule throws an error, log it but continue with other rules
        console.error(`Error running rule "${rule.name}":`, error);

        allIssues.push({
          ruleName: rule.name,
          severity: 'error',
          message: `Internal error while running rule: ${error instanceof Error ? error.message : String(error)}`,
          filePath: context.filePath,
          line: 0,
          column: 0,
        });
      }
    }

    return allIssues;
  }

  /**
   * Run linting on multiple files
   * @param contexts - Array of linting contexts
   * @returns Promise resolving to array of all issues found
   */
  async lintFiles(contexts: LintContext[]): Promise<LintIssue[]> {
    const allIssues: LintIssue[] = [];

    for (const context of contexts) {
      const issues = await this.lint(context);
      allIssues.push(...issues);
    }

    return allIssues;
  }

  /**
   * Attempt to automatically fix issues
   * @param context - Linting context
   * @param issues - Issues to fix
   * @returns Object with fixed source code and remaining issues
   */
  async autoFix(
    context: LintContext,
    issues: LintIssue[]
  ): Promise<{ fixedCode: string; remainingIssues: LintIssue[] }> {
    let fixedCode = context.sourceCode;
    const remainingIssues: LintIssue[] = [];

    for (const issue of issues) {
      const rule = this.getRule(issue.ruleName);

      if (rule && rule.fix) {
        try {
          const fixedResult = await Promise.resolve(
            rule.fix({ ...context, sourceCode: fixedCode }, issue)
          );

          if (fixedResult !== null) {
            fixedCode = fixedResult;
          } else {
            remainingIssues.push(issue);
          }
        } catch (error) {
          console.error(`Error fixing issue for rule "${issue.ruleName}":`, error);
          remainingIssues.push(issue);
        }
      } else {
        remainingIssues.push(issue);
      }
    }

    return { fixedCode, remainingIssues };
  }

  /**
   * Get statistics about registered rules
   * @returns Object with rule statistics
   */
  getStatistics(): {
    totalRules: number;
    rulesByCategory: Record<string, number>;
    rulesBySeverity: Record<Severity, number>;
  } {
    const rules = this.getAllRules();
    const rulesByCategory: Record<string, number> = {};
    const rulesBySeverity: Record<Severity, number> = {
      error: 0,
      warning: 0,
      info: 0,
    };

    for (const rule of rules) {
      // Count by category
      rulesByCategory[rule.category] = (rulesByCategory[rule.category] || 0) + 1;

      // Count by severity
      rulesBySeverity[rule.severity]++;
    }

    return {
      totalRules: rules.length,
      rulesByCategory,
      rulesBySeverity,
    };
  }

  /**
   * Clear all registered rules
   */
  clearRules(): void {
    this.rules.clear();
  }
}
