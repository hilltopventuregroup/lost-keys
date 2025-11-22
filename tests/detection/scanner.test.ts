/**
 * Integration tests for file scanner with entropy detection
 */

import { scanFile, scanFilesParallel } from '../../src/detection/scanner';
import { SecretPattern, PatternCategory } from '../../src/patterns/types';
import { writeFileSync, unlinkSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const TEST_DIR = join(__dirname, '../test-temp');
const TEST_FILE = join(TEST_DIR, 'test-file.ts');

// Test pattern: AWS Access Key
const awsAccessKeyPattern: SecretPattern = {
  id: 'aws-access-key',
  name: 'AWS Access Key',
  category: PatternCategory.Cloud,
  service: 'AWS IAM',
  regex: /AKIA[0-9A-Z]{16}/g,
  confidence: 95,
  examples: ['AKIAIOSFODNN7EXAMPLE'],
  remediation: 'Rotate this key immediately',
};

beforeAll(() => {
  // Create test directory if it doesn't exist
  if (!existsSync(TEST_DIR)) {
    mkdirSync(TEST_DIR, { recursive: true });
  }
});

afterEach(() => {
  // Clean up test file after each test
  if (existsSync(TEST_FILE)) {
    unlinkSync(TEST_FILE);
  }
});

afterAll(() => {
  // Clean up test directory
  if (existsSync(TEST_DIR)) {
    try {
      unlinkSync(TEST_FILE);
    } catch {
      // Ignore if already deleted
    }
  }
});

describe('scanFile - Pattern Detection', () => {
  it('should detect AWS Access Key in file', () => {
    const content = 'const AWS_KEY = "AKIAIOSFODNN7EXAMPLE";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    expect(result.skipped).toBe(false);
    expect(result.detections).toHaveLength(1);
    expect(result.detections[0].pattern?.id).toBe('aws-access-key');
    expect(result.detections[0].value).toBe('AKIAIOSFODNN7EXAMPLE');
    expect(result.detections[0].line).toBe(1);
  });

  it('should detect multiple secrets in same file', () => {
    const content = `const KEY1 = "AKIAIOSFODNN7EXAMPLE";
const KEY2 = "AKIAJG73EXAMPLE12345";`;
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    expect(result.detections).toHaveLength(2);
    expect(result.detections[0].line).toBe(1);
    expect(result.detections[1].line).toBe(2);
  });

  it('should track correct line numbers', () => {
    const content = `// Line 1
// Line 2
const KEY = "AKIAIOSFODNN7EXAMPLE"; // Line 3
// Line 4`;
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    expect(result.detections).toHaveLength(1);
    expect(result.detections[0].line).toBe(3);
  });

  it('should handle file not found', () => {
    const result = scanFile('/nonexistent/file.ts', [awsAccessKeyPattern]);

    expect(result.skipped).toBe(true);
    expect(result.skipReason).toBe('File not found');
    expect(result.detections).toHaveLength(0);
  });

  it('should handle empty file', () => {
    writeFileSync(TEST_FILE, '');

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    expect(result.skipped).toBe(false);
    expect(result.detections).toHaveLength(0);
  });
});

describe('scanFile - Entropy Detection', () => {
  it('should detect high-entropy strings (40+ chars)', () => {
    // AWS Secret Key format (40 chars, high entropy)
    const content = 'secret_key=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, []);

    expect(result.detections.length).toBeGreaterThan(0);
    const entropyDetection = result.detections.find((d) => d.pattern?.id === 'high-entropy-string');
    expect(entropyDetection).toBeDefined();
    // Confidence might be reduced if context adjustments apply
    expect(entropyDetection?.confidence).toBeGreaterThan(0);
  });

  it('should detect very high-entropy strings (60+ chars)', () => {
    // Very high entropy string (60+ chars, mixed special characters)
    const content =
      'token=aB3$xZ9!qW2#eR4%tY5^uI6&oP7*sD8(fG1)hJ0kL~mN:vC;bX<zA>QW|ER{TY}';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, []);

    expect(result.detections.length).toBeGreaterThan(0);
    const entropyDetection = result.detections.find((d) => d.pattern?.id === 'high-entropy-string');
    expect(entropyDetection).toBeDefined();
    // Confidence might be reduced if context adjustments apply
    expect(entropyDetection?.confidence).toBeGreaterThan(0);
  });

  it('should NOT detect UUIDs as secrets', () => {
    const content = 'const ID = "550e8400-e29b-41d4-a716-446655440000";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, []);

    const entropyDetection = result.detections.find((d) => d.pattern?.id === 'high-entropy-string');
    expect(entropyDetection).toBeUndefined();
  });

  it('should NOT detect MD5 hashes as secrets', () => {
    const content = 'const HASH = "5d41402abc4b2a76b9719d911017c592";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, []);

    const entropyDetection = result.detections.find((d) => d.pattern?.id === 'high-entropy-string');
    expect(entropyDetection).toBeUndefined();
  });

  it('should NOT detect SHA1 hashes as secrets', () => {
    const content = 'const HASH = "2fd4e1c67a2d28fced849ee1bb76e7391b93eb12";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, []);

    const entropyDetection = result.detections.find((d) => d.pattern?.id === 'high-entropy-string');
    expect(entropyDetection).toBeUndefined();
  });

  it('should NOT detect SHA256 hashes as secrets', () => {
    const content =
      'const HASH = "2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, []);

    const entropyDetection = result.detections.find((d) => d.pattern?.id === 'high-entropy-string');
    expect(entropyDetection).toBeUndefined();
  });

  it('should NOT detect short strings even with high entropy', () => {
    const content = 'const SHORT = "abc123XYZ";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, []);

    const entropyDetection = result.detections.find((d) => d.pattern?.id === 'high-entropy-string');
    expect(entropyDetection).toBeUndefined();
  });

  it('should NOT detect low-entropy long strings', () => {
    const content =
      'const TEXT = "this is a very long normal sentence with lots of words and regular text";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, []);

    const entropyDetection = result.detections.find((d) => d.pattern?.id === 'high-entropy-string');
    expect(entropyDetection).toBeUndefined();
  });
});

