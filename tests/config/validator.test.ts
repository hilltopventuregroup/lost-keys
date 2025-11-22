/**
 * Tests for config validator
 */

import { validateConfig } from '../../src/config/validator';
import { LostKeysConfig } from '../../src/config/types';

describe('validateConfig', () => {
  const validConfig: LostKeysConfig = {
    enabled: true,
    block_on_detection: true,
    confidence_threshold: 90,
    whitelist: {
      files: ['.env.example'],
      patterns: ['test-pattern'],
    },
    settings: {
      max_file_size_kb: 1024,
      excluded_extensions: ['.png', '.jpg'],
    },
  };

  it('should validate a correct configuration', () => {
    const result = validateConfig(validConfig);
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it('should reject non-object config', () => {
    const result = validateConfig('not an object');
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Configuration must be an object');
  });

  it('should reject null config', () => {
    const result = validateConfig(null);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('Configuration must be an object');
  });

  it('should reject non-boolean enabled field', () => {
    const config = { ...validConfig, enabled: 'yes' };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('enabled must be a boolean');
  });

  it('should reject non-boolean block_on_detection field', () => {
    const config = { ...validConfig, block_on_detection: 1 };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('block_on_detection must be a boolean');
  });

  it('should reject non-numeric confidence_threshold', () => {
    const config = { ...validConfig, confidence_threshold: '90' };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('confidence_threshold must be a number');
  });

  it('should reject confidence_threshold < 0', () => {
    const config = { ...validConfig, confidence_threshold: -1 };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('confidence_threshold must be between 0 and 100');
  });

  it('should reject confidence_threshold > 100', () => {
    const config = { ...validConfig, confidence_threshold: 101 };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('confidence_threshold must be between 0 and 100');
  });

  it('should reject non-object whitelist', () => {
    const config = { ...validConfig, whitelist: 'invalid' };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('whitelist must be an object');
  });

  it('should reject non-array whitelist.files', () => {
    const config = {
      ...validConfig,
      whitelist: { files: 'not-an-array', patterns: [] },
    };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('whitelist.files must be an array');
  });

  it('should reject non-array whitelist.patterns', () => {
    const config = {
      ...validConfig,
      whitelist: { files: [], patterns: 'not-an-array' },
    };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('whitelist.patterns must be an array');
  });

  it('should reject non-object settings', () => {
    const config = { ...validConfig, settings: 'invalid' };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('settings must be an object');
  });

  it('should reject non-numeric max_file_size_kb', () => {
    const config = {
      ...validConfig,
      settings: { ...validConfig.settings, max_file_size_kb: '1024' },
    };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('settings.max_file_size_kb must be a positive number');
  });

  it('should reject negative max_file_size_kb', () => {
    const config = {
      ...validConfig,
      settings: { ...validConfig.settings, max_file_size_kb: -1 },
    };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('settings.max_file_size_kb must be a positive number');
  });

  it('should reject non-array excluded_extensions', () => {
    const config = {
      ...validConfig,
      settings: { ...validConfig.settings, excluded_extensions: 'not-an-array' },
    };
    const result = validateConfig(config);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('settings.excluded_extensions must be an array');
  });

  it('should accept partial config with valid fields', () => {
    const partialConfig = {
      enabled: true,
      confidence_threshold: 80,
    };
    const result = validateConfig(partialConfig);
    expect(result.valid).toBe(true);
  });

  it('should accept empty config object', () => {
    const result = validateConfig({});
    expect(result.valid).toBe(true);
  });
});
