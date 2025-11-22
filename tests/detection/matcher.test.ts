/**
 * Tests for pattern matcher
 */

import { matchPatterns, getDetectionContext } from '../../src/detection/matcher';
import { SecretPattern, PatternCategory } from '../../src/patterns/types';

describe('matchPatterns', () => {
  const testPattern: SecretPattern = {
    id: 'test-pattern',
    name: 'Test Pattern',
    category: PatternCategory.Generic,
    service: 'Test',
    regex: /TEST_KEY_[A-Z]{10}/g,
    confidence: 90,
    examples: [],
    remediation: 'Test remediation',
  };

  it('should match pattern in single line', () => {
    const content = 'const key = "TEST_KEY_ABCDEFGHIJ";';
    const results = matchPatterns(content, [testPattern]);

    expect(results).toHaveLength(1);
    expect(results[0].value).toBe('TEST_KEY_ABCDEFGHIJ');
    expect(results[0].line).toBe(1);
  });

  it('should match multiple patterns in same line', () => {
    const content = 'const k1 = "TEST_KEY_ABCDEFGHIJ", k2 = "TEST_KEY_KLMNOPQRST";';
    const results = matchPatterns(content, [testPattern]);

    expect(results).toHaveLength(2);
  });

  it('should track line numbers correctly', () => {
    const content = `line 1
line 2
const key = "TEST_KEY_ABCDEFGHIJ";
line 4`;
    const results = matchPatterns(content, [testPattern]);

    expect(results).toHaveLength(1);
    expect(results[0].line).toBe(3);
  });

  it('should handle no matches', () => {
    const content = 'const key = "no match here";';
    const results = matchPatterns(content, [testPattern]);

    expect(results).toHaveLength(0);
  });

  it('should handle empty content', () => {
    const results = matchPatterns('', [testPattern]);

    expect(results).toHaveLength(0);
  });
});

describe('getDetectionContext', () => {
  describe('comment detection', () => {
    it('should detect C-style // comments', () => {
      expect(getDetectionContext('// This is a comment', 'test.ts').isInComment).toBe(true);
      expect(getDetectionContext('  // Indented comment', 'test.js').isInComment).toBe(true);
    });

    it('should detect Python/Ruby/Shell # comments', () => {
      expect(getDetectionContext('# This is a comment', 'test.py').isInComment).toBe(true);
      expect(getDetectionContext('  # Indented comment', 'test.rb').isInComment).toBe(true);
      expect(getDetectionContext('# Shell comment', 'script.sh').isInComment).toBe(true);
    });

    it('should detect multi-line comment markers /* and *', () => {
      expect(getDetectionContext('/* Start of comment', 'test.js').isInComment).toBe(true);
      expect(getDetectionContext(' * Middle of comment', 'test.java').isInComment).toBe(true);
    });

    it('should detect HTML/XML comments', () => {
      expect(getDetectionContext('<!-- HTML comment -->', 'index.html').isInComment).toBe(true);
      expect(getDetectionContext('  <!-- Indented comment', 'page.xml').isInComment).toBe(true);
      expect(getDetectionContext('  --> End comment', 'page.html').isInComment).toBe(true);
    });

    it('should detect SQL/Lua -- comments', () => {
      expect(getDetectionContext('-- This is a comment', 'query.sql').isInComment).toBe(true);
      expect(getDetectionContext('  -- Indented comment', 'script.lua').isInComment).toBe(true);
    });

    it('should detect INI/TOML ; comments', () => {
      expect(getDetectionContext('; This is a comment', 'config.ini').isInComment).toBe(true);
      expect(getDetectionContext('  ; Indented comment', 'config.toml').isInComment).toBe(true);
    });

    it('should NOT detect empty lines as comments', () => {
      expect(getDetectionContext('', 'test.ts').isInComment).toBe(false);
      expect(getDetectionContext('   ', 'test.ts').isInComment).toBe(false);
    });

    it('should NOT detect regular code as comments', () => {
      expect(getDetectionContext('const key = "value";', 'test.ts').isInComment).toBe(false);
      expect(getDetectionContext('function test() {}', 'test.js').isInComment).toBe(false);
    });
  });

  describe('test file detection', () => {
    it('should detect /test/ directory', () => {
      expect(getDetectionContext('const x = 1;', '/test/foo.ts').isInTestFile).toBe(true);
      expect(getDetectionContext('const x = 1;', '/project/test/bar.js').isInTestFile).toBe(true);
    });

    it('should detect /tests/ directory', () => {
      expect(getDetectionContext('const x = 1;', '/tests/foo.ts').isInTestFile).toBe(true);
    });

    it('should detect /__tests__/ directory', () => {
      expect(getDetectionContext('const x = 1;', '/__tests__/foo.ts').isInTestFile).toBe(true);
    });

    it('should detect /spec/ directory', () => {
      expect(getDetectionContext('const x = 1;', '/spec/foo.ts').isInTestFile).toBe(true);
    });

    it('should detect .test.* files', () => {
      expect(getDetectionContext('const x = 1;', 'foo.test.ts').isInTestFile).toBe(true);
      expect(getDetectionContext('const x = 1;', 'bar.test.js').isInTestFile).toBe(true);
    });

    it('should detect .spec.* files', () => {
      expect(getDetectionContext('const x = 1;', 'foo.spec.ts').isInTestFile).toBe(true);
    });

    it('should detect _test.* files', () => {
      expect(getDetectionContext('const x = 1;', 'foo_test.ts').isInTestFile).toBe(true);
      expect(getDetectionContext('const x = 1;', 'bar_test.py').isInTestFile).toBe(true);
      expect(getDetectionContext('const x = 1;', 'utils_test.go').isInTestFile).toBe(true);
    });

    it('should NOT detect regular files', () => {
      expect(getDetectionContext('const x = 1;', 'src/app.ts').isInTestFile).toBe(false);
    });
  });

  describe('sample keyword detection', () => {
    it('should detect "example" keyword', () => {
      expect(getDetectionContext('const key = "example_key";', 'test.ts').hasSampleKeywords).toBe(
        true
      );
    });

    it('should detect "sample" keyword', () => {
      expect(getDetectionContext('const key = "sample_key";', 'test.ts').hasSampleKeywords).toBe(
        true
      );
    });

    it('should detect "dummy" keyword', () => {
      expect(getDetectionContext('const key = "dummy_key";', 'test.ts').hasSampleKeywords).toBe(
        true
      );
    });

    it('should detect "placeholder" keyword', () => {
      expect(
        getDetectionContext('const key = "placeholder_key";', 'test.ts').hasSampleKeywords
      ).toBe(true);
    });

    it('should detect "fake" keyword', () => {
      expect(getDetectionContext('const key = "fake_key";', 'test.ts').hasSampleKeywords).toBe(
        true
      );
    });

    it('should detect "test" keyword', () => {
      expect(getDetectionContext('const key = "test_key";', 'test.ts').hasSampleKeywords).toBe(
        true
      );
    });

    it('should detect "xxx" keyword', () => {
      expect(getDetectionContext('const key = "xxx";', 'test.ts').hasSampleKeywords).toBe(true);
    });

    it('should NOT detect regular strings', () => {
      expect(getDetectionContext('const key = "production_key";', 'test.ts').hasSampleKeywords).toBe(
        false
      );
    });
  });

  it('should not detect regular code as comment', () => {
    const context = getDetectionContext('const key = "value";', 'test.ts');

    expect(context.isInComment).toBe(false);
  });
});