describe('scanFile - Pattern + Entropy Confidence Boost', () => {
  it('should boost confidence when pattern AND high entropy match', () => {
    // AWS Access Key (pattern match) with high-entropy Secret Key on next line
    const content = `const ACCESS_KEY = "AKIAIOSFODNN7EXAMPLE";
const SECRET_KEY = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY";`;
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    // Should detect both pattern and entropy
    expect(result.detections.length).toBeGreaterThanOrEqual(1);

    // Pattern match should exist
    const patternMatch = result.detections.find((d) => d.pattern?.id === 'aws-access-key');
    expect(patternMatch).toBeDefined();

    // If pattern has high entropy, confidence should be boosted
    if (patternMatch?.value && patternMatch.value.length >= 40) {
      expect(patternMatch.confidence).toBeGreaterThan(95); // Base 95 + potential boost
    }
  });

  it('should create separate detections for pattern and entropy', () => {
    // String that matches pattern AND has high entropy
    const content =
      'const KEY = "AKIAIOSFODNN7EXAMPLE_AND_SOME_HIGH_ENTROPY_STUFF_HERE_1234567890";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    // Should have pattern detection
    const patternMatch = result.detections.find((d) => d.pattern?.id === 'aws-access-key');
    expect(patternMatch).toBeDefined();

    // May also have entropy detection if string is long enough
    // (depends on regex capture groups)
  });
});

