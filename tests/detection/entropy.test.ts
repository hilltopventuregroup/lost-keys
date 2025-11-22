/**
 * Tests for entropy-based secret detection
 */

import {
  calculateEntropy,
  analyzeEntropy,
  isWhitelistedHighEntropy,
} from '../../src/detection/entropy';

describe('calculateEntropy', () => {
  it('should return 0 for empty string', () => {
    expect(calculateEntropy('')).toBe(0);
  });

  it('should return 0 for single character', () => {
    const entropy = calculateEntropy('a');
    expect(entropy).toBe(0); // Only one unique character, no randomness
  });

  it('should return low entropy for repeated characters', () => {
    const entropy = calculateEntropy('aaaaaaaaaa');
    expect(entropy).toBe(0); // All same character
  });

  it('should return higher entropy for mixed characters', () => {
    const entropy = calculateEntropy('abcdefghij');
    expect(entropy).toBeGreaterThan(3); // More randomness
  });

  it('should return high entropy for random-looking strings', () => {
    // Typical AWS Secret Key (40 chars, base64-like)
    const entropy = calculateEntropy('wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY');
    expect(entropy).toBeGreaterThan(4);
  });

  it('should return very high entropy for truly random strings', () => {
    // Random base64-like string
    const entropy = calculateEntropy(
      'ZmQ4NWYzYzFjMWQxNmY5ZTFkNTY4NWQ2YjViOGJmMjA1YjdjNzNhYzY4ZmVmNjQyZjA='
    );
    expect(entropy).toBeGreaterThan(4);
  });

  it('should calculate consistent entropy for same string', () => {
    const str = 'test-string-123';
    const entropy1 = calculateEntropy(str);
    const entropy2 = calculateEntropy(str);
    expect(entropy1).toBe(entropy2);
  });
});

