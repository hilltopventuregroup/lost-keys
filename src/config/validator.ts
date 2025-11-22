/**
 * Configuration validation utilities
 */

import { LostKeysConfig } from './types';

/**
 * Validation result with success flag and optional error message
 */
export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates a Lost Keys configuration object
 * @param config - Configuration object to validate
 * @returns Validation result with success flag and error message if invalid
 */
export function validateConfig(config: unknown): ValidationResult {
  if (!config || typeof config !== 'object') {
    return { valid: false, error: 'Configuration must be an object' };
  }

  const cfg = config as Partial<LostKeysConfig>;

  // Validate enabled field
  if (cfg.enabled !== undefined && typeof cfg.enabled !== 'boolean') {
    return { valid: false, error: 'enabled must be a boolean' };
  }

  // Validate block_on_detection field
  if (cfg.block_on_detection !== undefined && typeof cfg.block_on_detection !== 'boolean') {
    return { valid: false, error: 'block_on_detection must be a boolean' };
  }

  // Validate confidence_threshold field
  if (cfg.confidence_threshold !== undefined) {
    if (typeof cfg.confidence_threshold !== 'number') {
      return { valid: false, error: 'confidence_threshold must be a number' };
    }
    if (cfg.confidence_threshold < 0 || cfg.confidence_threshold > 100) {
      return { valid: false, error: 'confidence_threshold must be between 0 and 100' };
    }
  }

  // Validate whitelist field
  if (cfg.whitelist !== undefined) {
    if (typeof cfg.whitelist !== 'object' || cfg.whitelist === null) {
      return { valid: false, error: 'whitelist must be an object' };
    }

    if (cfg.whitelist.files !== undefined && !Array.isArray(cfg.whitelist.files)) {
      return { valid: false, error: 'whitelist.files must be an array' };
    }

    if (cfg.whitelist.patterns !== undefined && !Array.isArray(cfg.whitelist.patterns)) {
      return { valid: false, error: 'whitelist.patterns must be an array' };
    }
  }

  // Validate settings field
  if (cfg.settings !== undefined) {
    if (typeof cfg.settings !== 'object' || cfg.settings === null) {
      return { valid: false, error: 'settings must be an object' };
    }

    if (
      cfg.settings.max_file_size_kb !== undefined &&
      (typeof cfg.settings.max_file_size_kb !== 'number' || cfg.settings.max_file_size_kb < 0)
    ) {
      return { valid: false, error: 'settings.max_file_size_kb must be a positive number' };
    }

    if (
      cfg.settings.excluded_extensions !== undefined &&
      !Array.isArray(cfg.settings.excluded_extensions)
    ) {
      return { valid: false, error: 'settings.excluded_extensions must be an array' };
    }
  }

  return { valid: true };
}
