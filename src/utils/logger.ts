/**
 * Logging utilities with colored output
 */

import chalk from 'chalk';

/**
 * Log a success message in green
 * @param message - Message to log
 */
export function logSuccess(message: string): void {
  console.log(chalk.green('✓') + ' ' + message);
}

/**
 * Log an error message in red
 * @param message - Message to log
 */
export function logError(message: string): void {
  console.error(chalk.red('✗') + ' ' + message);
}

/**
 * Log a warning message in yellow
 * @param message - Message to log
 */
export function logWarning(message: string): void {
  console.warn(chalk.yellow('⚠') + ' ' + message);
}

/**
 * Log an info message in blue
 * @param message - Message to log
 */
export function logInfo(message: string): void {
  console.log(chalk.blue('ℹ') + ' ' + message);
}

/**
 * Log a header message in bold
 * @param message - Message to log
 */
export function logHeader(message: string): void {
  console.log(chalk.bold('\n' + message + '\n'));
}

/**
 * Log a dimmed/subtle message
 * @param message - Message to log
 */
export function logDim(message: string): void {
  console.log(chalk.dim(message));
}

/**
 * Log next steps after successful initialization
 */
export function logNextSteps(): void {
  console.log(chalk.bold('\nNext steps:'));
  console.log('  1. Review configuration: ' + chalk.cyan('.lost-keys.yml'));
  console.log('  2. Test the hook: ' + chalk.cyan('git commit') + ' (with a test secret)');
  console.log(
    '  3. Customize patterns: ' + chalk.cyan('lost-keys whitelist add <pattern>') + ' (coming soon)'
  );
  console.log(
    '\nDocumentation: ' + chalk.cyan('https://github.com/hilltopventuregroup/lost-keys#readme')
  );
  console.log();
}
