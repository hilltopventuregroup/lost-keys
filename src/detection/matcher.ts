/**
 * Pattern matching engine
 */

import { SecretPattern, DetectionResult } from '../patterns/types';

/**
 * Match patterns against content
 * @param content - Content to scan
 * @param patterns - Patterns to match against
 * @returns Detection results
 */
export function matchPatterns(content: string, patterns: SecretPattern[]): DetectionResult[] {
  const results: DetectionResult[] = [];
  const lines = content.split('\n');

  for (let lineNum = 0; lineNum < lines.length; lineNum++) {
    const line = lines[lineNum];

    for (const pattern of patterns) {
      // Reset regex lastIndex for global regexes
      pattern.regex.lastIndex = 0;

      let match;
      while ((match = pattern.regex.exec(line)) !== null) {
        results.push({
          detected: true,
          pattern: pattern,
          value: match[0],
          confidence: pattern.confidence, // Base confidence
          line: lineNum + 1, // 1-indexed
          column: match.index,
        });

        // Prevent infinite loops with zero-width matches
        if (match.index === pattern.regex.lastIndex) {
          pattern.regex.lastIndex++;
        }
      }
    }
  }

  return results;
}

/**
 * Check if a line is a comment
 * Supports multiple languages: JavaScript, TypeScript, Python, Ruby, Shell, Go, Rust, C/C++, Java, PHP, etc.
 * @param lineContent - Line content to check
 * @returns True if line appears to be a comment
 */
function isComment(lineContent: string): boolean {
  const trimmed = lineContent.trim();

  // Empty lines are not comments
  if (trimmed.length === 0) {
    return false;
  }

  // C-style comments: // (JavaScript, TypeScript, Java, C/C++, Go, Rust, etc.)
  if (trimmed.startsWith('//')) {
    return true;
  }

  // Python, Ruby, Shell comments: #
  if (trimmed.startsWith('#')) {
    return true;
  }

  // Multi-line comment markers: /* and */
  if (trimmed.startsWith('/*') || trimmed.startsWith('*')) {
    return true;
  }

  // HTML/XML comments: <!-- -->
  if (trimmed.startsWith('<!--') || trimmed.startsWith('-->')) {
    return true;
  }

  // SQL comments: --
  if (trimmed.startsWith('--')) {
    return true;
  }

  // Lua comments: --
  // (covered by SQL check above)

  // YAML comments: # (covered above)

  // INI/TOML comments: # or ;
  if (trimmed.startsWith(';')) {
    return true;
  }

  // Vim/Lisp comments: "
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    // Only if it's a single quoted string that looks like a comment
    // This is a heuristic - actual vim scripts need more context
    return false; // Too ambiguous, skip
  }

  return false;
}

/**
 * Get detection context for a line
 * @param lineContent - Line content
 * @param filePath - File path
 * @returns Scan context
 */
export function getDetectionContext(lineContent: string, filePath: string) {
  const lowerContent = lineContent.toLowerCase();
  const lowerPath = filePath.toLowerCase();

  return {
    isInComment: isComment(lineContent),
    isInTestFile:
      lowerPath.includes('/test/') ||
      lowerPath.includes('/tests/') ||
      lowerPath.includes('/__tests__/') ||
      lowerPath.includes('/spec/') ||
      lowerPath.includes('.test.') ||
      lowerPath.includes('.spec.') ||
      lowerPath.endsWith('_test.ts') ||
      lowerPath.endsWith('_test.js') ||
      lowerPath.endsWith('_test.py') ||
      lowerPath.endsWith('_test.go'),
    isInMarkdownCodeBlock: false, // Would need multi-line context to determine
    hasSampleKeywords:
      lowerContent.includes('example') ||
      lowerContent.includes('sample') ||
      lowerContent.includes('dummy') ||
      lowerContent.includes('placeholder') ||
      lowerContent.includes('fake') ||
      lowerContent.includes('xxx') ||
      lowerContent.includes('test'),
    isWhitelisted: false, // Will be set by scanner
    filePath,
    lineContent,
  };
}
