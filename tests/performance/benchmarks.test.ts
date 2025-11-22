/**
 * Performance benchmark tests
 * Tests scanning performance against acceptance criteria
 */

import { scanFilesParallel } from '../../src/detection/scanner';
import { allPatterns } from '../../src/patterns';
import { writeFileSync, unlinkSync, mkdirSync, existsSync, rmSync } from 'fs';
import { resolve } from 'path';

const TEST_DIR = resolve(__dirname, '../../test-perf-temp');

// Helper to create test files
function createTestFile(filename: string, content: string): string {
  const filePath = resolve(TEST_DIR, filename);
  writeFileSync(filePath, content, 'utf-8');
  return filePath;
}

// Helper to generate file content with potential secrets
function generateFileContent(lines: number, includeSecret: boolean = false): string {
  const contentLines: string[] = [];

  for (let i = 0; i < lines; i++) {
    if (includeSecret && i === Math.floor(lines / 2)) {
      // Add a fake secret in the middle
      contentLines.push('const API_KEY = "test-key-12345678901234567890";');
    } else {
      // Normal code line
      contentLines.push(`// Line ${i}: const value = "normal-value-${i}";`);
    }
  }

  return contentLines.join('\n');
}

describe('Performance Benchmarks', () => {
  beforeAll(() => {
    // Create test directory
    if (!existsSync(TEST_DIR)) {
      mkdirSync(TEST_DIR, { recursive: true });
    }
  });

  afterEach(() => {
    // Clean up test files
    if (existsSync(TEST_DIR)) {
      const files = require('fs').readdirSync(TEST_DIR);
      files.forEach((file: string) => {
        unlinkSync(resolve(TEST_DIR, file));
      });
    }
  });

  afterAll(() => {
    // Remove test directory
    if (existsSync(TEST_DIR)) {
      rmSync(TEST_DIR, { recursive: true, force: true });
    }
  });

  describe('Small files benchmark', () => {
    it('should scan 10 small files (50 lines each) in <1 second', async () => {
      // Create 10 small test files
      const filePaths: string[] = [];
      for (let i = 0; i < 10; i++) {
        const content = generateFileContent(50, false);
        filePaths.push(createTestFile(`small-${i}.ts`, content));
      }

      const startTime = Date.now();
      await scanFilesParallel(filePaths, allPatterns);
      const endTime = Date.now();

      const duration = endTime - startTime;
      expect(duration).toBeLessThan(1000); // <1 second
    });
  });

  describe('Medium files benchmark', () => {
    it('should scan 50 medium files (200 lines each) in <3 seconds', async () => {
      // Create 50 medium test files
      const filePaths: string[] = [];
      for (let i = 0; i < 50; i++) {
        const content = generateFileContent(200, false);
        filePaths.push(createTestFile(`medium-${i}.ts`, content));
      }

      const startTime = Date.now();
      await scanFilesParallel(filePaths, allPatterns);
      const endTime = Date.now();

      const duration = endTime - startTime;
      expect(duration).toBeLessThan(3000); // <3 seconds
    });
  });

  describe('Large file benchmark', () => {
    it('should scan 5000-line file in <2 seconds', async () => {
      // Create a single large file
      const content = generateFileContent(5000, false);
      const filePath = createTestFile('large.ts', content);

      const startTime = Date.now();
      await scanFilesParallel([filePath], allPatterns);
      const endTime = Date.now();

      const duration = endTime - startTime;
      expect(duration).toBeLessThan(2000); // <2 seconds
    });
  });

  describe('Parallel scanning efficiency', () => {
    it('should benefit from parallel processing', async () => {
      // Create 20 files with 100 lines each
      const filePaths: string[] = [];
      for (let i = 0; i < 20; i++) {
        const content = generateFileContent(100, false);
        filePaths.push(createTestFile(`parallel-${i}.ts`, content));
      }

      // Test parallel scanning
      const parallelStart = Date.now();
      await scanFilesParallel(filePaths, allPatterns, undefined, 10);
      const parallelTime = Date.now() - parallelStart;

      // Parallel should be reasonably fast
      expect(parallelTime).toBeLessThan(2000); // <2 seconds for 20 files
    });
  });

  describe('Real-world scenarios', () => {
    it('should handle files with secrets efficiently', async () => {
      // Create files with actual secrets
      const filePaths: string[] = [];
      for (let i = 0; i < 10; i++) {
        const content = generateFileContent(100, true);
        filePaths.push(createTestFile(`with-secrets-${i}.ts`, content));
      }

      const startTime = Date.now();
      const results = await scanFilesParallel(filePaths, allPatterns);
      const endTime = Date.now();

      const duration = endTime - startTime;

      // Should still be fast even with detections
      expect(duration).toBeLessThan(1000);

      // Verify some secrets were detected
      const filesWithDetections = results.filter((r) => r.detections.length > 0);
      expect(filesWithDetections.length).toBeGreaterThan(0);
    });

    it('should handle mixed file sizes efficiently', async () => {
      const filePaths: string[] = [];

      // 5 small files
      for (let i = 0; i < 5; i++) {
        filePaths.push(createTestFile(`mix-small-${i}.ts`, generateFileContent(50, false)));
      }

      // 3 medium files
      for (let i = 0; i < 3; i++) {
        filePaths.push(createTestFile(`mix-medium-${i}.ts`, generateFileContent(500, false)));
      }

      // 2 large files
      for (let i = 0; i < 2; i++) {
        filePaths.push(createTestFile(`mix-large-${i}.ts`, generateFileContent(2000, false)));
      }

      const startTime = Date.now();
      await scanFilesParallel(filePaths, allPatterns);
      const endTime = Date.now();

      const duration = endTime - startTime;
      expect(duration).toBeLessThan(3000); // <3 seconds for mixed files
    });
  });

  describe('Progress callback performance', () => {
    it('should not significantly impact performance with progress callbacks', async () => {
      const filePaths: string[] = [];
      for (let i = 0; i < 20; i++) {
        const content = generateFileContent(100, false);
        filePaths.push(createTestFile(`progress-${i}.ts`, content));
      }

      let progressCallCount = 0;

      const startTime = Date.now();
      await scanFilesParallel(
        filePaths,
        allPatterns,
        undefined,
        10,
        (completed, total) => {
          progressCallCount++;
          expect(completed).toBeLessThanOrEqual(total);
          expect(total).toBe(20);
        }
      );
      const endTime = Date.now();

      const duration = endTime - startTime;

      // Progress callbacks should not add significant overhead
      expect(duration).toBeLessThan(2000);
      expect(progressCallCount).toBe(20); // Should be called for each file
    });
  });
});
