/**
 * Simple test runner for linting rules
 * Usage: npx tsx test-rule.ts
 */

import { readFileSync } from 'fs';
import { RuleEngine, ipAssetRegisteredRule, getDefaultConfig } from './packages/core/src';

async function testRule() {
  console.log('🧪 Testing StoryLint Rules\n');

  // Create rule engine and register rules
  const engine = new RuleEngine();
  engine.registerRule(ipAssetRegisteredRule);

  console.log(`✓ Registered ${engine.getAllRules().length} rule(s)\n`);

  // Read test file
  const testFile = './test-files/bad-ip-usage.ts';
  const sourceCode = readFileSync(testFile, 'utf-8');

  console.log(`📄 Testing file: ${testFile}\n`);

  // Run linting
  const config = getDefaultConfig();
  const issues = await engine.lint({
    filePath: testFile,
    sourceCode,
    config,
  });

  // Display results
  if (issues.length === 0) {
    console.log('✅ No issues found!');
  } else {
    console.log(`❌ Found ${issues.length} issue(s):\n`);

    for (const issue of issues) {
      const severityEmoji = issue.severity === 'error' ? '🔴' : issue.severity === 'warning' ? '⚠️' : 'ℹ️';

      console.log(`${severityEmoji} ${issue.severity.toUpperCase()}: ${issue.ruleName}`);
      console.log(`   File: ${issue.filePath}:${issue.line}:${issue.column}`);
      console.log(`   Message: ${issue.message}`);

      if (issue.suggestion) {
        console.log(`   Suggestion: ${issue.suggestion.split('\n')[0]}...`);
      }

      console.log('');
    }
  }

  // Summary
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  console.log(`\n📊 Summary: ${errorCount} error(s), ${warningCount} warning(s)`);

  if (errorCount > 0) {
    process.exit(1);
  }
}

testRule().catch((error) => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});
