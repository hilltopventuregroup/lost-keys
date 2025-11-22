/**
 * Tests for configuration loader
 */

import { loadConfig, getConfigPath } from '../../src/config/loader';
import { DEFAULT_CONFIG } from '../../src/config/defaults';
import { writeFileSync, unlinkSync, existsSync, mkdirSync, rmSync } from 'fs';
import { resolve } from 'path';

const TEST_DIR = resolve(__dirname, '../../test-config-temp');
const TEST_CONFIG_PATH = resolve(TEST_DIR, '.lost-keys.yml');

describe('loadConfig', () => {
  beforeAll(() => {
    // Create test directory
    if (!existsSync(TEST_DIR)) {
      mkdirSync(TEST_DIR, { recursive: true });
    }
  });

  afterEach(() => {
    // Clean up test config file
    if (existsSync(TEST_CONFIG_PATH)) {
      unlinkSync(TEST_CONFIG_PATH);
    }
  });

  afterAll(() => {
    // Remove test directory
    if (existsSync(TEST_DIR)) {
      rmSync(TEST_DIR, { recursive: true, force: true });
    }
  });

  describe('missing config file', () => {
    it('should return default config when file does not exist', () => {
      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeUndefined();
    });
  });

  describe('valid config file', () => {
    it('should load valid complete config', () => {
      const configContent = `
enabled: false
block_on_detection: false
confidence_threshold: 80
whitelist:
  files: ['test.txt']
  patterns: ['test-pattern']
settings:
  max_file_size_kb: 2048
  excluded_extensions: ['.test']
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.error).toBeUndefined();
      expect(result.config.enabled).toBe(false);
      expect(result.config.block_on_detection).toBe(false);
      expect(result.config.confidence_threshold).toBe(80);
      expect(result.config.whitelist.files).toEqual(['test.txt']);
      expect(result.config.whitelist.patterns).toEqual(['test-pattern']);
      expect(result.config.settings.max_file_size_kb).toBe(2048);
      expect(result.config.settings.excluded_extensions).toEqual(['.test']);
    });

    it('should load partial config and merge with defaults', () => {
      const configContent = `
enabled: false
confidence_threshold: 75
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.error).toBeUndefined();
      expect(result.config.enabled).toBe(false);
      expect(result.config.confidence_threshold).toBe(75);
      // These should come from defaults
      expect(result.config.block_on_detection).toBe(DEFAULT_CONFIG.block_on_detection);
      expect(result.config.whitelist).toEqual(DEFAULT_CONFIG.whitelist);
      expect(result.config.settings).toEqual(DEFAULT_CONFIG.settings);
    });

    it('should handle partial whitelist config', () => {
      const configContent = `
whitelist:
  patterns: ['custom-pattern']
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.error).toBeUndefined();
      expect(result.config.whitelist.patterns).toEqual(['custom-pattern']);
      // Files should come from defaults
      expect(result.config.whitelist.files).toEqual(DEFAULT_CONFIG.whitelist.files);
    });

    it('should handle partial settings config', () => {
      const configContent = `
settings:
  max_file_size_kb: 512
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.error).toBeUndefined();
      expect(result.config.settings.max_file_size_kb).toBe(512);
      // Excluded extensions should come from defaults
      expect(result.config.settings.excluded_extensions).toEqual(
        DEFAULT_CONFIG.settings.excluded_extensions
      );
    });

    it('should handle empty config file', () => {
      writeFileSync(TEST_CONFIG_PATH, '');

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.error).toBeUndefined();
      expect(result.config).toEqual(DEFAULT_CONFIG);
    });

    it('should handle config file with only comments', () => {
      writeFileSync(TEST_CONFIG_PATH, '# Just a comment\n# Another comment');

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.error).toBeUndefined();
      expect(result.config).toEqual(DEFAULT_CONFIG);
    });
  });

  describe('invalid YAML syntax', () => {
    it('should return error for invalid YAML syntax', () => {
      const configContent = `
enabled: true
block_on_detection: [invalid yaml structure
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('YAML syntax error');
    });

    it('should return error for malformed YAML', () => {
      const configContent = `
enabled: true
  block_on_detection: false
 confidence_threshold: 90
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('YAML syntax error');
    });
  });

  describe('invalid config values', () => {
    it('should return error for non-boolean enabled', () => {
      const configContent = `
enabled: "true"
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('enabled must be a boolean');
    });

    it('should return error for non-boolean block_on_detection', () => {
      const configContent = `
block_on_detection: 1
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('block_on_detection must be a boolean');
    });

    it('should return error for non-numeric confidence_threshold', () => {
      const configContent = `
confidence_threshold: "90"
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('confidence_threshold must be a number');
    });

    it('should return error for confidence_threshold out of range (low)', () => {
      const configContent = `
confidence_threshold: -10
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('confidence_threshold must be between 0 and 100');
    });

    it('should return error for confidence_threshold out of range (high)', () => {
      const configContent = `
confidence_threshold: 150
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('confidence_threshold must be between 0 and 100');
    });

    it('should return error for non-array whitelist.files', () => {
      const configContent = `
whitelist:
  files: "test.txt"
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('whitelist.files must be an array');
    });

    it('should return error for non-array whitelist.patterns', () => {
      const configContent = `
whitelist:
  patterns: "pattern"
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('whitelist.patterns must be an array');
    });

    it('should return error for negative max_file_size_kb', () => {
      const configContent = `
settings:
  max_file_size_kb: -100
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('settings.max_file_size_kb must be a positive number');
    });

    it('should return error for non-array excluded_extensions', () => {
      const configContent = `
settings:
  excluded_extensions: ".png"
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.config).toEqual(DEFAULT_CONFIG);
      expect(result.error).toBeDefined();
      expect(result.error).toContain('settings.excluded_extensions must be an array');
    });
  });

  describe('edge cases', () => {
    it('should handle config with extra unknown fields', () => {
      const configContent = `
enabled: true
unknown_field: "value"
confidence_threshold: 85
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      // Should load successfully, ignoring unknown fields
      expect(result.error).toBeUndefined();
      expect(result.config.enabled).toBe(true);
      expect(result.config.confidence_threshold).toBe(85);
    });

    it('should handle nested partial objects correctly', () => {
      const configContent = `
whitelist:
  files: []
settings:
  max_file_size_kb: 500
`;
      writeFileSync(TEST_CONFIG_PATH, configContent);

      const result = loadConfig(TEST_CONFIG_PATH);

      expect(result.error).toBeUndefined();
      expect(result.config.whitelist.files).toEqual([]);
      expect(result.config.whitelist.patterns).toEqual(DEFAULT_CONFIG.whitelist.patterns);
      expect(result.config.settings.max_file_size_kb).toBe(500);
      expect(result.config.settings.excluded_extensions).toEqual(
        DEFAULT_CONFIG.settings.excluded_extensions
      );
    });
  });
});

describe('getConfigPath', () => {
  it('should return absolute path to .lost-keys.yml in cwd', () => {
    const path = getConfigPath();

    expect(path).toContain('.lost-keys.yml');
    expect(path).toBe(resolve(process.cwd(), '.lost-keys.yml'));
  });
});
