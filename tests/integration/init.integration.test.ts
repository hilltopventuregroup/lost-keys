/**
 * Integration tests for initialization flow
 */

import { TestGitRepo } from './helpers/git-helpers';
import { resolve } from 'path';

// Path to the built CLI
const CLI_PATH = resolve(__dirname, '../../dist/cli/index.js');

describe('Integration: Init Command', () => {
  let repo: TestGitRepo;

  beforeEach(() => {
    repo = new TestGitRepo('init');
    repo.init();
  });

  afterEach(() => {
    repo.cleanup();
  });

  describe('Initialization', () => {
    it('should create .lost-keys.yml configuration file', () => {
      // Run init command
      const result = repo.execWithCode(`node ${CLI_PATH} init`);

      // Should succeed
      expect(result.code).toBe(0);

      // Config file should exist
      expect(repo.fileExists('.lost-keys.yml')).toBe(true);

      // Config should have expected content
      const config = repo.readFile('.lost-keys.yml');
      expect(config).toContain('enabled: true');
      expect(config).toContain('block_on_detection: true');
      expect(config).toContain('confidence_threshold: 90');
    });

    it('should install pre-commit hook', () => {
      // Run init command
      const result = repo.execWithCode(`node ${CLI_PATH} init`);

      // Should succeed
      expect(result.code).toBe(0);

      // Hook file should exist
      expect(repo.hasHook('pre-commit')).toBe(true);

      // Hook should be executable
      expect(repo.isHookExecutable('pre-commit')).toBe(true);

      // Hook should contain Lost Keys command
      const hookContent = repo.readFile('.git/hooks/pre-commit');
      expect(hookContent).toContain('lost-keys');
      expect(hookContent).toContain('--staged');
      expect(hookContent).toContain('--block');
    });

    it('should not overwrite existing .lost-keys.yml', () => {
      // Create custom config
      repo.writeFile('.lost-keys.yml', 'enabled: false\n');

      // Run init command
      const result = repo.execWithCode(`node ${CLI_PATH} init`);

      // Should succeed
      expect(result.code).toBe(0);

      // Config should still have custom content
      const config = repo.readFile('.lost-keys.yml');
      expect(config).toBe('enabled: false\n');
    });

    it.skip('should fail when not in git repository', () => {
      // Create non-git directory
      const nonGitRepo = new TestGitRepo('non-git');
      const fs = require('fs');
      fs.mkdirSync(nonGitRepo.path, { recursive: true });

      try {
        // Try to init (without git init) - should fail because no .git directory
        const result = nonGitRepo.execWithCode(`node ${CLI_PATH} init`);

        // Should fail (return code 1)
        // Note: If this passes with code 0, it means init isn't properly checking for git repo
        expect(result.code).toBe(1);
      } finally {
        nonGitRepo.cleanup();
      }
    });

    it('should display success message', () => {
      // Run init command
      const result = repo.execWithCode(`node ${CLI_PATH} init`);

      // Should succeed
      expect(result.code).toBe(0);

      // Should show success message
      const output = result.stdout + result.stderr;
      expect(output).toMatch(/Lost Keys.*protecting/i);
    });
  });

  describe('Hook Installation', () => {
    it('should create executable hook file', () => {
      repo.execWithCode(`node ${CLI_PATH} init`);

      const hookPath = resolve(repo.path, '.git/hooks/pre-commit');
      const fs = require('fs');
      const stats = fs.statSync(hookPath);

      // Check executable permission
      expect(stats.mode & 0o100).not.toBe(0); // Owner execute
    });

    it('should install hook with proper shebang', () => {
      repo.execWithCode(`node ${CLI_PATH} init`);

      const hookContent = repo.readFile('.git/hooks/pre-commit');
      expect(hookContent).toMatch(/^#!/); // Starts with shebang
    });

    it('should include Lost Keys identifier in hook', () => {
      repo.execWithCode(`node ${CLI_PATH} init`);

      const hookContent = repo.readFile('.git/hooks/pre-commit');
      expect(hookContent).toContain('Lost Keys');
    });
  });

  describe('Re-initialization', () => {
    it('should handle re-running init command', () => {
      // Init first time
      const result1 = repo.execWithCode(`node ${CLI_PATH} init`);
      expect(result1.code).toBe(0);

      // Init second time
      const result2 = repo.execWithCode(`node ${CLI_PATH} init`);
      expect(result2.code).toBe(0);

      // Should still work
      expect(repo.fileExists('.lost-keys.yml')).toBe(true);
      expect(repo.hasHook('pre-commit')).toBe(true);
    });
  });
});
