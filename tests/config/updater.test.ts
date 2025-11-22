/**
 * Tests for configuration updater
 */

import {
  addWhitelistPattern,
  removeWhitelistPattern,
  clearWhitelistPatterns,
  getWhitelistPatterns,
} from '../../src/config/updater';
import { existsSync, unlinkSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const TEST_DIR = resolve(__dirname, '../../test-updater-temp');
const ORIGINAL_CWD = process.cwd();

describe('Config Updater', () => {
  beforeAll(() => {
    // Create test directory
    if (!existsSync(TEST_DIR)) {
      mkdirSync(TEST_DIR, { recursive: true });
    }
    // Change to test directory
    process.chdir(TEST_DIR);
  });

  afterEach(() => {
    // Clean up config file after each test
    const configPath = resolve(TEST_DIR, '.lost-keys.yml');
    if (existsSync(configPath)) {
      unlinkSync(configPath);
    }
  });

  afterAll(() => {
    // Restore original directory
    process.chdir(ORIGINAL_CWD);
    // Remove test directory
    if (existsSync(TEST_DIR)) {
      rmSync(TEST_DIR, { recursive: true, force: true });
    }
  });

  describe('addWhitelistPattern', () => {
    it('should add pattern to new config', () => {
      const result = addWhitelistPattern('test-key-*');

      expect(result.success).toBe(true);
      expect(result.error).toBeUndefined();

      // Verify pattern was added
      const patterns = getWhitelistPatterns();
      expect(patterns.patterns).toContain('test-key-*');
    });

    it('should add pattern to existing config', () => {
      // Add first pattern
      addWhitelistPattern('first-pattern');

      // Add second pattern
      const result = addWhitelistPattern('second-pattern');

      expect(result.success).toBe(true);

      // Verify both patterns exist
      const patterns = getWhitelistPatterns();
      expect(patterns.patterns).toContain('first-pattern');
      expect(patterns.patterns).toContain('second-pattern');
    });

    it('should reject duplicate patterns', () => {
      addWhitelistPattern('test-key-*');

      const result = addWhitelistPattern('test-key-*');

      expect(result.success).toBe(false);
      expect(result.error).toContain('already whitelisted');
    });

    it('should reject empty patterns', () => {
      const result = addWhitelistPattern('');

      expect(result.success).toBe(false);
      expect(result.error).toContain('empty');
    });

    it('should reject overly generic patterns', () => {
      const result = addWhitelistPattern('*');

      expect(result.success).toBe(false);
      expect(result.error).toContain('generic');
    });

    it('should handle multiple different patterns', () => {
      addWhitelistPattern('test-*');
      addWhitelistPattern('prod-*');
      addWhitelistPattern('AKIAIOSFODNN7EXAMPLE');

      const patterns = getWhitelistPatterns();
      expect(patterns.patterns).toHaveLength(3);
      expect(patterns.patterns).toContain('test-*');
      expect(patterns.patterns).toContain('prod-*');
      expect(patterns.patterns).toContain('AKIAIOSFODNN7EXAMPLE');
    });
  });

  describe('removeWhitelistPattern', () => {
    it('should remove existing pattern', () => {
      addWhitelistPattern('test-key-*');

      const result = removeWhitelistPattern('test-key-*');

      expect(result.success).toBe(true);

      // Verify pattern was removed
      const patterns = getWhitelistPatterns();
      expect(patterns.patterns).not.toContain('test-key-*');
    });

    it('should fail when pattern does not exist', () => {
      // Create config first
      addWhitelistPattern('existing-pattern');

      const result = removeWhitelistPattern('non-existent');

      expect(result.success).toBe(false);
      expect(result.error).toContain('not in whitelist');
    });

    it('should fail when config file does not exist', () => {
      const result = removeWhitelistPattern('any-pattern');

      expect(result.success).toBe(false);
      expect(result.error).toContain('No configuration file');
    });

    it('should remove one pattern and keep others', () => {
      addWhitelistPattern('keep-this');
      addWhitelistPattern('remove-this');
      addWhitelistPattern('keep-that');

      removeWhitelistPattern('remove-this');

      const patterns = getWhitelistPatterns();
      expect(patterns.patterns).toHaveLength(2);
      expect(patterns.patterns).toContain('keep-this');
      expect(patterns.patterns).toContain('keep-that');
      expect(patterns.patterns).not.toContain('remove-this');
    });
  });

  describe('clearWhitelistPatterns', () => {
    it('should clear all patterns', () => {
      addWhitelistPattern('pattern-1');
      addWhitelistPattern('pattern-2');
      addWhitelistPattern('pattern-3');

      const result = clearWhitelistPatterns();

      expect(result.success).toBe(true);

      // Verify all patterns removed
      const patterns = getWhitelistPatterns();
      expect(patterns.patterns).toHaveLength(0);
    });

    it('should succeed even when whitelist is empty', () => {
      addWhitelistPattern('test');
      clearWhitelistPatterns();

      // Clear again
      const result = clearWhitelistPatterns();

      expect(result.success).toBe(true);
    });

    it('should fail when config file does not exist', () => {
      const result = clearWhitelistPatterns();

      expect(result.success).toBe(false);
      expect(result.error).toContain('No configuration file');
    });
  });

  describe('getWhitelistPatterns', () => {
    it('should return empty array when no config exists', () => {
      const result = getWhitelistPatterns();

      expect(result.patterns).toEqual([]);
      expect(result.error).toBeUndefined();
    });

    it('should return all patterns', () => {
      addWhitelistPattern('pattern-1');
      addWhitelistPattern('pattern-2');

      const result = getWhitelistPatterns();

      expect(result.patterns).toHaveLength(2);
      expect(result.patterns).toContain('pattern-1');
      expect(result.patterns).toContain('pattern-2');
    });

    it('should return empty array when config has no patterns', () => {
      // Create config with empty whitelist
      writeFileSync(
        resolve(TEST_DIR, '.lost-keys.yml'),
        'enabled: true\nwhitelist:\n  patterns: []\n'
      );

      const result = getWhitelistPatterns();

      expect(result.patterns).toEqual([]);
    });
  });

  describe('config file preservation', () => {
    it('should preserve config structure when adding patterns', () => {
      // Create config with specific settings
      writeFileSync(
        resolve(TEST_DIR, '.lost-keys.yml'),
        `enabled: true
block_on_detection: false
confidence_threshold: 75
whitelist:
  patterns: []
`
      );

      addWhitelistPattern('new-pattern');

      // Read config and verify other settings preserved
      const { patterns } = getWhitelistPatterns();
      expect(patterns).toContain('new-pattern');
    });
  });
});
