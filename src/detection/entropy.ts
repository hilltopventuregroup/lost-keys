/**
 * Entropy-based secret detection
 * Uses Shannon entropy to detect high-entropy strings that may be secrets
 */

/**
 * Entropy analysis result
 */
export interface EntropyAnalysis {
  /** Shannon entropy in bits per character */
  entropy: number;
  /** Is this a high-entropy string? */
  isHighEntropy: boolean;
  /** Confidence score (0-100) */
  confidence: number;
  /** Reason for the result */
  reason: string;
}

/**
 * Calculate Shannon entropy of a string
 * @param str - String to analyze
 * @returns Entropy in bits per character
 */
export function calculateEntropy(str: string): number {
  if (str.length === 0) return 0;

  // Count character frequencies
  const frequencies = new Map<string, number>();
  for (const char of str) {
    frequencies.set(char, (frequencies.get(char) || 0) + 1);
  }

  // Calculate entropy using Shannon formula: H = -Σ(p * log2(p))
  let entropy = 0;
  const len = str.length;

  for (const freq of frequencies.values()) {
    const probability = freq / len;
    entropy -= probability * Math.log2(probability);
  }

  return entropy;
}

/**
 * Patterns for common high-entropy non-secrets
 */
const ENTROPY_WHITELIST_PATTERNS = [
  // UUIDs (8-4-4-4-12 format)
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,

  // File hashes (MD5: 32 hex, SHA1: 40 hex, SHA256: 64 hex)
  /^[a-f0-9]{32}$/i, // MD5
  /^[a-f0-9]{40}$/i, // SHA1
  /^[a-f0-9]{64}$/i, // SHA256

  // Lorem ipsum placeholder text
  /lorem\s+ipsum/i,

  // Common test/example placeholders
  /^(xxx+|yyy+|zzz+|test+|example+|sample+|placeholder+)$/i,
];

/**
 * Check if string matches a whitelisted high-entropy pattern
 * @param str - String to check
 * @returns True if whitelisted
 */
export function isWhitelistedHighEntropy(str: string): boolean {
  const trimmed = str.trim();
  return ENTROPY_WHITELIST_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * Analyze entropy of a string to determine if it's likely a secret
 * @param str - String to analyze
 * @returns Entropy analysis result
 */
export function analyzeEntropy(str: string): EntropyAnalysis {
  const entropy = calculateEntropy(str);
  const length = str.length;

  // Entropy thresholds
  const HIGH_ENTROPY_THRESHOLD = 4.5; // High randomness
  const VERY_HIGH_ENTROPY_THRESHOLD = 5.0; // Very high randomness

  // Length thresholds
  const MIN_LENGTH_HIGH = 40; // Minimum for high-entropy detection
  const MIN_LENGTH_VERY_HIGH = 60; // Minimum for very high-entropy detection

  // Very high entropy + long string = 85% confidence
  if (entropy >= VERY_HIGH_ENTROPY_THRESHOLD && length >= MIN_LENGTH_VERY_HIGH) {
    return {
      entropy,
      isHighEntropy: true,
      confidence: 85,
      reason: `Very high entropy (${entropy.toFixed(2)} bits/char) with ${length} characters`,
    };
  }

  // High entropy + decent length = 75% confidence
  if (entropy >= HIGH_ENTROPY_THRESHOLD && length >= MIN_LENGTH_HIGH) {
    return {
      entropy,
      isHighEntropy: true,
      confidence: 75,
      reason: `High entropy (${entropy.toFixed(2)} bits/char) with ${length} characters`,
    };
  }

  // Medium entropy or too short
  return {
    entropy,
    isHighEntropy: false,
    confidence: 0,
    reason:
      length < MIN_LENGTH_HIGH
        ? `String too short (${length} chars, need ${MIN_LENGTH_HIGH}+)`
        : `Entropy too low (${entropy.toFixed(2)} bits/char, need ${HIGH_ENTROPY_THRESHOLD}+)`,
  };
}
