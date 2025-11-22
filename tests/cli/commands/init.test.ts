/**
 * Tests for init command
 */

import { initCommand } from '../../../src/cli/commands/init';
import * as gitDetector from '../../../src/git/detector';
import * as hookInstaller from '../../../src/git/hook-installer';
import * as fileUtils from '../../../src/utils/file-utils';
import { existsSync, unlinkSync, mkdirSync, rmSync } from 'fs';
import { resolve } from 'path';

// Mock modules
jest.mock('../../../src/utils/logger');

const TEST_DIR = resolve(__dirname, '../../test-init-temp');

describe('Init Command', () => {
  beforeAll(() => {
    // Create test directory
    if (!existsSync(TEST_DIR)) {
      mkdirSync(TEST_DIR, { recursive: true });
    }
  });

  afterEach(() => {
    // Clean up config file if created
    const configPath = resolve(process.cwd(), '.lost-keys.yml');
    if (existsSync(configPath)) {
      unlinkSync(configPath);
    }
  });

  afterAll(() => {
    // Remove test directory
    if (existsSync(TEST_DIR)) {
      rmSync(TEST_DIR, { recursive: true, force: true });
    }
  });

  describe('Git repository detection', () => {
    it('should fail when not in a git repository', async () => {
      jest.spyOn(gitDetector, 'detectGitEnvironment').mockResolvedValue({
        isGitRepo: false,
        gitDir: null,
        hookManager: 'none',
      });

      const exitCode = await initCommand();
      expect(exitCode).toBe(1);
    });

    it('should fail when git directory cannot be located', async () => {
      jest.spyOn(gitDetector, 'detectGitEnvironment').mockResolvedValue({
        isGitRepo: true,
        gitDir: null,
        hookManager: 'native',
      });

      const exitCode = await initCommand();
      expect(exitCode).toBe(1);
    });

    it('should succeed when git repository is detected', async () => {
      jest.spyOn(gitDetector, 'detectGitEnvironment').mockResolvedValue({
        isGitRepo: true,
        gitDir: TEST_DIR,
        hookManager: 'native',
      });

      jest.spyOn(hookInstaller, 'installPreCommitHook').mockReturnValue({
        success: true,
      });

      const exitCode = await initCommand();
      expect(exitCode).toBe(0);
    });
  });

  describe('Configuration file creation', () => {
    it('should create .lost-keys.yml if it does not exist', async () => {
      jest.spyOn(gitDetector, 'detectGitEnvironment').mockResolvedValue({
        isGitRepo: true,
        gitDir: TEST_DIR,
        hookManager: 'native',
      });

      jest.spyOn(hookInstaller, 'installPreCommitHook').mockReturnValue({
        success: true,
      });

      const exitCode = await initCommand();
      expect(exitCode).toBe(0);

      // Verify config file was created
      const configPath = resolve(process.cwd(), '.lost-keys.yml');
      expect(existsSync(configPath)).toBe(true);
    });

    it('should not overwrite existing .lost-keys.yml', async () => {
      // Create existing config
      const configPath = resolve(process.cwd(), '.lost-keys.yml');
      fileUtils.writeFile(configPath, 'enabled: false\n');

      jest.spyOn(gitDetector, 'detectGitEnvironment').mockResolvedValue({
        isGitRepo: true,
        gitDir: TEST_DIR,
        hookManager: 'native',
      });

      jest.spyOn(hookInstaller, 'installPreCommitHook').mockReturnValue({
        success: true,
      });

      const exitCode = await initCommand();
      expect(exitCode).toBe(0);

      // Verify original config was preserved
      const content = fileUtils.readFile(configPath);
      expect(content).toContain('enabled: false');
    });
  });

  describe('Pre-commit hook installation', () => {
    it('should install pre-commit hook successfully', async () => {
      jest.spyOn(gitDetector, 'detectGitEnvironment').mockResolvedValue({
        isGitRepo: true,
        gitDir: TEST_DIR,
        hookManager: 'native',
      });

      const installSpy = jest
        .spyOn(hookInstaller, 'installPreCommitHook')
        .mockReturnValue({
          success: true,
        });

      const exitCode = await initCommand();
      expect(exitCode).toBe(0);
      expect(installSpy).toHaveBeenCalled();
    });

    it('should fail when hook installation fails', async () => {
      jest.spyOn(gitDetector, 'detectGitEnvironment').mockResolvedValue({
        isGitRepo: true,
        gitDir: TEST_DIR,
        hookManager: 'native',
      });

      jest.spyOn(hookInstaller, 'installPreCommitHook').mockReturnValue({
        success: false,
        error: 'Failed to write hook file',
      });

      const exitCode = await initCommand();
      expect(exitCode).toBe(1);
    });
  });

  describe('Error handling', () => {
    it('should handle config file write errors', async () => {
      jest.spyOn(gitDetector, 'detectGitEnvironment').mockResolvedValue({
        isGitRepo: true,
        gitDir: TEST_DIR,
        hookManager: 'native',
      });

      // Mock writeFile to fail
      jest.spyOn(fileUtils, 'writeFile').mockReturnValue(false);

      const exitCode = await initCommand();
      expect(exitCode).toBe(1);
    });
  });
});
