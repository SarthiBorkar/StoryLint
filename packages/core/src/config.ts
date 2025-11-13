/**
 * Configuration loader for StoryLint
 * Handles loading and validating .storylintrc.json files
 */

import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import type { StoryLintConfig } from './types';

/**
 * Default configuration
 */
const DEFAULT_CONFIG: StoryLintConfig = {
  version: '1.0',
  network: 'mainnet',
  rpcProvider: 'https://mainnet.storyrpc.io',
  rules: {
    'story/ip-asset-registered': 'error',
    'story/error-handler-missing': 'error',
    'story/no-hardcoded-addresses': 'error',
    'story/rpc-url-validated': 'error',
    'story/license-attached': 'warning',
  },
  autoFix: false,
  exclude: ['node_modules/**', 'dist/**', 'build/**', '**/*.d.ts'],
  include: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
};

/**
 * Loads configuration from a file path
 * @param configPath - Path to the configuration file
 * @returns Parsed configuration object
 * @throws Error if config file is invalid or not found
 */
export function loadConfig(configPath: string): StoryLintConfig {
  const absolutePath = resolve(configPath);

  if (!existsSync(absolutePath)) {
    throw new Error(`Configuration file not found: ${absolutePath}`);
  }

  try {
    const fileContent = readFileSync(absolutePath, 'utf-8');
    const config = JSON.parse(fileContent) as Partial<StoryLintConfig>;

    // Validate required fields
    if (!config.version) {
      throw new Error('Configuration must include a "version" field');
    }

    if (!config.rules || typeof config.rules !== 'object') {
      throw new Error('Configuration must include a "rules" object');
    }

    // Merge with defaults
    return {
      ...DEFAULT_CONFIG,
      ...config,
      rules: {
        ...DEFAULT_CONFIG.rules,
        ...config.rules,
      },
    };
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON in configuration file: ${absolutePath}`);
    }
    throw error;
  }
}

/**
 * Searches for a configuration file starting from a directory
 * Looks for .storylintrc.json in the directory and parent directories
 * @param startDir - Directory to start searching from
 * @returns Configuration object if found, otherwise default config
 */
export function findConfig(startDir: string): StoryLintConfig {
  let currentDir = resolve(startDir);
  const configFileName = '.storylintrc.json';

  // Search up the directory tree
  while (true) {
    const configPath = resolve(currentDir, configFileName);

    if (existsSync(configPath)) {
      return loadConfig(configPath);
    }

    const parentDir = dirname(currentDir);

    // Reached root directory
    if (parentDir === currentDir) {
      break;
    }

    currentDir = parentDir;
  }

  // No config found, return default
  return DEFAULT_CONFIG;
}

/**
 * Loads configuration from a path or finds it automatically
 * @param configPath - Optional path to config file
 * @param searchDir - Directory to search from if no config path provided
 * @returns Configuration object
 */
export function getConfig(configPath?: string, searchDir: string = process.cwd()): StoryLintConfig {
  if (configPath) {
    return loadConfig(configPath);
  }

  return findConfig(searchDir);
}

/**
 * Validates a configuration object
 * @param config - Configuration to validate
 * @returns Array of validation error messages (empty if valid)
 */
export function validateConfig(config: Partial<StoryLintConfig>): string[] {
  const errors: string[] = [];

  if (!config.version) {
    errors.push('Missing required field: version');
  }

  if (!config.rules) {
    errors.push('Missing required field: rules');
  } else if (typeof config.rules !== 'object') {
    errors.push('Field "rules" must be an object');
  } else {
    // Validate rule severities
    for (const [ruleName, severity] of Object.entries(config.rules)) {
      if (!['error', 'warning', 'info', 'off'].includes(severity)) {
        errors.push(`Invalid severity for rule "${ruleName}": ${severity}`);
      }
    }
  }

  if (config.network && typeof config.network !== 'string') {
    errors.push('Field "network" must be a string');
  }

  if (config.rpcProvider && typeof config.rpcProvider !== 'string') {
    errors.push('Field "rpcProvider" must be a string');
  }

  if (config.autoFix !== undefined && typeof config.autoFix !== 'boolean') {
    errors.push('Field "autoFix" must be a boolean');
  }

  if (config.exclude && !Array.isArray(config.exclude)) {
    errors.push('Field "exclude" must be an array');
  }

  if (config.include && !Array.isArray(config.include)) {
    errors.push('Field "include" must be an array');
  }

  return errors;
}

/**
 * Returns the default configuration
 * @returns Default StoryLint configuration
 */
export function getDefaultConfig(): StoryLintConfig {
  return { ...DEFAULT_CONFIG };
}
