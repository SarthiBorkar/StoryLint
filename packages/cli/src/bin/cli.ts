#!/usr/bin/env node

/**
 * StoryLint CLI Entry Point
 * Command-line interface for linting Story Protocol integrations
 */

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { getConfig } from '@storylint/core';
import chalk from 'chalk';

const VERSION = '0.1.0';

// Create the CLI with yargs
yargs(hideBin(process.argv))
  .scriptName('storylint')
  .version(VERSION)
  .alias('v', 'version')
  .alias('h', 'help')
  .usage('Usage: $0 <command> [options]')
  .example('$0 analyze ./src', 'Analyze all files in the src directory')
  .example('$0 analyze ./src --format json', 'Output results in JSON format')
  .example('$0 analyze ./src --fail-on-error', 'Exit with code 1 if errors found')

  // Global options
  .option('config', {
    alias: 'c',
    type: 'string',
    description: 'Path to configuration file (.storylintrc.json)',
    global: true,
  })

  // Analyze command
  .command(
    'analyze [path]',
    'Analyze TypeScript/JavaScript files for Story Protocol compliance',
    (yargs) => {
      return yargs
        .positional('path', {
          describe: 'Path to file or directory to analyze',
          type: 'string',
          default: '.',
        })
        .option('format', {
          alias: 'f',
          type: 'string',
          choices: ['human', 'json'],
          default: 'human',
          description: 'Output format',
        })
        .option('fail-on-error', {
          type: 'boolean',
          default: false,
          description: 'Exit with non-zero code if errors are found',
        })
        .option('output', {
          alias: 'o',
          type: 'string',
          description: 'Write output to file',
        })
        .option('fix', {
          type: 'boolean',
          default: false,
          description: 'Automatically fix problems',
        });
    },
    async (argv) => {
      try {
        console.log(chalk.blue.bold('StoryLint v' + VERSION));
        console.log(chalk.gray('Analyzing Story Protocol compliance...\n'));

        // Load configuration
        const config = getConfig(argv.config);
        console.log(chalk.gray(`Configuration loaded: ${config.rules ? Object.keys(config.rules).length : 0} rules\n`));

        // This will be implemented in Day 5
        console.log(chalk.yellow('⚠️  Analyze command implementation coming in Day 5'));
        console.log(chalk.gray(`Path: ${argv.path}`));
        console.log(chalk.gray(`Format: ${argv.format}`));
        console.log(chalk.gray(`Fail on error: ${argv['fail-on-error']}`));

        if (argv.fix) {
          console.log(chalk.gray('Auto-fix: enabled'));
        }
      } catch (error) {
        console.error(chalk.red('Error:'), error instanceof Error ? error.message : String(error));
        process.exit(1);
      }
    }
  )

  // Generate command
  .command(
    'generate <template>',
    'Generate boilerplate code for Story Protocol integrations',
    (yargs) => {
      return yargs
        .positional('template', {
          describe: 'Template to generate (e.g., register-ip, attach-license)',
          type: 'string',
          demandOption: true,
        })
        .option('output', {
          alias: 'o',
          type: 'string',
          description: 'Output file path',
        });
    },
    (argv) => {
      console.log(chalk.blue.bold('StoryLint v' + VERSION));
      console.log(chalk.yellow('⚠️  Generate command will be implemented in Phase 2'));
      console.log(chalk.gray(`Template: ${argv.template}`));
    }
  )

  // Test command
  .command(
    'test [path]',
    'Run test suite on Story Protocol integration code',
    (yargs) => {
      return yargs
        .positional('path', {
          describe: 'Path to test files',
          type: 'string',
          default: './test',
        })
        .option('watch', {
          alias: 'w',
          type: 'boolean',
          default: false,
          description: 'Watch for changes and rerun tests',
        });
    },
    (argv) => {
      console.log(chalk.blue.bold('StoryLint v' + VERSION));
      console.log(chalk.yellow('⚠️  Test command will be implemented in Phase 2'));
      console.log(chalk.gray(`Path: ${argv.path}`));
    }
  )

  // Validate PIL command
  .command(
    'validate-pil <file>',
    'Validate PIL (Programmable IP License) configuration',
    (yargs) => {
      return yargs
        .positional('file', {
          describe: 'Path to PIL configuration file',
          type: 'string',
          demandOption: true,
        })
        .option('strict', {
          type: 'boolean',
          default: false,
          description: 'Enable strict validation mode',
        });
    },
    (argv) => {
      console.log(chalk.blue.bold('StoryLint v' + VERSION));
      console.log(chalk.yellow('⚠️  Validate-PIL command will be implemented in Phase 2'));
      console.log(chalk.gray(`File: ${argv.file}`));
    }
  )

  // Show helpful message when no command is provided
  .demandCommand(1, chalk.red('Please specify a command'))
  .recommendCommands()
  .strict()
  .fail((msg, err, yargs) => {
    if (err) {
      console.error(chalk.red('Error:'), err.message);
      process.exit(1);
    }
    console.error(chalk.red(msg));
    console.log('\n' + yargs.help());
    process.exit(1);
  })
  .epilogue('For more information, visit: https://github.com/storylint/storylint')
  .wrap(Math.min(120, yargs.terminalWidth()))
  .parse();
