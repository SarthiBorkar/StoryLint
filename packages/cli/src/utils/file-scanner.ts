/**
 * File scanner utility for StoryLint
 * Recursively scans directories for TypeScript/JavaScript files
 */

import { readdirSync, statSync, existsSync } from 'fs';
import { join, resolve } from 'path';

/**
 * Default extensions to scan
 */
const DEFAULT_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];

/**
 * Default directories to exclude
 */
const DEFAULT_EXCLUDE = [
  'node_modules',
  '.git',
  'dist',
  'build',
  'coverage',
  '.next',
  '.nuxt',
  'out',
  '.cache',
];

/**
 * Options for file scanning
 */
export interface ScanOptions {
  /** Extensions to include (default: .ts, .tsx, .js, .jsx) */
  extensions?: string[];
  /** Patterns to exclude (default: node_modules, dist, etc.) */
  exclude?: string[];
  /** Maximum depth to scan (-1 for unlimited) */
  maxDepth?: number;
}

/**
 * Check if a path matches any of the exclude patterns
 * @param path - Path to check
 * @param excludePatterns - Array of patterns to exclude
 * @returns True if path should be excluded
 */
function shouldExclude(path: string, excludePatterns: string[]): boolean {
  const pathParts = path.split('/');

  for (const pattern of excludePatterns) {
    // Check if any part of the path matches the pattern
    if (pathParts.some((part) => part === pattern)) {
      return true;
    }

    // Check for wildcard patterns
    if (pattern.includes('*')) {
      const regexPattern = pattern.replace(/\*/g, '.*');
      const regex = new RegExp(regexPattern);

      if (regex.test(path)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Recursively scan a directory for files
 * @param directory - Directory to scan
 * @param options - Scan options
 * @param currentDepth - Current recursion depth
 * @returns Array of file paths
 */
function scanDirectory(
  directory: string,
  options: Required<ScanOptions>,
  currentDepth: number = 0
): string[] {
  const files: string[] = [];

  // Check depth limit
  if (options.maxDepth !== -1 && currentDepth > options.maxDepth) {
    return files;
  }

  try {
    const entries = readdirSync(directory);

    for (const entry of entries) {
      const fullPath = join(directory, entry);

      // Skip excluded paths
      if (shouldExclude(fullPath, options.exclude)) {
        continue;
      }

      try {
        const stat = statSync(fullPath);

        if (stat.isDirectory()) {
          // Recursively scan subdirectory
          const subFiles = scanDirectory(fullPath, options, currentDepth + 1);
          files.push(...subFiles);
        } else if (stat.isFile()) {
          // Check if file has a valid extension
          const hasValidExtension = options.extensions.some((ext) => fullPath.endsWith(ext));

          if (hasValidExtension) {
            files.push(fullPath);
          }
        }
      } catch (error) {
        // Skip files/directories we can't access
        console.warn(`Warning: Cannot access ${fullPath}`);
      }
    }
  } catch (error) {
    console.error(`Error scanning directory ${directory}:`, error);
  }

  return files;
}

/**
 * Scan a path (file or directory) for TypeScript/JavaScript files
 * @param path - Path to scan (file or directory)
 * @param options - Scan options
 * @returns Array of file paths
 */
export function scanFiles(path: string, options: ScanOptions = {}): string[] {
  const resolvedPath = resolve(path);

  // Check if path exists
  if (!existsSync(resolvedPath)) {
    throw new Error(`Path does not exist: ${resolvedPath}`);
  }

  // Merge options with defaults
  const scanOptions: Required<ScanOptions> = {
    extensions: options.extensions || DEFAULT_EXTENSIONS,
    exclude: options.exclude || DEFAULT_EXCLUDE,
    maxDepth: options.maxDepth !== undefined ? options.maxDepth : -1,
  };

  const stat = statSync(resolvedPath);

  if (stat.isFile()) {
    // Single file - check if it has a valid extension
    const hasValidExtension = scanOptions.extensions.some((ext) => resolvedPath.endsWith(ext));

    if (hasValidExtension) {
      return [resolvedPath];
    } else {
      throw new Error(`File does not have a valid extension: ${resolvedPath}`);
    }
  } else if (stat.isDirectory()) {
    // Directory - scan recursively
    return scanDirectory(resolvedPath, scanOptions);
  } else {
    throw new Error(`Path is neither a file nor a directory: ${resolvedPath}`);
  }
}

/**
 * Get a summary of scanned files
 * @param files - Array of file paths
 * @returns Summary object
 */
export function getFileSummary(files: string[]): {
  totalFiles: number;
  byExtension: Record<string, number>;
} {
  const byExtension: Record<string, number> = {};

  for (const file of files) {
    const ext = file.substring(file.lastIndexOf('.'));
    byExtension[ext] = (byExtension[ext] || 0) + 1;
  }

  return {
    totalFiles: files.length,
    byExtension,
  };
}