describe('isWhitelistedHighEntropy', () => {
  it('should whitelist UUIDs', () => {
    expect(isWhitelistedHighEntropy('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isWhitelistedHighEntropy('123e4567-e89b-12d3-a456-426614174000')).toBe(true);
  });

  it('should whitelist MD5 hashes', () => {
    expect(isWhitelistedHighEntropy('5d41402abc4b2a76b9719d911017c592')).toBe(true);
  });

  it('should whitelist SHA1 hashes', () => {
    expect(isWhitelistedHighEntropy('2fd4e1c67a2d28fced849ee1bb76e7391b93eb12')).toBe(true);
  });

  it('should whitelist SHA256 hashes', () => {
    expect(
      isWhitelistedHighEntropy(
        '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae'
      )
    ).toBe(true);
  });

  it('should whitelist lorem ipsum', () => {
    expect(isWhitelistedHighEntropy('lorem ipsum dolor sit amet')).toBe(true);
    expect(isWhitelistedHighEntropy('Lorem Ipsum')).toBe(true);
  });

  it('should whitelist test placeholders', () => {
    expect(isWhitelistedHighEntropy('xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx')).toBe(true);
    expect(isWhitelistedHighEntropy('test')).toBe(true);
    expect(isWhitelistedHighEntropy('example')).toBe(true);
    expect(isWhitelistedHighEntropy('sample')).toBe(true);
  });

  it('should NOT whitelist actual secrets', () => {
    expect(isWhitelistedHighEntropy('AKIAIOSFODNN7EXAMPLE')).toBe(false);
    expect(isWhitelistedHighEntropy('wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY')).toBe(false);
    expect(isWhitelistedHighEntropy('ghp_1234567890abcdefghijklmnopqrstuvwxyz')).toBe(false);
  });

  it('should handle whitespace in UUIDs', () => {
    expect(isWhitelistedHighEntropy('  550e8400-e29b-41d4-a716-446655440000  ')).toBe(true);
  });
});

describe('analyzeEntropy', () => {
  describe('high-entropy detection', () => {
    it('should detect very high-entropy long strings (85% confidence)', () => {
      // 60+ character string with very high entropy (5.0+)
      // Using a highly random mix of characters
      const result = analyzeEntropy(
        'aB3$xZ9!qW2#eR4%tY5^uI6&oP7*sD8(fG1)hJ0kL~mN:vC;bX<zA>QW|ER{TY}UI[OP]'
      );

      expect(result.isHighEntropy).toBe(true);
      expect(result.confidence).toBe(85);
      expect(result.entropy).toBeGreaterThanOrEqual(5.0);
      expect(result.reason).toContain('Very high entropy');
    });

    it('should detect high-entropy strings (75% confidence)', () => {
      // 40+ character string with high entropy (4.5+)
      const result = analyzeEntropy('wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY');

      expect(result.isHighEntropy).toBe(true);
      expect(result.confidence).toBe(75);
      expect(result.entropy).toBeGreaterThanOrEqual(4.5);
      expect(result.reason).toContain('High entropy');
    });

    it('should detect AWS Secret Key format', () => {
      const result = analyzeEntropy('wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY');

      expect(result.isHighEntropy).toBe(true);
      expect(result.confidence).toBeGreaterThanOrEqual(75);
    });

    it('should detect GitHub PAT format', () => {
      const result = analyzeEntropy('ghp_1234567890abcdefghijklmnopqrstuvwxyzABCDEF');

      expect(result.isHighEntropy).toBe(true);
      expect(result.confidence).toBeGreaterThanOrEqual(75);
    });
  });

  describe('low-entropy rejection', () => {
    it('should reject strings that are too short', () => {
      const result = analyzeEntropy('short');

      expect(result.isHighEntropy).toBe(false);
      expect(result.confidence).toBe(0);
      expect(result.reason).toContain('String too short');
    });

    it('should reject low-entropy strings even if long', () => {
      const result = analyzeEntropy('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');

      expect(result.isHighEntropy).toBe(false);
      expect(result.confidence).toBe(0);
      expect(result.reason).toContain('Entropy too low');
    });

    it('should reject normal text (low entropy)', () => {
      const result = analyzeEntropy(
        'this is a normal sentence with regular words and punctuation marks'
      );

      expect(result.isHighEntropy).toBe(false);
      expect(result.confidence).toBe(0);
    });

    it('should reject URLs (not long enough)', () => {
      const result = analyzeEntropy('https://api.example.com/v1/users');

      expect(result.isHighEntropy).toBe(false);
      expect(result.confidence).toBe(0);
    });
  });

  describe('length thresholds', () => {
    it('should require 40+ characters for high-entropy detection', () => {
      // 39 characters with high entropy - should be rejected
      const shortString = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPL';
      const shortResult = analyzeEntropy(shortString);

      expect(shortResult.isHighEntropy).toBe(false);
      expect(shortResult.reason).toContain('String too short');

      // 40 characters with high entropy - should pass
      const longString = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';
      const longResult = analyzeEntropy(longString);

      expect(longResult.isHighEntropy).toBe(true);
    });

    it('should require 60+ characters for very-high-entropy detection', () => {
      // 59 characters with high entropy - should get 75% confidence
      const mediumString = 'aB3xZ9qW2eR4tY5uI6oP7sD8fG1hJ0kLmNvCbXzAQWERTYUIOPSDFG';
      const mediumResult = analyzeEntropy(mediumString);

      expect(mediumResult.confidence).toBe(75);

      // 60 characters with very high entropy - should get 85% confidence
      const longString = 'aB3xZ9qW2eR4tY5uI6oP7sD8fG1hJ0kLmNvCbXzAQWERTYUIOPSDFGHJKLMNOP';
      const longResult = analyzeEntropy(longString);

      expect(longResult.confidence).toBe(85);
    });
  });

  describe('entropy thresholds', () => {
    it('should require 4.5+ bits/char for high-entropy', () => {
      const result = analyzeEntropy('wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY');

      expect(result.entropy).toBeGreaterThanOrEqual(4.5);
      expect(result.isHighEntropy).toBe(true);
    });

    it('should require 5.0+ bits/char for very-high-entropy', () => {
      const result = analyzeEntropy(
        'aB3$xZ9!qW2#eR4%tY5^uI6&oP7*sD8(fG1)hJ0kL~mN:vC;bX<zA>QW|ER{TY}UI[OP]'
      );

      expect(result.entropy).toBeGreaterThanOrEqual(5.0);
      expect(result.confidence).toBe(85);
    });
  });

  describe('real-world examples', () => {
    it('should detect real AWS Secret Keys', () => {
      const result = analyzeEntropy('wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY');

      expect(result.isHighEntropy).toBe(true);
      expect(result.confidence).toBeGreaterThanOrEqual(75);
    });

    it('should detect real API keys with mixed characters', () => {
      // More realistic API key with higher entropy - using mixed case and numbers
      const result = analyzeEntropy(
        'sk_live_EXAMPLE_NOT_REAL_KZvKYlO2cKQr2SKzvkYLo2CkQR2saBcD'
      );

      expect(result.isHighEntropy).toBe(true);
      expect(result.confidence).toBeGreaterThanOrEqual(75);
    });

    it('should detect JWT tokens', () => {
      const result = analyzeEntropy(
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
      );

      expect(result.isHighEntropy).toBe(true);
      expect(result.confidence).toBeGreaterThanOrEqual(75);
    });

    it('should NOT detect normal code', () => {
      const result = analyzeEntropy('const name = "John Doe";');

      expect(result.isHighEntropy).toBe(false);
    });

    it('should NOT detect normal comments', () => {
      const result = analyzeEntropy(
        '// This is a comment explaining how the authentication system works'
      );

      expect(result.isHighEntropy).toBe(false);
    });
  });

  describe('edge cases', () => {
    it('should handle empty string', () => {
      const result = analyzeEntropy('');

      expect(result.isHighEntropy).toBe(false);
      expect(result.confidence).toBe(0);
      expect(result.entropy).toBe(0);
    });

    it('should handle single character', () => {
      const result = analyzeEntropy('a');

      expect(result.isHighEntropy).toBe(false);
      expect(result.confidence).toBe(0);
    });

    it('should handle special characters', () => {
      const result = analyzeEntropy(
        '!@#$%^&*()_+-=[]{}|;:",.<>?/~`1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
      );

      expect(result.entropy).toBeGreaterThan(0);
      if (result.isHighEntropy) {
        expect(result.confidence).toBeGreaterThan(0);
      }
    });

    it('should handle unicode characters', () => {
      const result = analyzeEntropy('你好世界こんにちは世界🌍🌎🌏привет мир');

      expect(result.entropy).toBeGreaterThan(0);
    });
  });
});
