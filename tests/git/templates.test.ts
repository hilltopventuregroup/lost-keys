/**
 * Tests for git hook templates
 */

import { PRE_COMMIT_HOOK, HOOK_IDENTIFIER, hasLostKeysHook } from '../../src/git/templates';

describe('Git Hook Templates', () => {
  describe('PRE_COMMIT_HOOK', () => {
    it('should include shebang', () => {
      expect(PRE_COMMIT_HOOK).toContain('#!/bin/sh');
    });

    it('should include Lost Keys identifier', () => {
      expect(PRE_COMMIT_HOOK).toContain(HOOK_IDENTIFIER);
    });

    it('should include npx lost-keys scan command', () => {
      expect(PRE_COMMIT_HOOK).toContain('npx lost-keys scan');
    });

    it('should include --staged flag', () => {
      expect(PRE_COMMIT_HOOK).toContain('--staged');
    });

    it('should include --block flag', () => {
      expect(PRE_COMMIT_HOOK).toContain('--block');
    });

    it('should document exit codes', () => {
      expect(PRE_COMMIT_HOOK).toContain('Exit code');
      expect(PRE_COMMIT_HOOK).toContain('0 = No secrets found');
      expect(PRE_COMMIT_HOOK).toContain('1 = Secrets found');
    });
  });

  describe('hasLostKeysHook', () => {
    it('should detect Lost Keys hook by identifier', () => {
      const hookContent = `#!/bin/sh
${HOOK_IDENTIFIER}

npx lost-keys scan --staged --block
`;
      expect(hasLostKeysHook(hookContent)).toBe(true);
    });

    it('should detect Lost Keys hook in mixed content', () => {
      const hookContent = `#!/bin/sh
# Some other hook

${HOOK_IDENTIFIER}
npx lost-keys scan --staged --block

# More hooks
npm test
`;
      expect(hasLostKeysHook(hookContent)).toBe(true);
    });

    it('should return false for content without Lost Keys', () => {
      const hookContent = `#!/bin/sh
npm test
eslint .
`;
      expect(hasLostKeysHook(hookContent)).toBe(false);
    });

    it('should return false for empty content', () => {
      expect(hasLostKeysHook('')).toBe(false);
    });
  });
});
