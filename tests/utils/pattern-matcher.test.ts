/**
 * Tests for pattern matching utilities
 */

import {
  matchesPattern,
  matchesAnyPattern,
  matchesFilePattern,
  validatePattern,
} from '../../src/utils/pattern-matcher';

describe('matchesPattern', () => {
  describe('exact matching', () => {
    it('should match exact strings', () => {
      expect(matchesPattern('test-key-12345', 'test-key-12345')).toBe(true);
    });

    it('should match substring when no wildcard', () => {
      expect(matchesPattern('my-test-key-12345', 'test-key')).toBe(true);
    });

    it('should not match different strings', () => {
      expect(matchesPattern('test-key-12345', 'other-key')).toBe(false);
    });

    it('should be case-sensitive', () => {
      expect(matchesPattern('TEST-KEY', 'test-key')).toBe(false);
    });
  });

  describe('wildcard matching', () => {
    it('should match trailing wildcard', () => {
      expect(matchesPattern('test-key-12345', 'test-key-*')).toBe(true);
      expect(matchesPattern('test-key-67890', 'test-key-*')).toBe(true);
    });

    it('should match leading wildcard', () => {
      expect(matchesPattern('my-test-key', '*-test-key')).toBe(true);
      expect(matchesPattern('your-test-key', '*-test-key')).toBe(true);
    });

    it('should match middle wildcard', () => {
      expect(matchesPattern('test-foo-key', 'test-*-key')).toBe(true);
      expect(matchesPattern('test-bar-baz-key', 'test-*-key')).toBe(true);
    });

    it('should match multiple wildcards', () => {
      expect(matchesPattern('test-foo-bar-key', 'test-*-*-key')).toBe(true);
      expect(matchesPattern('test-a-b-c-key', '*-*-*')).toBe(true);
    });

    it('should match single character wildcard (?)', () => {
      expect(matchesPattern('test-a', 'test-?')).toBe(true);
      expect(matchesPattern('test-1', 'test-?')).toBe(true);
      expect(matchesPattern('test-ab', 'test-?')).toBe(false);
    });

    it('should not match when pattern does not match', () => {
      expect(matchesPattern('other-key-12345', 'test-key-*')).toBe(false);
      expect(matchesPattern('test-key', 'test-key-*-suffix')).toBe(false);
    });
  });

  describe('edge cases', () => {
    it('should handle empty strings', () => {
      expect(matchesPattern('', 'pattern')).toBe(false);
      expect(matchesPattern('value', '')).toBe(false);
    });

    it('should handle wildcard-only patterns', () => {
      expect(matchesPattern('anything', '*')).toBe(true);
      expect(matchesPattern('test', '***')).toBe(true);
    });
  });
});

describe('matchesAnyPattern', () => {
  it('should match if any pattern matches', () => {
    const patterns = ['test-*', 'prod-*', 'dev-*'];
    expect(matchesAnyPattern('test-key-123', patterns)).toBe(true);
    expect(matchesAnyPattern('prod-key-456', patterns)).toBe(true);
    expect(matchesAnyPattern('dev-key-789', patterns)).toBe(true);
  });

  it('should not match if no patterns match', () => {
    const patterns = ['test-*', 'prod-*'];
    expect(matchesAnyPattern('other-key-123', patterns)).toBe(false);
  });

  it('should handle empty pattern array', () => {
    expect(matchesAnyPattern('test-key', [])).toBe(false);
  });

  it('should handle empty value', () => {
    expect(matchesAnyPattern('', ['test-*'])).toBe(false);
  });

  it('should match with exact and wildcard patterns mixed', () => {
    const patterns = ['exact-match', 'wildcard-*', 'another-exact'];
    expect(matchesAnyPattern('exact-match', patterns)).toBe(true);
    expect(matchesAnyPattern('wildcard-anything', patterns)).toBe(true);
    expect(matchesAnyPattern('another-exact', patterns)).toBe(true);
    expect(matchesAnyPattern('no-match', patterns)).toBe(false);
  });
});

describe('matchesFilePattern', () => {
  describe('file path matching', () => {
    it('should match exact file paths', () => {
      expect(matchesFilePattern('src/test.ts', ['src/test.ts'])).toBe(true);
    });

    it('should match file extension patterns', () => {
      expect(matchesFilePattern('test.example', ['*.example'])).toBe(true);
      expect(matchesFilePattern('config.sample', ['*.sample'])).toBe(true);
    });

    it('should match directory patterns', () => {
      expect(matchesFilePattern('src/config/test.ts', ['src/config/*'])).toBe(true);
      expect(matchesFilePattern('test/fixtures/data.json', ['test/fixtures/*'])).toBe(true);
    });

    it('should match glob patterns', () => {
      expect(matchesFilePattern('src/utils/helper.ts', ['src/**/*.ts'])).toBe(true);
      expect(matchesFilePattern('test/unit/core/test.ts', ['test/**/*.ts'])).toBe(true);
    });

    it('should match basename patterns', () => {
      expect(matchesFilePattern('path/to/.env.example', ['.env.example'])).toBe(true);
      expect(matchesFilePattern('deep/nested/config.yml', ['config.yml'])).toBe(true);
    });

    it('should not match different paths', () => {
      expect(matchesFilePattern('src/test.ts', ['lib/test.ts'])).toBe(false);
      expect(matchesFilePattern('test.ts', ['*.js'])).toBe(false);
    });
  });

  describe('cross-platform paths', () => {
    it('should handle forward slashes', () => {
      expect(matchesFilePattern('src/utils/test.ts', ['src/utils/*'])).toBe(true);
    });

    it('should handle backslashes (Windows)', () => {
      expect(matchesFilePattern('src\\utils\\test.ts', ['src/utils/*'])).toBe(true);
    });

    it('should normalize pattern backslashes', () => {
      expect(matchesFilePattern('src/utils/test.ts', ['src\\utils\\*'])).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('should handle empty arrays', () => {
      expect(matchesFilePattern('src/test.ts', [])).toBe(false);
    });

    it('should handle empty file path', () => {
      expect(matchesFilePattern('', ['*.ts'])).toBe(false);
    });

    it('should match multiple patterns', () => {
      const patterns = ['*.example', '*.sample', '*.template'];
      expect(matchesFilePattern('test.example', patterns)).toBe(true);
      expect(matchesFilePattern('test.sample', patterns)).toBe(true);
      expect(matchesFilePattern('test.template', patterns)).toBe(true);
      expect(matchesFilePattern('test.real', patterns)).toBe(false);
    });
  });
});

describe('validatePattern', () => {
  it('should accept valid patterns', () => {
    expect(validatePattern('test-key-*')).toEqual({ valid: true });
    expect(validatePattern('exact-match')).toEqual({ valid: true });
    expect(validatePattern('AKIAIOSFODNN7EXAMPLE')).toEqual({ valid: true });
  });

  it('should reject empty patterns', () => {
    const result = validatePattern('');
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('should reject whitespace-only patterns', () => {
    const result = validatePattern('   ');
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('should reject overly generic patterns', () => {
    expect(validatePattern('*').valid).toBe(false);
    expect(validatePattern('**').valid).toBe(false);
    expect(validatePattern('?').valid).toBe(false);
  });

  it('should provide clear error messages', () => {
    const emptyResult = validatePattern('');
    expect(emptyResult.error).toContain('empty');

    const genericResult = validatePattern('*');
    expect(genericResult.error).toContain('generic');
  });
});
