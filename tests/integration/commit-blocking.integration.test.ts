/**
 * Integration tests for commit blocking with secrets
 */

import { TestGitRepo, SAMPLE_FILES } from './helpers/git-helpers';
import { resolve } from 'path';

const CLI_PATH = resolve(__dirname, '../../dist/cli/index.js');

describe('Integration: Commit Blocking', () => {
  let repo: TestGitRepo;

  beforeEach(() => {
    repo = new TestGitRepo('blocking');
    repo.init();
    // Initialize Lost Keys
    repo.execWithCode(`node ${CLI_PATH} init`);
    // Patch hook to use direct CLI path for testing
    repo.patchHookForTesting(CLI_PATH);
  });

  afterEach(() => {
    repo.cleanup();
  });

  describe('Block commits with secrets', () => {
    it('should block commit with AWS access key', () => {
      // Create file with AWS key
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add config"');

      // Should fail
      expect(result.code).toBe(1);

      // Should show secret detected message
      const output = result.stdout + result.stderr;
      expect(output).toMatch(/AWS Access Key/i);
      expect(output).toMatch(/secret.*detected/i);
    });

    it('should block commit with GitHub token', () => {
      // Create file with GitHub token
      repo.writeFile('auth.ts', SAMPLE_FILES.withGitHubToken);
      repo.addFile('auth.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add auth"');

      // Should fail
      expect(result.code).toBe(1);

      // Should show secret detected message
      const output = result.stdout + result.stderr;
      expect(output).toMatch(/GitHub.*Token/i);
    });

    it('should block commit with Stripe key', () => {
      // Create file with Stripe key
      repo.writeFile('payment.ts', SAMPLE_FILES.withStripeKey);
      repo.addFile('payment.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add payment"');

      // Should fail
      expect(result.code).toBe(1);

      // Should show secret detected message
      const output = result.stdout + result.stderr;
      expect(output).toMatch(/Stripe/i);
    });

    it('should block commit with multiple secrets', () => {
      // Create file with multiple secrets
      repo.writeFile('secrets.ts', SAMPLE_FILES.withMultipleSecrets);
      repo.addFile('secrets.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add secrets"');

      // Should fail
      expect(result.code).toBe(1);

      // Should show both secrets
      const output = result.stdout + result.stderr;
      expect(output).toMatch(/AWS/i);
      expect(output).toMatch(/GitHub/i);
    });
  });

  describe('Allow commits without secrets', () => {
    it('should allow commit with no secrets', () => {
      // Create file without secrets
      repo.writeFile('config.ts', SAMPLE_FILES.noSecrets);
      repo.addFile('config.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add config"');

      // Should succeed
      expect(result.code).toBe(0);

      // Verify commit was created
      const log = repo.exec('git log --oneline');
      expect(log).toContain('Add config');
    });

    it('should allow commit with normal code', () => {
      // Create normal JavaScript file
      repo.writeFile('utils.ts', `
        export function greet(name: string): string {
          return \`Hello, \${name}!\`;
        }
      `);
      repo.addFile('utils.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add utils"');

      // Should succeed
      expect(result.code).toBe(0);
    });

    it('should allow empty commit', () => {
      // Try to commit with --allow-empty
      const result = repo.execWithCode('git commit --allow-empty -m "Empty commit"');

      // Should succeed (no files to scan)
      expect(result.code).toBe(0);
    });
  });

  describe('Multiple files in single commit', () => {
    it('should scan all staged files', () => {
      // Create multiple files, one with secret
      repo.writeFile('file1.ts', SAMPLE_FILES.noSecrets);
      repo.writeFile('file2.ts', SAMPLE_FILES.withAWSKey);
      repo.writeFile('file3.ts', SAMPLE_FILES.noSecrets);

      repo.addFile('file1.ts');
      repo.addFile('file2.ts');
      repo.addFile('file3.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add files"');

      // Should fail (file2 has secret)
      expect(result.code).toBe(1);

      // Should reference file2
      const output = result.stdout + result.stderr;
      expect(output).toContain('file2.ts');
    });

    it('should allow commit when all files are clean', () => {
      // Create multiple files without secrets
      repo.writeFile('file1.ts', SAMPLE_FILES.noSecrets);
      repo.writeFile('file2.ts', SAMPLE_FILES.noSecrets);
      repo.writeFile('file3.ts', SAMPLE_FILES.noSecrets);

      repo.addFile('file1.ts');
      repo.addFile('file2.ts');
      repo.addFile('file3.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add files"');

      // Should succeed
      expect(result.code).toBe(0);
    });
  });

  describe('Error messages', () => {
    it('should display remediation instructions', () => {
      // Create file with secret
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add config"');

      // Should show remediation steps
      const output = result.stdout + result.stderr;
      expect(output).toMatch(/Remediation|rotate|fix/i);
    });

    it('should show how to whitelist false positives', () => {
      // Create file with secret
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add config"');

      // Should mention whitelisting
      const output = result.stdout + result.stderr;
      expect(output).toMatch(/whitelist|false positive/i);
    });

    it('should display commit blocked message', () => {
      // Create file with secret
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add config"');

      // Should show blocked message
      const output = result.stdout + result.stderr;
      expect(output).toMatch(/blocked|prevented/i);
    });
  });

  describe('Configuration', () => {
    it('should respect disabled scanning', () => {
      // Disable scanning
      repo.writeFile('.lost-keys.yml', 'enabled: false\n');

      // Create file with secret
      repo.writeFile('config.ts', SAMPLE_FILES.withAWSKey);
      repo.addFile('config.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add config"');

      // Should succeed (scanning disabled)
      expect(result.code).toBe(0);
    });

    it('should respect confidence threshold', () => {
      // Set very high threshold (100%)
      repo.writeFile('.lost-keys.yml', `
enabled: true
block_on_detection: true
confidence_threshold: 100
whitelist:
  files: []
  patterns: []
settings:
  max_file_size_kb: 1024
  excluded_extensions: []
`);

      // Create file with medium confidence secret (won't reach 100%)
      repo.writeFile('config.ts', 'const api_key = "some-random-key-12345";');
      repo.addFile('config.ts');

      // Try to commit
      const result = repo.execWithCode('git commit -m "Add config"');

      // Should succeed (below threshold)
      expect(result.code).toBe(0);
    });
  });
});
