/**
 * Configuration file loader
 * Loads and validates .lost-keys.yml configuration
 */

import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import * as yaml from 'js-yaml';
import { LostKeysConfig } from './types';
import { DEFAULT_CONFIG } from './defaults';
import { validateConfig } from './validator';

const CONFIG_FILENAME = '.lost-keys.yml';

/**
 * Load configuration result
 */
export interface LoadConfigResult {
  config: LostKeysConfig;
  error?: string;
}

/**
 * Deep merge two objects, with source overriding defaults
 * @param defaults - Default configuration object
 * @param source - Source configuration to merge
 * @returns Merged configuration
 */
function deepMerge<T>(defaults: T, source: Partial<T>): T {
  const result = { ...defaults };

  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const sourceValue = source[key];
      const defaultValue = defaults[key as keyof T];

      if (
        sourceValue &&
        typeof sourceValue === 'object' &&
        !Array.isArray(sourceValue) &&
        defaultValue &&
        typeof defaultValue === 'object' &&
        !Array.isArray(defaultValue)
      ) {
        // Recursively merge nested objects
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any
        result[key] = deepMerge(defaultValue, sourceValue) as any;
      } else if (sourceValue !== undefined) {
        // Override with source value
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any
        result[key] = sourceValue as any;
      }
    }
  }

  return result;
}

/**
 * Load Lost Keys configuration from .lost-keys.yml
 * @param configPath - Optional path to config file (defaults to .lost-keys.yml in cwd)
 * @returns Configuration object (returns defaults if file not found)
 */
export function loadConfig(configPath?: string): LoadConfigResult {
  const path = configPath || resolve(process.cwd(), CONFIG_FILENAME);

  // If config file doesn't exist, return defaults
  if (!existsSync(path)) {
    return { config: DEFAULT_CONFIG };
  }

  try {
    // Read and parse YAML file
    const fileContent = readFileSync(path, 'utf-8');
    const parsed = yaml.load(fileContent);

    // Handle empty file
    if (!parsed) {
      return { config: DEFAULT_CONFIG };
    }

    // Validate parsed configuration
    const validation = validateConfig(parsed);
    if (!validation.valid) {
      return {
        config: DEFAULT_CONFIG,
        error: `Invalid configuration: ${validation.error}`,
      };
    }

    // Merge with defaults (for partial configs)
    const mergedConfig = deepMerge(DEFAULT_CONFIG, parsed as Partial<LostKeysConfig>);

    return { config: mergedConfig };
  } catch (error) {
    // Handle YAML parsing errors
    if (error instanceof yaml.YAMLException) {
      return {
        config: DEFAULT_CONFIG,
        error: `YAML syntax error in ${CONFIG_FILENAME}: ${error.message}`,
      };
    }

    // Handle file read errors
    if (error instanceof Error) {
      return {
        config: DEFAULT_CONFIG,
        error: `Failed to read ${CONFIG_FILENAME}: ${error.message}`,
      };
    }

    // Unknown error
    return {
      config: DEFAULT_CONFIG,
      error: `Failed to load configuration: ${String(error)}`,
    };
  }
}

/**
 * Get the default configuration file path
 * @returns Path to .lost-keys.yml in current working directory
 */
export function getConfigPath(): string {
  return resolve(process.cwd(), CONFIG_FILENAME);
}
