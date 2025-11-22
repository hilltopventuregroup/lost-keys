/**
 * Tests for confidence scoring
 */

import {
  calculateFinalConfidence,
  shouldReport,
  categorizeConfidence,
} from '../../src/detection/confidence';
import { ScanContext } from '../../src/detection/types';

describe('calculateFinalConfidence', () => {
  const baseContext: ScanContext = {
    isInComment: false,
    isInTestFile: false,
    isInMarkdownCodeBlock: false,
    hasSampleKeywords: false,
    isWhitelisted: false,
    filePath: 'test.ts',
    lineContent: 'const x = 1;',
  };

  it('should return base confidence with no modifiers', () => {
    const confidence = calculateFinalConfidence(95, baseContext);

    expect(confidence).toBe(95);
  });

  it('should reduce confidence for comments', () => {
    const context = { ...baseContext, isInComment: true };
    const confidence = calculateFinalConfidence(95, context);

    expect(confidence).toBe(65); // 95 - 30
  });

  it('should reduce confidence for test files', () => {
    const context = { ...baseContext, isInTestFile: true };
    const confidence = calculateFinalConfidence(95, context);

    expect(confidence).toBe(75); // 95 - 20
  });

  it('should reduce confidence for sample keywords', () => {
    const context = { ...baseContext, hasSampleKeywords: true };
    const confidence = calculateFinalConfidence(95, context);

    expect(confidence).toBe(55); // 95 - 40
  });

  it('should apply multiple modifiers', () => {
    const context = {
      ...baseContext,
      isInComment: true,
      isInTestFile: true,
    };
    const confidence = calculateFinalConfidence(95, context);

    expect(confidence).toBe(45); // 95 - 30 - 20
  });

  it('should return 0 for whitelisted items', () => {
    const context = { ...baseContext, isWhitelisted: true };
    const confidence = calculateFinalConfidence(95, context);

    expect(confidence).toBe(0);
  });

  it('should not go below 0', () => {
    const context = {
      ...baseContext,
      isInComment: true,
      hasSampleKeywords: true,
    };
    const confidence = calculateFinalConfidence(50, context);

    expect(confidence).toBe(0); // 50 - 30 - 40 = -20, clamped to 0
  });

  it('should not go above 100', () => {
    const confidence = calculateFinalConfidence(150, baseContext);

    expect(confidence).toBe(100);
  });

  it('should boost confidence for high-entropy secrets', () => {
    // AWS Secret Key - 40 chars, high entropy
    const detectedValue = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';
    const confidence = calculateFinalConfidence(85, baseContext, detectedValue);

    expect(confidence).toBe(95); // 85 + 10 boost
  });

  it('should NOT boost confidence for low-entropy strings', () => {
    const detectedValue = 'this is a normal string';
    const confidence = calculateFinalConfidence(85, baseContext, detectedValue);

    expect(confidence).toBe(85); // No boost
  });

  it('should NOT boost confidence if no value provided', () => {
    const confidence = calculateFinalConfidence(85, baseContext);

    expect(confidence).toBe(85); // No boost
  });

  it('should apply entropy boost after context modifiers', () => {
    // High-entropy value in a comment
    const detectedValue = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';
    const context = { ...baseContext, isInComment: true };
    const confidence = calculateFinalConfidence(90, context, detectedValue);

    expect(confidence).toBe(70); // 90 - 30 (comment) + 10 (entropy) = 70
  });

  it('should clamp boosted confidence to 100', () => {
    // Very high base confidence + entropy boost
    const detectedValue = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';
    const confidence = calculateFinalConfidence(95, baseContext, detectedValue);

    expect(confidence).toBe(100); // 95 + 10 = 105, clamped to 100
  });
});

describe('shouldReport', () => {
  it('should report high confidence', () => {
    expect(shouldReport(95, 90)).toBe(true);
  });

  it('should not report low confidence', () => {
    expect(shouldReport(85, 90)).toBe(false);
  });

  it('should respect custom threshold', () => {
    expect(shouldReport(75, 70)).toBe(true);
    expect(shouldReport(65, 70)).toBe(false);
  });
});

describe('categorizeConfidence', () => {
  it('should categorize high confidence', () => {
    expect(categorizeConfidence(95)).toBe('high');
    expect(categorizeConfidence(90)).toBe('high');
  });

  it('should categorize medium confidence', () => {
    expect(categorizeConfidence(75)).toBe('medium');
    expect(categorizeConfidence(60)).toBe('medium');
  });

  it('should categorize low confidence', () => {
    expect(categorizeConfidence(50)).toBe('low');
    expect(categorizeConfidence(0)).toBe('low');
  });
});