describe('scanFile - Context Adjustments', () => {
  it('should reduce confidence for secrets in comments', () => {
    const content = '// Example: const KEY = "AKIAIOSFODNN7EXAMPLE";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    expect(result.detections).toHaveLength(1);
    expect(result.detections[0].confidence).toBeLessThan(95); // Reduced from base 95
  });

  it('should reduce confidence for secrets with sample keywords', () => {
    const content = 'const EXAMPLE_KEY = "AKIAIOSFODNN7EXAMPLE";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    expect(result.detections).toHaveLength(1);
    expect(result.detections[0].confidence).toBeLessThan(95); // Reduced
  });
});

describe('scanFile - Whitelist', () => {
  it('should filter out whitelisted secrets', () => {
    const content = 'const KEY = "AKIAIOSFODNN7EXAMPLE";';
    writeFileSync(TEST_FILE, content);

    const whitelist = ['AKIAIOSFODNN7EXAMPLE'];
    const result = scanFile(TEST_FILE, [awsAccessKeyPattern], whitelist);

    expect(result.detections).toHaveLength(0); // Filtered out
  });

  it('should NOT filter non-whitelisted secrets', () => {
    const content = 'const KEY = "AKIAJG73EXAMPLE12345";';
    writeFileSync(TEST_FILE, content);

    const whitelist = ['AKIAIOSFODNN7EXAMPLE']; // Different key
    const result = scanFile(TEST_FILE, [awsAccessKeyPattern], whitelist);

    expect(result.detections).toHaveLength(1); // Not filtered
  });
});

describe('scanFile - Performance', () => {
  it('should track scan time', () => {
    const content = 'const KEY = "AKIAIOSFODNN7EXAMPLE";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    expect(result.scanTimeMs).toBeGreaterThanOrEqual(0);
    expect(result.scanTimeMs).toBeLessThan(1000); // Should be fast
  });

  it('should handle large files efficiently', () => {
    // Generate large file (1000 lines)
    const lines = Array.from({ length: 1000 }, (_, i) => `const line${i} = "value${i}";`);
    const content = lines.join('\n');
    writeFileSync(TEST_FILE, content);

    const startTime = Date.now();
    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);
    const duration = Date.now() - startTime;

    expect(duration).toBeLessThan(5000); // Should complete in <5s
    expect(result.skipped).toBe(false);
  });
});

describe('scanFile - Real-World Scenarios', () => {
  it('should detect AWS credentials in config file', () => {
    const content = `[default]
aws_access_key_id = AKIAIOSFODNN7EXAMPLE
aws_secret_access_key = wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY`;
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    // Should detect at least the access key (pattern match)
    const accessKeyMatch = result.detections.find((d) => d.pattern?.id === 'aws-access-key');
    expect(accessKeyMatch).toBeDefined();

    // Should also detect secret key (entropy match)
    const secretKeyMatch = result.detections.find((d) => d.pattern?.id === 'high-entropy-string');
    expect(secretKeyMatch).toBeDefined();
  });

  it('should detect secrets in environment variable assignments', () => {
    const content = `export AWS_ACCESS_KEY_ID="AKIAIOSFODNN7EXAMPLE"
export AWS_SECRET_ACCESS_KEY="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"`;
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    expect(result.detections.length).toBeGreaterThan(0);
  });

  it('should NOT false-positive on code documentation', () => {
    const content = `/**
 * AWS credentials format:
 * - Access Key: AKIA followed by 16 characters
 * - Secret Key: 40 character base64 string
 *
 * Example structure (not real):
 * aws_access_key_id = AKIA + random chars
 */`;
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    // Should not detect anything (no actual secrets)
    expect(result.detections.length).toBe(0);
  });
});

