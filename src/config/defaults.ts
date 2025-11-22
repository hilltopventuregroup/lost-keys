/**
 * Default configuration values for Lost Keys
 */

import { LostKeysConfig } from './types';

/**
 * Default .lost-keys.yml configuration
 */
export const DEFAULT_CONFIG: LostKeysConfig = {
  enabled: true,
  block_on_detection: true,
  confidence_threshold: 90,
  whitelist: {
    files: ['.env.example', '.env.sample', '.env.template', '*.sample', '*.example'],
    patterns: [],
  },
  settings: {
    max_file_size_kb: 1024,
    excluded_extensions: [
      '.png',
      '.jpg',
      '.jpeg',
      '.gif',
      '.bmp',
      '.svg',
      '.ico',
      '.pdf',
      '.zip',
      '.tar',
      '.gz',
      '.7z',
      '.rar',
      '.exe',
      '.dll',
      '.so',
      '.dylib',
    ],
  },
};

/**
 * YAML header comment for configuration file
 */
export const CONFIG_HEADER = `# Lost Keys Configuration
# Documentation: https://github.com/hilltopventuregroup/lost-keys#configuration

# Enable/disable scanning
# enabled: true

# Block commits when high-confidence secrets are detected
# block_on_detection: true

# Minimum confidence threshold to block (0-100)
# High confidence (90%+) = block
# Medium confidence (60-89%) = warn
# Low confidence (<60%) = log only
# confidence_threshold: 90

# Whitelist patterns and files
# whitelist:
#   files: []       # File patterns to skip entirely
#   patterns: []    # String patterns to ignore

# Advanced settings
# settings:
#   max_file_size_kb: 1024          # Skip files larger than this
#   excluded_extensions: []         # File extensions to skip
`;
