/**
 * Pattern matching utilities for whitelist support
 * Supports exact strings and wildcard patterns (*, ?)
 */

import { minimatch } from 'minimatch';

/**
 * Check if a value matches a pattern (exact or wildcard)
 * @param value - Value to check
 * @param pattern - Pattern to match against (supports wildcards: *, ?)
 * @returns True if value matches pattern
 */
export function matchesPattern(value: string, pattern: string): boolean {
  if (!value || !pattern) {
    return false;
  }

  // Check for exact match first (faster)
  if (value === pattern) {
    return true;
  }

  // Check if pattern contains wildcard characters
  if (pattern.includes('*') || pattern.includes('?')) {
    // Use minimatch for wildcard matching
    return minimatch(value, pattern, {
      nocase: false, // Case-sensitive matching
      dot: true, // Match dotfiles
    });
  }

  // For non-wildcard patterns, check if value includes pattern (substring match)
  return value.includes(pattern);
}

/**
 * Check if a value matches any pattern in an array
 * @param value - Value to check
 * @param patterns - Array of patterns to match against
 * @returns True if value matches any pattern
 */
export function matchesAnyPattern(value: string, patterns: string[]): boolean {
  if (!value || !patterns || patterns.length === 0) {
    return false;
  }

  return patterns.some((pattern) => matchesPattern(value, pattern));
}

/**
 * Check if a file path matches any file pattern
 * @param filePath - File path to check
 * @param filePatterns - Array of file patterns (supports wildcards)
 * @returns True if file path matches any pattern
 */
export function matchesFilePattern(filePath: string, filePatterns: string[]): boolean {
  if (!filePath || !filePatterns || filePatterns.length === 0) {
    return false;
  }

  // Normalize path separators for cross-platform compatibility
  const normalizedPath = filePath.replace(/\\/g, '/');

  return filePatterns.some((pattern) => {
    const normalizedPattern = pattern.replace(/\\/g, '/');

    // Use minimatch for file path matching with glob support
    return minimatch(normalizedPath, normalizedPattern, {
      nocase: false,
      dot: true,
      matchBase: true, // Allow patterns without path separators to match basenames
    });
  });
}

/**
 * Validate a whitelist pattern
 * @param pattern - Pattern to validate
 * @returns Validation result with error message if invalid
 */
export function validatePattern(pattern: string): { valid: boolean; error?: string } {
  if (!pattern || pattern.trim().length === 0) {
    return { valid: false, error: 'Pattern cannot be empty' };
  }

  // Check for patterns that are too generic (might whitelist everything)
  if (pattern === '*' || pattern === '**' || pattern === '?') {
    return {
      valid: false,
      error: 'Pattern is too generic and would whitelist everything',
    };
  }

  // Pattern is valid
  return { valid: true };
}