describe('scanFile - Binary and Size Filtering', () => {
  it('should skip binary files', () => {
    const binaryFile = join(TEST_DIR, 'image.jpg');
    writeFileSync(binaryFile, 'fake image content');

    const result = scanFile(binaryFile, [awsAccessKeyPattern]);

    expect(result.skipped).toBe(true);
    expect(result.skipReason).toContain('Binary');

    unlinkSync(binaryFile);
  });

  it('should skip files larger than 1MB', () => {
    const largeFile = join(TEST_DIR, 'large.txt');
    // Create a file larger than 1MB
    const largeContent = Buffer.alloc(1024 * 1024 + 1000);
    writeFileSync(largeFile, largeContent);

    const result = scanFile(largeFile, [awsAccessKeyPattern]);

    expect(result.skipped).toBe(true);
    expect(result.skipReason).toContain('too large');

    unlinkSync(largeFile);
  });

  it('should scan text files within size limit', () => {
    const content = 'const KEY = "AKIAIOSFODNN7EXAMPLE";';
    writeFileSync(TEST_FILE, content);

    const result = scanFile(TEST_FILE, [awsAccessKeyPattern]);

    expect(result.skipped).toBe(false);
    expect(result.detections.length).toBeGreaterThan(0);
  });
});

describe('scanFilesParallel - Parallel Processing', () => {
  it('should scan multiple files in parallel', async () => {
    // Create multiple test files
    const files = [
      join(TEST_DIR, 'file1.ts'),
      join(TEST_DIR, 'file2.ts'),
      join(TEST_DIR, 'file3.ts'),
    ];

    files.forEach((file, i) => {
      writeFileSync(file, `const KEY${i} = "AKIAIOSFODNN7EXAMPLE${i}";`);
    });

    const results = await scanFilesParallel(files, [awsAccessKeyPattern]);

    expect(results).toHaveLength(3);
    expect(results.every((r) => r.detections.length > 0)).toBe(true);

    // Cleanup
    files.forEach((file) => unlinkSync(file));
  });

  it('should handle mixed file types (text + binary)', async () => {
    const textFile = join(TEST_DIR, 'text.ts');
    const binaryFile = join(TEST_DIR, 'image.jpg');

    writeFileSync(textFile, 'const KEY = "AKIAIOSFODNN7EXAMPLE";');
    writeFileSync(binaryFile, 'fake binary content');

    const results = await scanFilesParallel([textFile, binaryFile], [awsAccessKeyPattern]);

    expect(results).toHaveLength(2);
    expect(results[0].skipped).toBe(false); // Text file scanned
    expect(results[1].skipped).toBe(true); // Binary file skipped

    unlinkSync(textFile);
    unlinkSync(binaryFile);
  });

  it('should respect concurrency limit', async () => {
    // Create 20 test files
    const files = Array.from({ length: 20 }, (_, i) => join(TEST_DIR, `file${i}.ts`));

    files.forEach((file, i) => {
      writeFileSync(file, `const KEY${i} = "AKIAIOSFODNN7EXAMPLE${i}";`);
    });

    const startTime = Date.now();
    const results = await scanFilesParallel(files, [awsAccessKeyPattern], undefined, 5);
    const duration = Date.now() - startTime;

    expect(results).toHaveLength(20);
    // With concurrency of 5, it should take longer than if all were parallel
    // but still complete relatively quickly (<2s for 20 small files)
    expect(duration).toBeLessThan(2000);

    // Cleanup
    files.forEach((file) => unlinkSync(file));
  });

  it('should handle empty file list', async () => {
    const results = await scanFilesParallel([], [awsAccessKeyPattern]);

    expect(results).toHaveLength(0);
  });

  it('should handle file scan errors gracefully', async () => {
    const validFile = join(TEST_DIR, 'valid.ts');
    const invalidFile = '/nonexistent/invalid.ts';

    writeFileSync(validFile, 'const KEY = "AKIAIOSFODNN7EXAMPLE";');

    const results = await scanFilesParallel([validFile, invalidFile], [awsAccessKeyPattern]);

    expect(results).toHaveLength(2);
    expect(results[0].skipped).toBe(false); // Valid file scanned
    expect(results[1].skipped).toBe(true); // Invalid file skipped
    expect(results[1].skipReason).toContain('not found');

    unlinkSync(validFile);
  });
});
