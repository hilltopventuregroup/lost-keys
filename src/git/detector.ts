/**
 * Git repository and hook manager detection
 */

import { simpleGit, SimpleGit } from 'simple-git';
import { directoryExists, fileExists, readFile } from '../utils/file-utils';

/**
 * Types of hook managers detected
 */
export type HookManager = 'husky' | 'simple-git-hooks' | 'native' | 'none';

/**
 * Git detection result
 */
export interface GitDetectionResult {
  /** Is current directory a git repository */
  isGitRepo: boolean;
  /** Detected hook manager type */
  hookManager: HookManager;
  /** Path to git directory */
  gitDir: string | null;
}

/**
 * Detect if current directory is a git repository
 * @returns True if in git repository
 */
export async function isGitRepository(): Promise<boolean> {
  try {
    const git: SimpleGit = simpleGit();
    const isRepo = await git.checkIsRepo();
    return isRepo;
  } catch {
    return false;
  }
}

/**
 * Get path to .git directory
 * @returns Path to .git directory or null if not found
 */
export async function getGitDirectory(): Promise<string | null> {
  try {
    const git: SimpleGit = simpleGit();
    const gitDir = await git.revparse(['--git-dir']);
    return gitDir.trim();
  } catch {
    return null;
  }
}

/**
 * Detect which hook manager is being used
 * @returns Hook manager type
 */
export function detectHookManager(): HookManager {
  // Check for Husky (has .husky directory)
  if (directoryExists('.husky')) {
    return 'husky';
  }

  // Check for simple-git-hooks (has simple-git-hooks in package.json)
  if (fileExists('package.json')) {
    const packageJson = readFile('package.json');
    if (packageJson) {
      try {
        const pkg = JSON.parse(packageJson) as { 'simple-git-hooks'?: unknown };
        if (pkg['simple-git-hooks']) {
          return 'simple-git-hooks';
        }
      } catch {
        // Invalid JSON, continue
      }
    }
  }

  // Check for native git hooks (.git/hooks exists)
  if (directoryExists('.git/hooks')) {
    return 'native';
  }

  return 'none';
}

/**
 * Perform full git detection
 * @returns Git detection result with repo status and hook manager
 */
export async function detectGitEnvironment(): Promise<GitDetectionResult> {
  const isRepo = await isGitRepository();
  const gitDir = isRepo ? await getGitDirectory() : null;
  const hookManager = isRepo ? detectHookManager() : 'none';

  return {
    isGitRepo: isRepo,
    hookManager,
    gitDir,
  };
}
