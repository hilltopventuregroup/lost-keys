/**
 * Confidence scoring logic
 */

import { ScanContext, ConfidenceModifiers } from './types';
import { analyzeEntropy } from './entropy';

/**
 * Default confidence modifiers
 */
export const DEFAULT_MODIFIERS: ConfidenceModifiers = {
  commentModifier: -30,
  testFileModifier: -20,
  markdownModifier: -25,
  sampleKeywordModifier: -40,
  highEntropyBoost: 10,
};

/**
 * Calculate final confidence score based on context
 * @param baseConfidence - Base pattern confidence (0-100)
 * @param context - Scan context
 * @param detectedValue - Optional detected value for entropy analysis
 * @param modifiers - Optional custom modifiers
 * @returns Final confidence score (0-100)
 */
export function calculateFinalConfidence(
  baseConfidence: number,
  context: ScanContext,
  detectedValue?: string,
  modifiers: ConfidenceModifiers = DEFAULT_MODIFIERS
): number {
  let confidence = baseConfidence;

  // Context reductions
  if (context.isInComment) {
    confidence += modifiers.commentModifier;
  }

  if (context.isInTestFile) {
    confidence += modifiers.testFileModifier;
  }

  if (context.isInMarkdownCodeBlock) {
    confidence += modifiers.markdownModifier;
  }

  if (context.hasSampleKeywords) {
    confidence += modifiers.sampleKeywordModifier;
  }

  if (context.isWhitelisted) {
    return 0; // Skip entirely
  }

  // Boost: Pattern + high entropy = +10%
  if (detectedValue && modifiers.highEntropyBoost) {
    const entropyAnalysis = analyzeEntropy(detectedValue);
    if (entropyAnalysis.isHighEntropy) {
      confidence += modifiers.highEntropyBoost;
    }
  }

  // Ensure confidence stays in valid range [0, 100]
  return Math.max(0, Math.min(100, confidence));
}

/**
 * Check if detection should be reported based on confidence threshold
 * @param confidence - Final confidence score
 * @param threshold - Confidence threshold from config (default: 90)
 * @returns True if should be reported
 */
export function shouldReport(confidence: number, threshold: number = 90): boolean {
  return confidence >= threshold;
}

/**
 * Categorize confidence level
 * @param confidence - Final confidence score
 * @returns Confidence category
 */
export function categorizeConfidence(confidence: number): 'high' | 'medium' | 'low' {
  if (confidence >= 90) {
    return 'high';
  } else if (confidence >= 60) {
    return 'medium';
  } else {
    return 'low';
  }
}
