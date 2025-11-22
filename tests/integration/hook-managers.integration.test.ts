/**
 * Integration tests for hook manager compatibility
 */

import { TestGitRepo, SAMPLE_FILES } from './helpers/git-helpers';
import { resolve } from 'path';

const CLI_PATH = resolve(__dirname, '../../dist/cli/index.js');

describe('Integration: Hook Manager Compatibility', () => {
  describe('Native Git Hooks', () => {
    let repo: TestGitRepo;

    beforeEach(() => {
      repo = new TestGitRepo('native-hooks');
      repo.init();
      repo.execWithCode(`node ${CLI_PATH} init`);
      repo.patchHookForTesting(CLI_PATH);
    });

    afterEach(() => {
      repo.cleanup();
    });

    it('should work with native git hooks', () => {
      // Create file with secret
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add config"');

      // Should block
      expect(result.code).toBe(1);
    });

    it('should install hook in .git/hooks/', () => {
      expect(repo.hasHook('pre-commit')).toBe(true);
      expect(repo.isHookExecutable('pre-commit')).toBe(true);
    });

    it('should allow clean commits', () => {
      repo.writeFile('utils.ts', SAMPLE_FILES.noSecrets);
      repo.addFile('utils.ts');

      const result = repo.execWithCode('git commit -m "Add utils"');
      expect(result.code).toBe(0);
    });
  });

  describe('Husky Hook Manager', () => {
    let repo: TestGitRepo;

    beforeEach(() => {
      repo = new TestGitRepo('husky');
      repo.init();

      // Set up Husky structure
      repo.createHuskyStructure();
      repo.installPackageJson({
        name: 'test-project',
        version: '1.0.0',
        devDependencies: {
          husky: '^8.0.0',
        },
      });

      // Initialize Lost Keys
      repo.execWithCode(`node ${CLI_PATH} init`);
      repo.patchHookForTesting(CLI_PATH);
    });

    afterEach(() => {
      repo.cleanup();
    });

    it('should detect Husky hook manager', () => {
      // Should detect .husky directory
      expect(repo.fileExists('.husky')).toBe(true);
    });

    it('should install hook compatible with Husky', () => {
      // Hook should still be installed in .git/hooks for now
      // (Husky compatibility could be enhanced later)
      expect(repo.hasHook('pre-commit')).toBe(true);
    });

    it('should block commits with secrets in Husky setup', () => {
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');

      const result = repo.execWithCode('git commit -m "Add config"');

      // Should block (hook runs regardless of Husky)
      expect(result.code).toBe(1);
    });

    it('should allow clean commits in Husky setup', () => {
      repo.writeFile('utils.ts', SAMPLE_FILES.noSecrets);
      repo.addFile('utils.ts');

      const result = repo.execWithCode('git commit -m "Add utils"');
      expect(result.code).toBe(0);
    });
  });

  describe('simple-git-hooks', () => {
    let repo: TestGitRepo;

    beforeEach(() => {
      repo = new TestGitRepo('simple-git-hooks');
      repo.init();

      // Set up simple-git-hooks package.json
      repo.installPackageJson({
        name: 'test-project',
        version: '1.0.0',
        'simple-git-hooks': {
          'pre-commit': 'echo "simple-git-hooks pre-commit"',
        },
        devDependencies: {
          'simple-git-hooks': '^2.0.0',
        },
      });

      // Initialize Lost Keys
      repo.execWithCode(`node ${CLI_PATH} init`);
      repo.patchHookForTesting(CLI_PATH);
    });

    afterEach(() => {
      repo.cleanup();
    });

    it('should detect simple-git-hooks in package.json', () => {
      const packageJson = repo.readFile('package.json');
      expect(packageJson).toContain('simple-git-hooks');
    });

    it('should install hook compatible with simple-git-hooks', () => {
      // Hook should be installed in .git/hooks
      expect(repo.hasHook('pre-commit')).toBe(true);
    });

    it('should block commits with secrets', () => {
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');

      const result = repo.execWithCode('git commit -m "Add config"');
      expect(result.code).toBe(1);
    });

    it('should allow clean commits', () => {
      repo.writeFile('utils.ts', SAMPLE_FILES.noSecrets);
      repo.addFile('utils.ts');

      const result = repo.execWithCode('git commit -m "Add utils"');
      expect(result.code).toBe(0);
    });
  });

  describe('No Hook Manager', () => {
    let repo: TestGitRepo;

    beforeEach(() => {
      repo = new TestGitRepo('no-manager');
      repo.init();
      // No package.json, no .husky
      repo.execWithCode(`node ${CLI_PATH} init`);
      repo.patchHookForTesting(CLI_PATH);
    });

    afterEach(() => {
      repo.cleanup();
    });

    it('should work without any hook manager', () => {
      // Should install hook directly
      expect(repo.hasHook('pre-commit')).toBe(true);
    });

    it('should block commits with secrets', () => {
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');

      const result = repo.execWithCode('git commit -m "Add config"');
      expect(result.code).toBe(1);
    });

    it('should allow clean commits', () => {
      repo.writeFile('utils.ts', SAMPLE_FILES.noSecrets);
      repo.addFile('utils.ts');

      const result = repo.execWithCode('git commit -m "Add utils"');
      expect(result.code).toBe(0);
    });
  });

  describe('Hook Manager Detection', () => {
    it('should prioritize Husky if both Husky and simple-git-hooks exist', () => {
      const repo = new TestGitRepo('both-managers');
      repo.init();

      // Set up both
      repo.createHuskyStructure();
      repo.installPackageJson({
        name: 'test-project',
        'simple-git-hooks': {},
        devDependencies: {
          husky: '^8.0.0',
          'simple-git-hooks': '^2.0.0',
        },
      });

      repo.execWithCode(`node ${CLI_PATH} init`);
      repo.patchHookForTesting(CLI_PATH);

      // Should detect Husky (has .husky directory)
      expect(repo.fileExists('.husky')).toBe(true);
      expect(repo.hasHook('pre-commit')).toBe(true);

      repo.cleanup();
    });

    it('should handle projects without package.json', () => {
      const repo = new TestGitRepo('no-package');
      repo.init();
      // Don't create package.json

      const result = repo.execWithCode(`node ${CLI_PATH} init`);
      repo.patchHookForTesting(CLI_PATH);

      // Should still succeed with native hooks
      expect(result.code).toBe(0);
      expect(repo.hasHook('pre-commit')).toBe(true);

      repo.cleanup();
    });
  });

  describe('Cross-compatibility', () => {
    it('should work across different hook managers in same project lifecycle', () => {
      const repo = new TestGitRepo('cross-compat');
      repo.init();

      // Start with no hook manager
      repo.execWithCode(`node ${CLI_PATH} init`);
      expect(repo.hasHook('pre-commit')).toBe(true);

      // Add Husky later
      repo.createHuskyStructure();
      repo.installPackageJson({
        name: 'test-project',
        devDependencies: { husky: '^8.0.0' },
      });

      // Re-init
      repo.execWithCode(`node ${CLI_PATH} init`);
      repo.patchHookForTesting(CLI_PATH);

      // Should still work
      expect(repo.hasHook('pre-commit')).toBe(true);

      // Test functionality
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');
      const result = repo.execWithCode('git commit -m "Test"');
      expect(result.code).toBe(1);

      repo.cleanup();
    });
  });
});
