/**
 * Git hook installation for different hook managers
 */

import * as path from 'path';
import {
  fileExists,
  readFile,
  writeFile,
  appendFile,
  makeExecutable,
  ensureDirectory,
} from '../utils/file-utils';
import { HookManager } from './detector';
import { generateHuskyHook, generateNativeHook, hasLostKeysHook } from './templates';
import { logSuccess, logWarning, logInfo } from '../utils/logger';

/**
 * Hook installation result
 */
export interface HookInstallResult {
  /** Installation was successful */
  success: boolean;
  /** Error message if failed */
  error?: string;
  /** Hook file path that was modified */
  hookPath?: string;
  /** Whether hook was already installed */
  alreadyInstalled?: boolean;
}

/**
 * Install pre-commit hook based on detected hook manager
 * @param hookManager - Detected hook manager type
 * @param gitDir - Path to .git directory
 * @returns Installation result
 */
export function installPreCommitHook(hookManager: HookManager, gitDir: string): HookInstallResult {
  switch (hookManager) {
    case 'husky':
      return installHuskyHook();
    case 'simple-git-hooks':
      return installSimpleGitHook();
    case 'native':
      return installNativeHook(gitDir);
    case 'none':
      return installNativeHook(gitDir);
    default: {
      const manager: never = hookManager;
      return {
        success: false,
        error: `Unknown hook manager: ${String(manager)}`,
      };
    }
  }
}

/**
 * Install hook for Husky
 * @returns Installation result
 */
function installHuskyHook(): HookInstallResult {
  const hookPath = '.husky/pre-commit';
  const hookContent = generateHuskyHook();

  // Check if hook already exists
  if (fileExists(hookPath)) {
    const existing = readFile(hookPath);
    if (existing && hasLostKeysHook(existing)) {
      logInfo('Lost Keys hook already installed in Husky');
      return {
        success: true,
        hookPath,
        alreadyInstalled: true,
      };
    }

    // Append to existing hook
    const updated = existing + '\n\n' + hookContent;
    if (!writeFile(hookPath, updated)) {
      return {
        success: false,
        error: 'Failed to update Husky pre-commit hook',
      };
    }

    if (!makeExecutable(hookPath)) {
      logWarning('Could not make hook executable (may not be needed on your system)');
    }

    logSuccess('Updated Husky pre-commit hook');
    return { success: true, hookPath };
  }

  // Create new hook
  if (!ensureDirectory('.husky')) {
    return {
      success: false,
      error: 'Failed to create .husky directory',
    };
  }

  if (!writeFile(hookPath, hookContent)) {
    return {
      success: false,
      error: 'Failed to create Husky pre-commit hook',
    };
  }

  if (!makeExecutable(hookPath)) {
    logWarning('Could not make hook executable (may not be needed on your system)');
  }

  logSuccess('Created Husky pre-commit hook');
  return { success: true, hookPath };
}

/**
 * Install hook for simple-git-hooks
 * @returns Installation result
 */
function installSimpleGitHook(): HookInstallResult {
  const packageJsonPath = 'package.json';

  if (!fileExists(packageJsonPath)) {
    return {
      success: false,
      error: 'package.json not found',
    };
  }

  const packageJsonContent = readFile(packageJsonPath);
  if (!packageJsonContent) {
    return {
      success: false,
      error: 'Failed to read package.json',
    };
  }

  try {
    const packageJson = JSON.parse(packageJsonContent) as {
      'simple-git-hooks'?: { 'pre-commit'?: string };
      [key: string]: unknown;
    };

    // Check if Lost Keys is already in the pre-commit hook
    const existingHook = packageJson['simple-git-hooks']?.['pre-commit'];
    if (existingHook && existingHook.includes('lost-keys scan')) {
      logInfo('Lost Keys hook already configured in simple-git-hooks');
      return {
        success: true,
        hookPath: packageJsonPath,
        alreadyInstalled: true,
      };
    }

    // Initialize simple-git-hooks if not present
    if (!packageJson['simple-git-hooks']) {
      packageJson['simple-git-hooks'] = {};
    }

    // Set or update pre-commit hook
    const lostKeysCommand = 'npx lost-keys scan --staged --block';
    if (existingHook) {
      packageJson['simple-git-hooks']['pre-commit'] = `${existingHook} && ${lostKeysCommand}`;
    } else {
      packageJson['simple-git-hooks']['pre-commit'] = lostKeysCommand;
    }

    // Write updated package.json
    if (!writeFile(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n')) {
      return {
        success: false,
        error: 'Failed to update package.json',
      };
    }

    logSuccess('Updated simple-git-hooks in package.json');
    logWarning('Run: npx simple-git-hooks to install the hooks');

    return { success: true, hookPath: packageJsonPath };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      error: `Failed to parse or update package.json: ${errorMessage}`,
    };
  }
}

/**
 * Install native git hook
 * @param gitDir - Path to .git directory
 * @returns Installation result
 */
function installNativeHook(gitDir: string): HookInstallResult {
  const hooksDir = path.join(gitDir, 'hooks');
  const hookPath = path.join(hooksDir, 'pre-commit');
  const hookContent = generateNativeHook();

  // Ensure hooks directory exists
  if (!ensureDirectory(hooksDir)) {
    return {
      success: false,
      error: 'Failed to create hooks directory',
    };
  }

  // Check if hook already exists
  if (fileExists(hookPath)) {
    const existing = readFile(hookPath);
    if (existing && hasLostKeysHook(existing)) {
      logInfo('Lost Keys hook already installed');
      return {
        success: true,
        hookPath,
        alreadyInstalled: true,
      };
    }

    // Append to existing hook
    if (!appendFile(hookPath, '\n\n' + hookContent)) {
      return {
        success: false,
        error: 'Failed to update pre-commit hook',
      };
    }

    if (!makeExecutable(hookPath)) {
      return {
        success: false,
        error: 'Failed to make hook executable',
      };
    }

    logSuccess('Updated pre-commit hook');
    return { success: true, hookPath };
  }

  // Create new hook
  if (!writeFile(hookPath, hookContent)) {
    return {
      success: false,
      error: 'Failed to create pre-commit hook',
    };
  }

  if (!makeExecutable(hookPath)) {
    return {
      success: false,
      error: 'Failed to make hook executable',
    };
  }

  logSuccess(`Installed pre-commit hook (${hookPath})`);
  return { success: true, hookPath };
}
