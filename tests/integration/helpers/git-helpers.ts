/**
 * Helper utilities for integration tests with git repositories
 */

import { execSync } from 'child_process';
import { mkdirSync, rmSync, existsSync, writeFileSync } from 'fs';
import { resolve, join } from 'path';

/**
 * Temporary git repository for testing
 */
export class TestGitRepo {
  public readonly path: string;

  constructor(testName: string) {
    this.path = resolve(__dirname, `../../test-integration-${testName}-${Date.now()}`);
  }

  /**
   * Initialize a new git repository
   */
  init(): void {
    // Create directory
    if (!existsSync(this.path)) {
      mkdirSync(this.path, { recursive: true });
    }

    // Initialize git
    this.exec('git init');
    this.exec('git config user.email "test@example.com"');
    this.exec('git config user.name "Test User"');
  }

  /**
   * Execute a command in the repository
   */
  exec(command: string): string {
    try {
      return execSync(command, {
        cwd: this.path,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (error: any) {
      // Return stderr if available, otherwise throw
      if (error.stderr) {
        throw new Error(`Command failed: ${command}\n${error.stderr}`);
      }
      throw error;
    }
  }

  /**
   * Execute a command and return exit code (doesn't throw on error)
   */
  execWithCode(command: string): { code: number; stdout: string; stderr: string } {
    try {
      const stdout = execSync(command, {
        cwd: this.path,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      return { code: 0, stdout, stderr: '' };
    } catch (error: any) {
      return {
        code: error.status || 1,
        stdout: error.stdout || '',
        stderr: error.stderr || '',
      };
    }
  }

  /**
   * Write a file to the repository
   */
  writeFile(filename: string, content: string): void {
    const filePath = join(this.path, filename);
    writeFileSync(filePath, content, 'utf-8');
  }

  /**
   * Create and commit a file
   */
  commitFile(filename: string, content: string, message: string): void {
    this.writeFile(filename, content);
    this.exec(`git add ${filename}`);
    this.exec(`git commit -m "${message}"`);
  }

  /**
   * Add file to staging
   */
  addFile(filename: string): void {
    this.exec(`git add ${filename}`);
  }

  /**
   * Check if file exists in repo
   */
  fileExists(filename: string): boolean {
    return existsSync(join(this.path, filename));
  }

  /**
   * Read file content
   */
  readFile(filename: string): string {
    const fs = require('fs');
    return fs.readFileSync(join(this.path, filename), 'utf-8');
  }

  /**
   * Check if hook is installed
   */
  hasHook(hookName: string): boolean {
    return existsSync(join(this.path, '.git', 'hooks', hookName));
  }

  /**
   * Check if hook is executable
   */
  isHookExecutable(hookName: string): boolean {
    const fs = require('fs');
    try {
      const stats = fs.statSync(join(this.path, '.git', 'hooks', hookName));
      // Check if executable bit is set (octal 111 = user+group+other execute)
      return (stats.mode & 0o111) !== 0;
    } catch {
      return false;
    }
  }

  /**
   * Replace hook content to use direct node execution for testing
   * @param cliPath - Path to the built CLI
   */
  patchHookForTesting(cliPath: string): void {
    const hookPath = join(this.path, '.git/hooks/pre-commit');
    const fs = require('fs');

    if (!fs.existsSync(hookPath)) {
      return;
    }

    // Read current hook
    let hookContent = fs.readFileSync(hookPath, 'utf-8');

    // Replace npx lost-keys with direct node call
    hookContent = hookContent.replace(
      /npx lost-keys/g,
      `node ${cliPath}`
    );

    // Write back
    fs.writeFileSync(hookPath, hookContent, { mode: 0o755 });
  }

  /**
   * Install package.json for hook manager tests
   */
  installPackageJson(content: Record<string, any>): void {
    this.writeFile('package.json', JSON.stringify(content, null, 2));
  }

  /**
   * Create Husky directory structure
   */
  createHuskyStructure(): void {
    const huskyDir = join(this.path, '.husky');
    if (!existsSync(huskyDir)) {
      mkdirSync(huskyDir, { recursive: true });
    }
  }

  /**
   * Clean up repository
   */
  cleanup(): void {
    if (existsSync(this.path)) {
      rmSync(this.path, { recursive: true, force: true });
    }
  }
}

/**
 * Sample files with secrets for testing
 */
export const SAMPLE_FILES = {
  withAWSKey: `
const config = {
  region: 'us-east-1',
  accessKey: 'AKIAIOSFODNN7REALKEY',
  secretKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYrealKEY'
};
`,
  withGitHubToken: `
const GITHUB_TOKEN = 'ghp_9s8d7f6g5h4j3k2m1n0p9o8i7u6y5t4r3e2w1q';

async function fetchRepo() {
  // Use token
}
`,
  withStripeKey: `
const stripe = require('stripe')('sk_live_EXAMPLE_NOT_REAL_abcdefghijklm');
`,
  withMultipleSecrets: `
// AWS credentials
const AWS_KEY = 'AKIAIOSFODNN7REALKEY';
const GITHUB_TOKEN = 'ghp_9s8d7f6g5h4j3k2m1n0p9o8i7u6y5t4r3e2w1q';
`,
  noSecrets: `
const config = {
  appName: 'MyApp',
  version: '1.0.0',
  debug: true
};
`,
  withTestKey: `
const TEST_KEY = 'test-key-12345';
const EXAMPLE_KEY = 'EXAMPLE_API_KEY';
`,
};
