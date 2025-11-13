/**
 * Tests for RuleEngine
 */

import { RuleEngine } from '../src/rule-engine';
import type { LintRule, LintContext } from '../src/types';

describe('RuleEngine', () => {
  let engine: RuleEngine;

  beforeEach(() => {
    engine = new RuleEngine();
  });

  describe('registerRule', () => {
    it('should register a rule successfully', () => {
      const mockRule: LintRule = {
        name: 'test/mock-rule',
        description: 'A mock rule for testing',
        severity: 'error',
        category: 'best-practice',
        check: () => [],
      };

      engine.registerRule(mockRule);
      expect(engine.getAllRules()).toHaveLength(1);
      expect(engine.getRule('test/mock-rule')).toBe(mockRule);
    });

    it('should throw error when registering duplicate rule', () => {
      const mockRule: LintRule = {
        name: 'test/duplicate',
        description: 'Duplicate rule',
        severity: 'error',
        category: 'best-practice',
        check: () => [],
      };

      engine.registerRule(mockRule);
      expect(() => engine.registerRule(mockRule)).toThrow('Rule "test/duplicate" is already registered');
    });
  });

  describe('registerRules', () => {
    it('should register multiple rules at once', () => {
      const rules: LintRule[] = [
        {
          name: 'test/rule-1',
          description: 'Rule 1',
          severity: 'error',
          category: 'best-practice',
          check: () => [],
        },
        {
          name: 'test/rule-2',
          description: 'Rule 2',
          severity: 'warning',
          category: 'security',
          check: () => [],
        },
      ];

      engine.registerRules(rules);
      expect(engine.getAllRules()).toHaveLength(2);
    });
  });

  describe('lint', () => {
    it('should run all enabled rules and return issues', async () => {
      const mockRule: LintRule = {
        name: 'test/always-error',
        description: 'Always returns an error',
        severity: 'error',
        category: 'best-practice',
        check: (context: LintContext) => [{
          ruleName: 'test/always-error',
          severity: 'error',
          message: 'Test error',
          filePath: context.filePath,
          line: 1,
          column: 1,
        }],
      };

      engine.registerRule(mockRule);

      const issues = await engine.lint({
        filePath: 'test.ts',
        sourceCode: 'const x = 1;',
        config: {
          version: '1.0',
          rules: {
            'test/always-error': 'error',
          },
        },
      });

      expect(issues).toHaveLength(1);
      expect(issues[0].ruleName).toBe('test/always-error');
      expect(issues[0].message).toBe('Test error');
    });

    it('should not run disabled rules', async () => {
      const mockRule: LintRule = {
        name: 'test/disabled',
        description: 'Disabled rule',
        severity: 'error',
        category: 'best-practice',
        check: () => [{
          ruleName: 'test/disabled',
          severity: 'error',
          message: 'Should not see this',
          filePath: 'test.ts',
          line: 1,
          column: 1,
        }],
      };

      engine.registerRule(mockRule);

      const issues = await engine.lint({
        filePath: 'test.ts',
        sourceCode: 'const x = 1;',
        config: {
          version: '1.0',
          rules: {
            'test/disabled': 'off',
          },
        },
      });

      expect(issues).toHaveLength(0);
    });

    it('should override severity based on config', async () => {
      const mockRule: LintRule = {
        name: 'test/override-severity',
        description: 'Test severity override',
        severity: 'error',
        category: 'best-practice',
        check: () => [{
          ruleName: 'test/override-severity',
          severity: 'error',
          message: 'Test',
          filePath: 'test.ts',
          line: 1,
          column: 1,
        }],
      };

      engine.registerRule(mockRule);

      const issues = await engine.lint({
        filePath: 'test.ts',
        sourceCode: 'const x = 1;',
        config: {
          version: '1.0',
          rules: {
            'test/override-severity': 'warning',
          },
        },
      });

      expect(issues).toHaveLength(1);
      expect(issues[0].severity).toBe('warning');
    });
  });

  describe('getStatistics', () => {
    it('should return correct statistics', () => {
      const rules: LintRule[] = [
        {
          name: 'test/rule-1',
          description: 'Rule 1',
          severity: 'error',
          category: 'best-practice',
          check: () => [],
        },
        {
          name: 'test/rule-2',
          description: 'Rule 2',
          severity: 'warning',
          category: 'security',
          check: () => [],
        },
        {
          name: 'test/rule-3',
          description: 'Rule 3',
          severity: 'error',
          category: 'story-protocol',
          check: () => [],
        },
      ];

      engine.registerRules(rules);
      const stats = engine.getStatistics();

      expect(stats.totalRules).toBe(3);
      expect(stats.rulesBySeverity.error).toBe(2);
      expect(stats.rulesBySeverity.warning).toBe(1);
      expect(stats.rulesByCategory['best-practice']).toBe(1);
      expect(stats.rulesByCategory['security']).toBe(1);
      expect(stats.rulesByCategory['story-protocol']).toBe(1);
    });
  });
});
