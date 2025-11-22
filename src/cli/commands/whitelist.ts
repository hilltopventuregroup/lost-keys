/**
 * Whitelist command - Manage whitelisted patterns
 */

import {
  addWhitelistPattern,
  removeWhitelistPattern,
  clearWhitelistPatterns,
  getWhitelistPatterns,
} from '../../config/updater';
import { logError, logSuccess, logInfo } from '../../utils/logger';
import chalk from 'chalk';

/**
 * Add a pattern to the whitelist
 * @param pattern - Pattern to add
 * @returns Exit code (0 = success, 1 = error)
 */
export function whitelistAdd(pattern: string): number {
  if (!pattern || pattern.trim().length === 0) {
    logError('Pattern cannot be empty');
    return 1;
  }

  const result = addWhitelistPattern(pattern.trim());

  if (result.success) {
    logSuccess(`Added pattern to whitelist: "${pattern}"`);
    logInfo('Pattern will be ignored in future scans');
    return 0;
  } else {
    logError(result.error || 'Failed to add pattern');
    return 1;
  }
}

/**
 * Remove a pattern from the whitelist
 * @param pattern - Pattern to remove
 * @returns Exit code (0 = success, 1 = error)
 */
export function whitelistRemove(pattern: string): number {
  if (!pattern || pattern.trim().length === 0) {
    logError('Pattern cannot be empty');
    return 1;
  }

  const result = removeWhitelistPattern(pattern.trim());

  if (result.success) {
    logSuccess(`Removed pattern from whitelist: "${pattern}"`);
    return 0;
  } else {
    logError(result.error || 'Failed to remove pattern');
    return 1;
  }
}

/**
 * List all whitelisted patterns
 * @returns Exit code (0 = success, 1 = error)
 */
export function whitelistList(): number {
  const result = getWhitelistPatterns();

  if (result.error) {
    logError(result.error);
    return 1;
  }

  const patterns = result.patterns || [];

  if (patterns.length === 0) {
    logInfo('No patterns in whitelist');
    console.log();
    console.log(chalk.dim('Add patterns with: lost-keys whitelist add "<pattern>"'));
    return 0;
  }

  console.log();
  console.log(chalk.bold(`Whitelisted Patterns (${patterns.length}):`));
  console.log();

  patterns.forEach((pattern, index) => {
    console.log(`  ${chalk.dim(`${index + 1}.`)} ${chalk.cyan(pattern)}`);
  });

  console.log();
  console.log(chalk.dim('Remove patterns with: lost-keys whitelist remove "<pattern>"'));
  console.log(chalk.dim('Clear all patterns with: lost-keys whitelist clear'));
  console.log();

  return 0;
}

/**
 * Clear all patterns from the whitelist
 * @param options - Command options
 * @returns Exit code (0 = success, 1 = error)
 */
export function whitelistClear(options: { yes?: boolean }): number {
  // Get current patterns
  const patternsResult = getWhitelistPatterns();

  if (patternsResult.error) {
    logError(patternsResult.error);
    return 1;
  }

  const patterns = patternsResult.patterns || [];

  if (patterns.length === 0) {
    logInfo('Whitelist is already empty');
    return 0;
  }

  // Confirm unless --yes flag is provided
  if (!options.yes) {
    console.log();
    console.log(
      chalk.yellow.bold(
        `⚠️  WARNING: This will remove ${patterns.length} pattern(s) from the whitelist`
      )
    );
    console.log();
    console.log(chalk.dim('Patterns to be removed:'));
    patterns.forEach((pattern) => {
      console.log(`  ${chalk.dim('•')} ${chalk.cyan(pattern)}`);
    });
    console.log();
    console.log(chalk.yellow('Run with --yes to confirm: lost-keys whitelist clear --yes'));
    console.log();
    return 0;
  }

  // Clear patterns
  const result = clearWhitelistPatterns();

  if (result.success) {
    logSuccess(`Cleared ${patterns.length} pattern(s) from whitelist`);
    return 0;
  } else {
    logError(result.error || 'Failed to clear patterns');
    return 1;
  }
}
