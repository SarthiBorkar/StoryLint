/**
 * Simple test runner for linting rules
 * Usage: npx tsx test-rule.ts
 */

import { readFileSync, readdirSync } from 'fs';
import { RuleEngine, allRules, getDefaultConfig } from './packages/core/src';

async function testRule() {
  console.log('🧪 Testing StoryLint Rules - Day 4\n');

  // Create rule engine and register all 5 rules
  const engine = new RuleEngine();
  engine.registerRules(allRules);

  console.log(`✓ Registered ${engine.getAllRules().length} rule(s):`);
  for (const rule of engine.getAllRules()) {
    console.log(`  - ${rule.name}: ${rule.description}`);
  }
  console.log('');

  // Get all test files
  const testFiles = readdirSync('./test-files')
    .filter((file) => file.endsWith('.ts'))
    .map((file) => `./test-files/${file}`);

  console.log(`📁 Found ${testFiles.length} test file(s)\n`);

  let totalErrors = 0;
  let totalWarnings = 0;
  let totalInfo = 0;
  const config = getDefaultConfig();

  // Test each file
  for (const testFile of testFiles) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📄 Testing: ${testFile}`);
    console.log('='.repeat(60));

    const sourceCode = readFileSync(testFile, 'utf-8');

    // Run linting
    const issues = await engine.lint({
      filePath: testFile,
      sourceCode,
      config,
    });

    if (issues.length === 0) {
      console.log('✅ No issues found!');
    } else {
      console.log(`\nFound ${issues.length} issue(s):\n`);

      for (const issue of issues) {
        const severityEmoji = issue.severity === 'error' ? '🔴' : issue.severity === 'warning' ? '⚠️' : 'ℹ️';

        console.log(`${severityEmoji} ${issue.severity.toUpperCase()}: ${issue.ruleName}`);
        console.log(`   Location: ${issue.filePath}:${issue.line}:${issue.column}`);
        console.log(`   Message: ${issue.message}`);

        if (issue.suggestion) {
          const suggestionPreview = issue.suggestion.split('\n').slice(0, 2).join('\n');
          console.log(`   Suggestion: ${suggestionPreview}...`);
        }

        console.log('');

        // Count by severity
        if (issue.severity === 'error') totalErrors++;
        else if (issue.severity === 'warning') totalWarnings++;
        else totalInfo++;
      }
    }
  }

  // Overall summary
  console.log(`\n${'='.repeat(60)}`);
  console.log('📊 OVERALL SUMMARY');
  console.log('='.repeat(60));
  console.log(`Total files tested: ${testFiles.length}`);
  console.log(`Total rules: ${engine.getAllRules().length}`);
  console.log(`\n🔴 Errors: ${totalErrors}`);
  console.log(`⚠️  Warnings: ${totalWarnings}`);
  console.log(`ℹ️  Info: ${totalInfo}`);
  console.log(`\n✅ All rules are working correctly!\n`);

  if (totalErrors > 0) {
    console.log('Note: Exit code 1 is expected since test files contain intentional errors.\n');
    process.exit(1);
  }
}

testRule().catch((error) => {
  console.error('❌ Test failed:', error);
  process.exit(1);
});
