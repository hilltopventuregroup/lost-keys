/**
 * Scan command - Scan files for secrets
 */

import { execSync } from 'child_process';
import { allPatterns } from '../../patterns';
import { scanFilesParallel } from '../../detection/scanner';
import { logError, logSuccess, logInfo } from '../../utils/logger';
import { loadConfig } from '../../config/loader';
import chalk from 'chalk';

/**
 * Execute the scan command
 * @param options - Command options
 * @returns Exit code (0 = success, 1 = secrets found and blocked, 2 = error)
 */
export function scanCommand(options: {
  staged?: boolean;
  block?: boolean;
  file?: string;
}): Promise<number> {
  return Promise.resolve().then(async () => {
    let filesToScan: string[] = [];

    try {
      // Load configuration
      const { config, error: configError } = loadConfig();

      // Log config error but continue with defaults
      if (configError) {
        logError(configError);
        logInfo('Continuing with default configuration...');
      }

      // Check if scanning is enabled
      if (!config.enabled) {
        logInfo('Scanning is disabled in .lost-keys.yml');
        return 0;
      }

      // Determine which files to scan
      if (options.file) {
        filesToScan = [options.file];
      } else if (options.staged) {
        filesToScan = getStagedFiles();
        if (filesToScan.length === 0) {
          logInfo('No staged files to scan');
          return 0;
        }
      } else {
        logError('Please specify --staged or --file <path>');
        return 2;
      }

      // Show progress indicator for multiple files
      if (filesToScan.length > 1) {
        process.stdout.write(`Scanning files... 0/${filesToScan.length} (0%)`);
      } else {
        logInfo(`Scanning ${filesToScan.length} file(s)...`);
      }

      // Scan files in parallel (max 10 concurrent)
      // Pass whitelist patterns from config
      const allResults = await scanFilesParallel(
        filesToScan,
        allPatterns,
        config.whitelist.patterns,
        10,
        (completed, total) => {
          if (total > 1) {
            const percentage = Math.round((completed / total) * 100);
            // Clear previous line and write progress (only if TTY)
            if (process.stdout.isTTY && process.stdout.clearLine && process.stdout.cursorTo) {
              process.stdout.clearLine(0);
              process.stdout.cursorTo(0);
            }
            process.stdout.write(`Scanning files... ${completed}/${total} (${percentage}%)`);
          }
        }
      );

      // Clear progress line and move to next line
      if (filesToScan.length > 1) {
        if (process.stdout.isTTY && process.stdout.clearLine && process.stdout.cursorTo) {
          process.stdout.clearLine(0);
          process.stdout.cursorTo(0);
        }
        logInfo(`Scanned ${filesToScan.length} file(s)`);
      }

      // Filter to only files with detections
      const filesWithSecrets = allResults.filter((r) => r.detections.length > 0);

      // Report results
      if (filesWithSecrets.length === 0) {
        logSuccess('No secrets detected');
        return 0;
      }

      // Display detections with enhanced formatting
      console.log();
      console.log(chalk.red.bold('❌ Lost Keys: Secrets detected in staged files'));
      console.log();

      let totalDetections = 0;
      for (const result of filesWithSecrets) {
        for (const detection of result.detections) {
          totalDetections++;

          // File path and line number
          console.log(chalk.bold(`${result.filePath}:${detection.line}`));

          // Secret type
          console.log(chalk.dim('│'));
          console.log(`${chalk.dim('│')} ${chalk.red.bold(detection.pattern?.name + ' detected')}`);

          // Show first 10 chars of value
          const displayValue =
            detection.value && detection.value.length > 10
              ? detection.value.substring(0, 10) + '...'
              : detection.value;
          console.log(`${chalk.dim('│')} ${chalk.dim('Found:')} ${chalk.gray(displayValue)}`);

          // Confidence level (for context, but less prominent)
          const confidenceLevel =
            (detection.confidence ?? 0) >= 90
              ? chalk.red('HIGH')
              : (detection.confidence ?? 0) >= 60
                ? chalk.yellow('MEDIUM')
                : chalk.blue('LOW');
          console.log(
            `${chalk.dim('│')} ${chalk.dim('Confidence:')} ${confidenceLevel} ${chalk.dim(`(${detection.confidence}%)`)}`
          );

          // Full remediation steps
          console.log(chalk.dim('│'));
          console.log(`${chalk.dim('│')} ${chalk.yellow.bold('Remediation:')}`);
          const remediationLines = detection.pattern?.remediation.split('\n') || [];
          remediationLines.forEach((line, index) => {
            if (line.trim()) {
              // Number the steps if they start with numbers or bullets
              const trimmedLine = line.trim();
              if (trimmedLine.match(/^[0-9]+\./)) {
                console.log(`${chalk.dim('│')} ${chalk.yellow(trimmedLine)}`);
              } else if (index === 0 || trimmedLine.startsWith('-')) {
                console.log(`${chalk.dim('│')} ${trimmedLine}`);
              } else {
                console.log(`${chalk.dim('│')}   ${trimmedLine}`);
              }
            }
          });

          // Whitelist instructions
          console.log(chalk.dim('│'));
          console.log(`${chalk.dim('│')} ${chalk.cyan.bold('If this is a false positive:')}`);
          console.log(`${chalk.dim('│')} Add to ${chalk.cyan('.lost-keys.yml')}:`);
          console.log(chalk.dim('│'));
          console.log(`${chalk.dim('│')}   ${chalk.dim('whitelist:')}`);
          console.log(`${chalk.dim('│')}     ${chalk.dim('patterns:')}`);
          const whitelistValue = detection.value?.substring(0, 20) || 'detected_value';
          console.log(
            `${chalk.dim('│')}       ${chalk.dim(`- "${whitelistValue}"`)} ${chalk.dim('# ' + detection.pattern?.name)}`
          );
          console.log();
        }
      }

      // Display summary footer
      console.log(
        chalk.red.bold(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
      );
      console.log();
      console.log(
        chalk.red.bold(
          `❌ Found ${totalDetections} secret(s) in ${filesWithSecrets.length} file(s)`
        )
      );
      console.log();

      // Determine exit code based on confidence threshold from config
      const hasHighConfidence = filesWithSecrets.some((r) =>
        r.detections.some((d) => (d.confidence ?? 0) >= config.confidence_threshold)
      );

      // Use block_on_detection from config OR --block flag (either triggers blocking)
      const shouldBlock = config.block_on_detection || options.block;

      if (hasHighConfidence && shouldBlock) {
        console.log(chalk.red.bold('🚫 COMMIT BLOCKED'));
        console.log();
        console.log(chalk.yellow('Next steps:'));
        console.log(chalk.yellow('  1. Remove or rotate the detected secrets'));
        console.log(chalk.yellow('  2. Add false positives to .lost-keys.yml whitelist'));
        console.log(chalk.yellow('  3. Run git commit again'));
        console.log();
        console.log(
          chalk.dim('To commit without blocking: lost-keys scan --staged (without --block)')
        );
        console.log();
        return 1;
      }

      if (hasHighConfidence) {
        console.log(chalk.yellow.bold('⚠️  WARNING: High-confidence secrets detected'));
        console.log();
        console.log(chalk.yellow('Recommendation:'));
        console.log(chalk.yellow('  • Review and rotate these secrets before committing'));
        console.log(chalk.yellow('  • Add to .lost-keys.yml if they are false positives'));
        console.log();
        console.log(chalk.dim('Tip: Use --block flag in pre-commit hook to prevent commits'));
        console.log();
        return 0; // Don't block if --block not specified
      }

      return 0;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logError(`Scan failed: ${errorMessage}`);
      return 2;
    }
  });
}

/**
 * Get list of staged files from git
 * @returns Array of file paths
 */
function getStagedFiles(): string[] {
  try {
    const output = execSync('git diff --cached --name-only --diff-filter=ACM', {
      encoding: 'utf-8',
    });
    return output
      .trim()
      .split('\n')
      .filter((f) => f.length > 0);
  } catch {
    return [];
  }
}
