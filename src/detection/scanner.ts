/**
 * File scanner
 */

import { readFile, fileExists } from '../utils/file-utils';
import { shouldSkipFile, getSkipReason } from '../utils/file-filter';
import { shouldScanFile } from '../utils/binary-detection';
import { matchesAnyPattern } from '../utils/pattern-matcher';
import { SecretPattern, FileScanResult, DetectionResult, PatternCategory } from '../patterns/types';
import { matchPatterns, getDetectionContext } from './matcher';
import { calculateFinalConfidence } from './confidence';
import { analyzeEntropy, isWhitelistedHighEntropy } from './entropy';
import pLimit from 'p-limit';

/**
 * Detect high-entropy strings in content
 * @param content - File content
 * @returns Entropy-based detections
 */
function detectHighEntropyStrings(content: string): DetectionResult[] {
  const detections: DetectionResult[] = [];
  const lines = content.split('\n');

  for (let lineNum = 0; lineNum < lines.length; lineNum++) {
    const line = lines[lineNum];

    // Extract potential secrets (tokens 40+ characters)
    const tokens = line.match(/\S{40,}/g) || [];

    for (const token of tokens) {
      // Skip if whitelisted high-entropy pattern (UUID, hash, etc.)
      if (isWhitelistedHighEntropy(token)) {
        continue;
      }

      const entropyAnalysis = analyzeEntropy(token);

      if (entropyAnalysis.isHighEntropy) {
        detections.push({
          detected: true,
          pattern: {
            id: 'high-entropy-string',
            name: 'High-Entropy String',
            category: PatternCategory.Generic,
            service: 'Generic',
            regex: new RegExp(''), // No regex for entropy detection
            confidence: entropyAnalysis.confidence,
            examples: [],
            remediation: `Review this high-entropy string. If it's a secret, rotate it immediately and store in environment variables instead. Entropy: ${entropyAnalysis.entropy.toFixed(2)} bits/char.`,
          },
          value: token.substring(0, 100) + (token.length > 100 ? '...' : ''),
          confidence: entropyAnalysis.confidence,
          line: lineNum + 1,
          column: line.indexOf(token),
        });
      }
    }
  }

  return detections;
}

/**
 * Scan a file for secrets
 * @param filePath - Path to file to scan
 * @param patterns - Patterns to match against
 * @param whitelist - Optional whitelist patterns
 * @returns File scan result
 */
export function scanFile(
  filePath: string,
  patterns: SecretPattern[],
  whitelist?: string[]
): FileScanResult {
  const startTime = Date.now();

  // Check if file should be skipped (example/template/test files)
  if (shouldSkipFile(filePath)) {
    const skipReason = getSkipReason(filePath);
    return {
      filePath,
      detections: [],
      scanTimeMs: Date.now() - startTime,
      skipped: true,
      skipReason: skipReason || 'Skipped by file filter',
    };
  }

  // Check if file exists
  if (!fileExists(filePath)) {
    return {
      filePath,
      detections: [],
      scanTimeMs: Date.now() - startTime,
      skipped: true,
      skipReason: 'File not found',
    };
  }

  // Check if file should be scanned (binary/size checks)
  const scanCheck = shouldScanFile(filePath);
  if (scanCheck.skip) {
    return {
      filePath,
      detections: [],
      scanTimeMs: Date.now() - startTime,
      skipped: true,
      skipReason: scanCheck.reason || 'File skipped',
    };
  }

  // Read file content
  const content = readFile(filePath);
  if (content === null) {
    return {
      filePath,
      detections: [],
      scanTimeMs: Date.now() - startTime,
      skipped: true,
      skipReason: 'Could not read file',
    };
  }

  // Match patterns
  const rawDetections = matchPatterns(content, patterns);

  // Detect high-entropy strings
  const entropyDetections = detectHighEntropyStrings(content);

  // Combine pattern + entropy detections
  const allDetections = [...rawDetections, ...entropyDetections];

  // Apply context-aware confidence scoring
  const detections: DetectionResult[] = allDetections.map((detection) => {
    // Get line content for context detection
    const lines = content.split('\n');
    const lineContent = lines[(detection.line || 1) - 1] || '';
    const context = getDetectionContext(lineContent, filePath);

    // Check whitelist with wildcard support
    if (whitelist && detection.value) {
      const isWhitelisted = matchesAnyPattern(detection.value, whitelist);
      if (isWhitelisted) {
        context.isWhitelisted = true;
      }
    }

    // Calculate final confidence (pass detected value for entropy boost)
    const finalConfidence = calculateFinalConfidence(
      detection.confidence || 0,
      context,
      detection.value
    );

    return {
      ...detection,
      confidence: finalConfidence,
    };
  });

  // Filter out whitelisted (confidence = 0)
  const filteredDetections = detections.filter((d) => d.confidence && d.confidence > 0);

  return {
    filePath,
    detections: filteredDetections,
    scanTimeMs: Date.now() - startTime,
    skipped: false,
  };
}

/**
 * Scan multiple files sequentially
 * @param filePaths - Paths to files to scan
 * @param patterns - Patterns to match against
 * @param whitelist - Optional whitelist patterns
 * @returns File scan results
 */
export function scanFiles(
  filePaths: string[],
  patterns: SecretPattern[],
  whitelist?: string[]
): FileScanResult[] {
  const results: FileScanResult[] = [];

  for (const filePath of filePaths) {
    const result = scanFile(filePath, patterns, whitelist);
    results.push(result);
  }

  return results;
}

/**
 * Scan multiple files in parallel with concurrency limit
 * @param filePaths - Paths to files to scan
 * @param patterns - Patterns to match against
 * @param whitelist - Optional whitelist patterns
 * @param concurrency - Max concurrent file scans (default: 10)
 * @param onProgress - Optional callback for progress updates (completed, total)
 * @returns Promise resolving to file scan results
 */
export async function scanFilesParallel(
  filePaths: string[],
  patterns: SecretPattern[],
  whitelist?: string[],
  concurrency: number = 10,
  onProgress?: (completed: number, total: number) => void
): Promise<FileScanResult[]> {
  const limit = pLimit(concurrency);
  let completed = 0;
  const total = filePaths.length;

  // Create promises for parallel scanning with progress tracking
  const promises: Promise<FileScanResult>[] = filePaths.map((filePath) =>
    limit(async (): Promise<FileScanResult> => {
      const result: FileScanResult = await Promise.resolve(scanFile(filePath, patterns, whitelist));
      completed++;
      if (onProgress) {
        onProgress(completed, total);
      }
      return result;
    })
  );

  // Wait for all scans to complete
  return Promise.all(promises);
}
