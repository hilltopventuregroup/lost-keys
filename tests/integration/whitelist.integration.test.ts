/**
 * Integration tests for whitelist functionality
 */

import { TestGitRepo, SAMPLE_FILES } from './helpers/git-helpers';
import { resolve } from 'path';

const CLI_PATH = resolve(__dirname, '../../dist/cli/index.js');

describe('Integration: Whitelist', () => {
  let repo: TestGitRepo;

  beforeEach(() => {
    repo = new TestGitRepo('whitelist');
    repo.init();
    // Initialize Lost Keys
    repo.execWithCode(`node ${CLI_PATH} init`);
    // Patch hook to use direct CLI path for testing
    repo.patchHookForTesting(CLI_PATH);
  });

  afterEach(() => {
    repo.cleanup();
  });

  describe('Whitelist patterns', () => {
    it('should allow commit with whitelisted pattern', () => {
      // Add pattern to whitelist
      repo.exec(`node ${CLI_PATH} whitelist add "AKIAIOSFODNN7REALKEY"`);

      // Create file with that exact pattern
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add config"');

      // Should succeed (whitelisted)
      expect(result.code).toBe(0);
    });

    it('should allow commit with wildcard pattern', () => {
      // Add wildcard pattern
      repo.exec(`node ${CLI_PATH} whitelist add "test-key-*"`);

      // Create file with matching pattern
      repo.writeFile('config.ts', SAMPLE_FILES.withTestKey);
      repo.addFile('config.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add config"');

      // Should succeed (matches wildcard)
      expect(result.code).toBe(0);
    });

    it('should block non-whitelisted secrets', () => {
      // Add pattern for AWS key
      repo.exec(`node ${CLI_PATH} whitelist add "AKIAIOSFODNN7EXAMPLE"`);

      // Create file with GitHub token (not whitelisted)
      repo.writeFile('auth.ts', SAMPLE_FILES.withGitHubToken);
      repo.addFile('auth.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add auth"');

      // Should fail (GitHub token not whitelisted)
      expect(result.code).toBe(1);
    });
  });

  describe('Whitelist management commands', () => {
    it('should add pattern via CLI', () => {
      // Add pattern
      const result = repo.execWithCode(`node ${CLI_PATH} whitelist add "test-pattern"`);

      // Should succeed
      expect(result.code).toBe(0);

      // Pattern should be in config
      const config = repo.readFile('.lost-keys.yml');
      expect(config).toContain('test-pattern');
    });

    it('should list whitelisted patterns', () => {
      // Add some patterns
      repo.exec(`node ${CLI_PATH} whitelist add "pattern1"`);
      repo.exec(`node ${CLI_PATH} whitelist add "pattern2"`);

      // List patterns
      const result = repo.execWithCode(`node ${CLI_PATH} whitelist list`);

      // Should succeed and show patterns
      expect(result.code).toBe(0);
      const output = result.stdout + result.stderr;
      expect(output).toContain('pattern1');
      expect(output).toContain('pattern2');
    });

    it('should remove pattern via CLI', () => {
      // Add pattern
      repo.exec(`node ${CLI_PATH} whitelist add "test-pattern"`);

      // Remove pattern
      const result = repo.execWithCode(`node ${CLI_PATH} whitelist remove "test-pattern"`);

      // Should succeed
      expect(result.code).toBe(0);

      // Pattern should not be in config
      const config = repo.readFile('.lost-keys.yml');
      expect(config).not.toContain('test-pattern');
    });

    it('should clear all patterns with --yes flag', () => {
      // Add patterns
      repo.exec(`node ${CLI_PATH} whitelist add "pattern1"`);
      repo.exec(`node ${CLI_PATH} whitelist add "pattern2"`);

      // Clear all
      const result = repo.execWithCode(`node ${CLI_PATH} whitelist clear --yes`);

      // Should succeed
      expect(result.code).toBe(0);

      // List should be empty
      const listResult = repo.execWithCode(`node ${CLI_PATH} whitelist list`);
      const output = listResult.stdout + listResult.stderr;
      expect(output).toMatch(/no patterns|empty/i);
    });
  });

  describe('Whitelist file patterns', () => {
    it('should skip .env.example files', () => {
      // Create .env.example with secrets (should be skipped by default)
      repo.writeFile('.env.example', 'AWS_KEY=AKIAIOSFODNN7EXAMPLE');
      repo.addFile('.env.example');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add example env"');

      // Should succeed (example files skipped)
      expect(result.code).toBe(0);
    });

    it('should skip .sample files', () => {
      // Create .sample file with secrets
      repo.writeFile('config.sample.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.sample.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add sample config"');

      // Should succeed (sample files skipped)
      expect(result.code).toBe(0);
    });

    it('should skip test files', () => {
      // Create test file with secrets
      repo.writeFile('auth.test.ts', SAMPLE_FILES.withGitHubToken);
      repo.addFile('auth.test.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add test"');

      // Should succeed (test files skipped)
      expect(result.code).toBe(0);
    });
  });

  describe('Real-world scenarios', () => {
    it('should handle false positives with whitelist', () => {
      // Create file with constant that looks like a key
      repo.writeFile('constants.ts', `
        export const DOCS_KEY = 'AKIAIOSFODNN7DOCSKEY';
        export const TEST_TOKEN = 'ghp_9s8d7f6g5h4j3k2m1n0p9o8i7u6y5t4r3e2w1q';
      `);
      repo.addFile('constants.ts');

      // First attempt should fail
      const firstAttempt = repo.execWithCode('git commit -m "Add constants"');
      expect(firstAttempt.code).toBe(1);

      // Add to whitelist
      repo.exec(`node ${CLI_PATH} whitelist add "AKIAIOSFODNN7DOCSKEY"`);
      repo.exec(`node ${CLI_PATH} whitelist add "ghp_9s8d7f6g5h4j3k2m1n0p9o8i7u6y5t4r3e2w1q"`);

      // Second attempt should succeed
      const secondAttempt = repo.execWithCode('git commit -m "Add constants"');
      expect(secondAttempt.code).toBe(0);
    });

    it('should handle partial secret matching', () => {
      // Add prefix wildcard
      repo.exec(`node ${CLI_PATH} whitelist add "AKIA*EXAMPLE"`);

      // Create file with matching pattern
      repo.writeFile('config.ts', 'const key = "AKIAIOSFODNN7EXAMPLE";');
      repo.addFile('config.ts');

      // Should succeed
      const result = repo.execWithCode('git commit -m "Add config"');
      expect(result.code).toBe(0);
    });
  });

  describe('Whitelist persistence', () => {
    it('should persist whitelist across commands', () => {
      // Add pattern
      repo.exec(`node ${CLI_PATH} whitelist add "test-pattern"`);

      // Create new file with pattern
      repo.writeFile('file1.ts', 'const key = "test-pattern-12345";');
      repo.addFile('file1.ts');
      repo.execWithCode('git commit -m "Add file1"');

      // Add another file with same pattern
      repo.writeFile('file2.ts', 'const key = "test-pattern-67890";');
      repo.addFile('file2.ts');

      // Should still be whitelisted
      const result = repo.execWithCode('git commit -m "Add file2"');
      expect(result.code).toBe(0);
    });

    it('should maintain whitelist after reinitializing', () => {
      // Add pattern
      repo.exec(`node ${CLI_PATH} whitelist add "test-pattern"`);

      // Re-init (should not overwrite config)
      repo.execWithCode(`node ${CLI_PATH} init`);

      // Pattern should still be there
      const config = repo.readFile('.lost-keys.yml');
      expect(config).toContain('test-pattern');
    });
  });
});
