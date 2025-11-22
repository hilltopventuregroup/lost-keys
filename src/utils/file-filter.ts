/**
 * File filtering utilities for context-aware detection
 */

/**
 * File patterns that should be skipped during scanning
 * These are typically example/template/test files that contain sample secrets
 */
const SKIP_FILE_PATTERNS = [
  // Example files
  /\.example$/i,
  /\.env\.example$/i,

  // Sample files
  /\.sample$/i,
  /\.sample\./i,
  /-sample\./i,
  /_sample\./i,

  // Template files
  /\.template$/i,
  /\.template\./i,
  /-template\./i,
  /_template\./i,

  // Test files
  /\.test\./i,
  /\.spec\./i,
  /_test\./i,
  /_spec\./i,
  /-test\./i,
  /-spec\./i,
  /\.test$/i,
  /\.spec$/i,

  // Documentation examples
  /\/examples?\//i,
  /\/docs?\//i,
  /\/documentation\//i,

  // Fixtures and mocks
  /\/fixtures?\//i,
  /\/mocks?\//i,
  /\.fixture\./i,
  /\.mock\./i,
];

/**
 * Check if a file should be skipped based on its path
 * @param filePath - Path to file
 * @returns True if file should be skipped
 */
export function shouldSkipFile(filePath: string): boolean {
  return SKIP_FILE_PATTERNS.some((pattern) => pattern.test(filePath));
}

/**
 * Get the reason why a file should be skipped
 * @param filePath - Path to file
 * @returns Skip reason or null if file should not be skipped
 */
export function getSkipReason(filePath: string): string | null {
  // Check more specific patterns first
  if (/\.env\.example$/i.test(filePath)) {
    return 'Example environment file (.env.example)';
  }

  if (/\.example$/i.test(filePath)) {
    return 'Example file (.example)';
  }

  if (/\.sample$/i.test(filePath) || /\.sample\./i.test(filePath)) {
    return 'Sample file (*.sample*)';
  }

  if (/\.template$/i.test(filePath) || /\.template\./i.test(filePath)) {
    return 'Template file (*.template*)';
  }

  if (
    /\.test\./i.test(filePath) ||
    /\.spec\./i.test(filePath) ||
    /_test\./i.test(filePath) ||
    /_spec\./i.test(filePath)
  ) {
    return 'Test file (*.test.* or *.spec.*)';
  }

  if (/\/examples?\//i.test(filePath)) {
    return 'Example directory';
  }

  if (/\/fixtures?\//i.test(filePath) || /\/mocks?\//i.test(filePath)) {
    return 'Test fixture/mock directory';
  }

  if (/\/docs?\//i.test(filePath) || /\/documentation\//i.test(filePath)) {
    return 'Documentation directory';
  }

  return null;
}

/**
 * Check if a file is in a test directory
 * @param filePath - Path to file
 * @returns True if in test directory
 */
export function isInTestDirectory(filePath: string): boolean {
  const lowerPath = filePath.toLowerCase();
  return (
    lowerPath.includes('/test/') ||
    lowerPath.includes('/tests/') ||
    lowerPath.includes('/__tests__/') ||
    lowerPath.includes('/spec/')
  );
}

/**
 * Check if a file is in a documentation directory
 * @param filePath - Path to file
 * @returns True if in documentation directory
 */
export function isInDocsDirectory(filePath: string): boolean {
  const lowerPath = filePath.toLowerCase();
  return (
    lowerPath.includes('/docs/') ||
    lowerPath.includes('/doc/') ||
    lowerPath.includes('/documentation/')
  );
}
