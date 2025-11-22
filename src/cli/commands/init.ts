/**
 * Init command - Initialize Lost Keys in a git repository
 */

import * as yaml from 'js-yaml';
import { DEFAULT_CONFIG } from '../../config/defaults';
import { detectGitEnvironment } from '../../git/detector';
import { installPreCommitHook } from '../../git/hook-installer';
import { fileExists, writeFile } from '../../utils/file-utils';
import { logError, logHeader, logInfo, logSuccess, logNextSteps } from '../../utils/logger';

/**
 * Configuration file name
 */
const CONFIG_FILE = '.lost-keys.yml';

/**
 * Execute the init command
 * @returns Exit code (0 = success, 1 = error)
 */
export async function initCommand(): Promise<number> {
  logHeader('Initializing Lost Keys...');

  // 1. Detect git environment
  const gitEnv = await detectGitEnvironment();

  if (!gitEnv.isGitRepo) {
    logError('Not a git repository');
    logInfo('Run "git init" first, then run "lost-keys init" again');
    return 1;
  }

  logSuccess('Detected git repository');

  if (!gitEnv.gitDir) {
    logError('Could not locate .git directory');
    return 1;
  }

  // 2. Create configuration file
  const configCreated = createConfigFile();
  if (!configCreated) {
    logError('Failed to create configuration file');
    return 1;
  }

  // 3. Install pre-commit hook
  // For now, always install native hook for maximum compatibility
  // TODO: Add proper Husky/simple-git-hooks integration
  const hookResult = installPreCommitHook('native', gitEnv.gitDir);

  if (!hookResult.success) {
    logError(`Failed to install hook: ${hookResult.error || 'Unknown error'}`);
    return 1;
  }

  // Log info about detected hook manager
  if (gitEnv.hookManager !== 'native' && gitEnv.hookManager !== 'none') {
    logInfo(`Detected ${gitEnv.hookManager} hook manager`);
    logInfo('Installing native git hook for compatibility');
  }

  // Success message
  console.log(); // blank line
  logSuccess('Lost Keys is now protecting your commits!');

  // Show next steps
  logNextSteps();

  return 0;
}

/**
 * Create .lost-keys.yml configuration file
 * @returns True if successful
 */
function createConfigFile(): boolean {
  // Check if config already exists
  if (fileExists(CONFIG_FILE)) {
    logInfo(`Configuration file already exists: ${CONFIG_FILE}`);
    return true;
  }

  try {
    // Generate YAML from default config
    const yamlContent = yaml.dump(DEFAULT_CONFIG, {
      indent: 2,
      lineWidth: 100,
      noRefs: true,
    });

    // Write to file
    if (!writeFile(CONFIG_FILE, yamlContent)) {
      return false;
    }

    logSuccess(`Created configuration file: ${CONFIG_FILE}`);
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logError(`Failed to generate configuration: ${errorMessage}`);
    return false;
  }
}
