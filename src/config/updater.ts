/**
 * Configuration file updater
 * Updates .lost-keys.yml while preserving formatting and comments
 */

import { writeFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import * as yaml from 'js-yaml';
import { DEFAULT_CONFIG, CONFIG_HEADER } from './defaults';
import { loadConfig } from './loader';
import { validatePattern } from '../utils/pattern-matcher';

const CONFIG_FILENAME = '.lost-keys.yml';

/**
 * Get the configuration file path
 */
function getConfigFilePath(): string {
  return resolve(process.cwd(), CONFIG_FILENAME);
}

/**
 * Ensure config file exists, create with defaults if not
 */
function ensureConfigExists(): void {
  const configPath = getConfigFilePath();
  if (!existsSync(configPath)) {
    const content = CONFIG_HEADER + '\n' + yaml.dump(DEFAULT_CONFIG);
    writeFileSync(configPath, content, 'utf-8');
  }
}

/**
 * Add a pattern to the whitelist
 * @param pattern - Pattern to add
 * @returns Success status with error message if failed
 */
export function addWhitelistPattern(pattern: string): { success: boolean; error?: string } {
  // Validate pattern
  const validation = validatePattern(pattern);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  try {
    // Ensure config file exists
    ensureConfigExists();

    // Load current config
    const { config, error: loadError } = loadConfig();
    if (loadError) {
      return { success: false, error: `Failed to load config: ${loadError}` };
    }

    // Check if pattern already exists
    if (config.whitelist.patterns.includes(pattern)) {
      return { success: false, error: `Pattern "${pattern}" is already whitelisted` };
    }

    // Add pattern
    config.whitelist.patterns.push(pattern);

    // Save updated config
    const configPath = getConfigFilePath();
    const content = CONFIG_HEADER + '\n' + yaml.dump(config);
    writeFileSync(configPath, content, 'utf-8');

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { success: false, error: `Failed to add pattern: ${errorMessage}` };
  }
}

/**
 * Remove a pattern from the whitelist
 * @param pattern - Pattern to remove
 * @returns Success status with error message if failed
 */
export function removeWhitelistPattern(pattern: string): { success: boolean; error?: string } {
  try {
    const configPath = getConfigFilePath();

    // Check if config exists
    if (!existsSync(configPath)) {
      return { success: false, error: 'No configuration file found' };
    }

    // Load current config
    const { config, error: loadError } = loadConfig();
    if (loadError) {
      return { success: false, error: `Failed to load config: ${loadError}` };
    }

    // Check if pattern exists
    if (!config.whitelist.patterns.includes(pattern)) {
      return { success: false, error: `Pattern "${pattern}" is not in whitelist` };
    }

    // Remove pattern
    config.whitelist.patterns = config.whitelist.patterns.filter((p) => p !== pattern);

    // Save updated config
    const content = CONFIG_HEADER + '\n' + yaml.dump(config);
    writeFileSync(configPath, content, 'utf-8');

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { success: false, error: `Failed to remove pattern: ${errorMessage}` };
  }
}

/**
 * Clear all patterns from the whitelist
 * @returns Success status with error message if failed
 */
export function clearWhitelistPatterns(): { success: boolean; error?: string } {
  try {
    const configPath = getConfigFilePath();

    // Check if config exists
    if (!existsSync(configPath)) {
      return { success: false, error: 'No configuration file found' };
    }

    // Load current config
    const { config, error: loadError } = loadConfig();
    if (loadError) {
      return { success: false, error: `Failed to load config: ${loadError}` };
    }

    // Clear patterns
    config.whitelist.patterns = [];

    // Save updated config
    const content = CONFIG_HEADER + '\n' + yaml.dump(config);
    writeFileSync(configPath, content, 'utf-8');

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { success: false, error: `Failed to clear patterns: ${errorMessage}` };
  }
}

/**
 * Get all whitelisted patterns
 * @returns List of patterns with error if failed
 */
export function getWhitelistPatterns(): { patterns?: string[]; error?: string } {
  try {
    const configPath = getConfigFilePath();

    // Check if config exists
    if (!existsSync(configPath)) {
      return { patterns: [] }; // Return empty list if no config
    }

    // Load current config
    const { config, error: loadError } = loadConfig();
    if (loadError) {
      return { error: `Failed to load config: ${loadError}` };
    }

    return { patterns: config.whitelist.patterns };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { error: `Failed to get patterns: ${errorMessage}` };
  }
}
