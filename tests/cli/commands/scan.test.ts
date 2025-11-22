/**
 * Tests for scan command
 */

import { scanCommand } from '../../../src/cli/commands/scan';
import * as configLoader from '../../../src/config/loader';
import * as scanner from '../../../src/detection/scanner';
import { PatternCategory } from '../../../src/patterns/types';
import { execSync } from 'child_process';
import { mkdirSync, existsSync, rmSync } from 'fs';
import { resolve } from 'path';

// Mock modules
jest.mock('../../../src/utils/logger');
jest.mock('child_process');

// Mock process.stdout methods
global.process.stdout.clearLine = jest.fn();
global.process.stdout.cursorTo = jest.fn();
global.process.stdout.write = jest.fn();

const TEST_DIR = resolve(__dirname, '../../test-scan-temp');

// Helper to create mock SecretPattern
const mockPattern = (
  id: string,
  name: string,
  category: PatternCategory,
  regex: RegExp,
  confidence: number
) => ({
  id,
  name,
  category,
  service: 'Test',
  regex,
  confidence,
  examples: [],
  remediation: 'Rotate key',
});

describe('Scan Command', () => {
  beforeAll(() => {
    // Create test directory
    if (!existsSync(TEST_DIR)) {
      mkdirSync(TEST_DIR, { recursive: true });
    }
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    // Remove test directory
    if (existsSync(TEST_DIR)) {
      rmSync(TEST_DIR, { recursive: true, force: true });
    }
  });

  describe('Configuration loading', () => {
    it('should load configuration successfully', async () => {
      jest.spyOn(configLoader, 'loadConfig').mockReturnValue({
        config: {
          enabled: true,
          block_on_detection: true,
          confidence_threshold: 90,
          whitelist: {
            files: [],
            patterns: [],
          },
          settings: {
            max_file_size_kb: 1024,
            excluded_extensions: ['.png', '.jpg'],
          },
        },
      });

      jest.spyOn(scanner, 'scanFilesParallel').mockResolvedValue([]);

      const exitCode = await scanCommand({ file: 'test.ts' });
      expect(exitCode).toBe(0);
    });

    it('should continue with default config when loading fails', async () => {
      jest.spyOn(configLoader, 'loadConfig').mockReturnValue({
        config: {
          enabled: true,
          block_on_detection: false,
          confidence_threshold: 90,
          whitelist: {
            files: [],
            patterns: [],
          },
          settings: {
            max_file_size_kb: 1024,
            excluded_extensions: [],
          },
        },
        error: 'Config file not found',
      });

      jest.spyOn(scanner, 'scanFilesParallel').mockResolvedValue([]);

      const exitCode = await scanCommand({ file: 'test.ts' });
      expect(exitCode).toBe(0);
    });

    it('should skip scanning when disabled in config', async () => {
      jest.spyOn(configLoader, 'loadConfig').mockReturnValue({
        config: {
          enabled: false,
          block_on_detection: false,
          confidence_threshold: 90,
          whitelist: {
            files: [],
            patterns: [],
          },
          settings: {
            max_file_size_kb: 1024,
            excluded_extensions: [],
          },
        },
      });

      const scanSpy = jest.spyOn(scanner, 'scanFilesParallel');

      const exitCode = await scanCommand({ file: 'test.ts' });
      expect(exitCode).toBe(0);
      expect(scanSpy).not.toHaveBeenCalled();
    });
  });

  describe('File selection', () => {
    beforeEach(() => {
      jest.spyOn(configLoader, 'loadConfig').mockReturnValue({
        config: {
          enabled: true,
          block_on_detection: false,
          confidence_threshold: 90,
          whitelist: {
            files: [],
            patterns: [],
          },
          settings: {
            max_file_size_kb: 1024,
            excluded_extensions: [],
          },
        },
      });
    });

    it('should scan specific file when --file is provided', async () => {
      const scanSpy = jest
        .spyOn(scanner, 'scanFilesParallel')
        .mockResolvedValue([]);

      await scanCommand({ file: 'test.ts' });
      expect(scanSpy).toHaveBeenCalledWith(
        ['test.ts'],
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.anything()
      );
    });

    it('should scan staged files when --staged is provided', async () => {
      (execSync as jest.Mock).mockReturnValue('file1.ts\nfile2.ts\nfile3.ts\n');

      const scanSpy = jest
        .spyOn(scanner, 'scanFilesParallel')
        .mockResolvedValue([]);

      await scanCommand({ staged: true });
      expect(scanSpy).toHaveBeenCalledWith(
        ['file1.ts', 'file2.ts', 'file3.ts'],
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.anything()
      );
    });

    it('should handle no staged files', async () => {
      (execSync as jest.Mock).mockReturnValue('');

      const scanSpy = jest.spyOn(scanner, 'scanFilesParallel');

      const exitCode = await scanCommand({ staged: true });
      expect(exitCode).toBe(0);
      expect(scanSpy).not.toHaveBeenCalled();
    });

    it('should fail when neither --file nor --staged is provided', async () => {
      const exitCode = await scanCommand({});
      expect(exitCode).toBe(2);
    });
  });

  describe('Scanning and detection', () => {
    beforeEach(() => {
      jest.spyOn(configLoader, 'loadConfig').mockReturnValue({
        config: {
          enabled: true,
          block_on_detection: true,
          confidence_threshold: 90,
          whitelist: {
            files: [],
            patterns: [],
          },
          settings: {
            max_file_size_kb: 1024,
            excluded_extensions: [],
          },
        },
      });
    });

    it('should return 0 when no secrets detected', async () => {
      jest.spyOn(scanner, 'scanFilesParallel').mockResolvedValue([
        {
          filePath: 'test.ts',
          detections: [],
          scanTimeMs: 10,
          skipped: false,
        },
      ]);

      const exitCode = await scanCommand({ file: 'test.ts' });
      expect(exitCode).toBe(0);
    });

    it('should return 1 when high-confidence secrets detected with blocking', async () => {
      jest.spyOn(scanner, 'scanFilesParallel').mockResolvedValue([
        {
          filePath: 'test.ts',
          detections: [
            {
              detected: true,
              line: 10,
              value: 'AKIAIOSFODNN7EXAMPLE',
              confidence: 95,
              pattern: mockPattern(
                'aws-access-key',
                'AWS Access Key',
                PatternCategory.Cloud,
                /AKIA[0-9A-Z]{16}/,
                95
              ),
            },
          ],
          scanTimeMs: 10,
          skipped: false,
        },
      ]);

      const exitCode = await scanCommand({ file: 'test.ts', block: true });
      expect(exitCode).toBe(1);
    });

    it('should return 0 when high-confidence secrets detected without blocking', async () => {
      jest.spyOn(configLoader, 'loadConfig').mockReturnValue({
        config: {
          enabled: true,
          block_on_detection: false,
          confidence_threshold: 90,
          whitelist: {
            files: [],
            patterns: [],
          },
          settings: {
            max_file_size_kb: 1024,
            excluded_extensions: [],
          },
        },
      });

      jest.spyOn(scanner, 'scanFilesParallel').mockResolvedValue([
        {
          filePath: 'test.ts',
          detections: [
            {
              detected: true,
              line: 10,
              value: 'AKIAIOSFODNN7EXAMPLE',
              confidence: 95,
              pattern: mockPattern(
                'aws-access-key',
                'AWS Access Key',
                PatternCategory.Cloud,
                /AKIA[0-9A-Z]{16}/,
                95
              ),
            },
          ],
          scanTimeMs: 10,
          skipped: false,
        },
      ]);

      const exitCode = await scanCommand({ file: 'test.ts' });
      expect(exitCode).toBe(0);
    });

    it('should return 0 when low-confidence secrets detected', async () => {
      jest.spyOn(scanner, 'scanFilesParallel').mockResolvedValue([
        {
          filePath: 'test.ts',
          detections: [
            {
              detected: true,
              line: 10,
              value: 'some-low-confidence-value',
              confidence: 50,
              pattern: mockPattern(
                'generic-api-key',
                'Generic API Key',
                PatternCategory.Generic,
                /api[_-]?key\s*[:=]\s*['"]([^'"]+)['"]/i,
                70
              ),
            },
          ],
          scanTimeMs: 10,
          skipped: false,
        },
      ]);

      const exitCode = await scanCommand({ file: 'test.ts', block: true });
      expect(exitCode).toBe(0);
    });

    it('should handle multiple files with secrets', async () => {
      jest.spyOn(configLoader, 'loadConfig').mockReturnValue({
        config: {
          enabled: true,
          block_on_detection: true,
          confidence_threshold: 90,
          whitelist: {
            files: [],
            patterns: [],
          },
          settings: {
            max_file_size_kb: 1024,
            excluded_extensions: [],
          },
        },
      });

      (execSync as jest.Mock).mockReturnValue('file1.ts\nfile2.ts\n');

      jest.spyOn(scanner, 'scanFilesParallel').mockResolvedValue([
        {
          filePath: 'test1.ts',
          detections: [
            {
              detected: true,
              line: 10,
              value: 'AKIAIOSFODNN7EXAMPLE',
              confidence: 95,
              pattern: mockPattern(
                'aws-access-key',
                'AWS Access Key',
                PatternCategory.Cloud,
                /AKIA[0-9A-Z]{16}/,
                95
              ),
            },
          ],
          scanTimeMs: 10,
          skipped: false,
        },
        {
          filePath: 'test2.ts',
          detections: [
            {
              detected: true,
              line: 20,
              value: 'ghp_1234567890abcdefghijklmnopqrstuvwxyz',
              confidence: 100,
              pattern: mockPattern(
                'github-pat-classic',
                'GitHub Personal Access Token',
                PatternCategory.VCS,
                /ghp_[A-Za-z0-9]{36}/,
                100
              ),
            },
          ],
          scanTimeMs: 15,
          skipped: false,
        },
      ]);

      const exitCode = await scanCommand({ staged: true, block: true });
      expect(exitCode).toBe(1);
    });
  });

  describe('Progress indicator', () => {
    beforeEach(() => {
      jest.spyOn(configLoader, 'loadConfig').mockReturnValue({
        config: {
          enabled: true,
          block_on_detection: false,
          confidence_threshold: 90,
          whitelist: {
            files: [],
            patterns: [],
          },
          settings: {
            max_file_size_kb: 1024,
            excluded_extensions: [],
          },
        },
      });
    });

    it('should show progress for multiple files', async () => {
      (execSync as jest.Mock).mockReturnValue('file1.ts\nfile2.ts\nfile3.ts\n');

      jest.spyOn(scanner, 'scanFilesParallel').mockImplementation(
        async (_files, _patterns, _whitelist, _concurrency, onProgress) => {
          if (onProgress) {
            onProgress(1, 3);
            onProgress(2, 3);
            onProgress(3, 3);
          }
          return [];
        }
      );

      const exitCode = await scanCommand({ staged: true });
      expect(exitCode).toBe(0);
    });

    it('should not show progress for single file', async () => {
      jest.spyOn(scanner, 'scanFilesParallel').mockResolvedValue([]);

      const exitCode = await scanCommand({ file: 'test.ts' });
      expect(exitCode).toBe(0);
    });
  });

  describe('Error handling', () => {
    beforeEach(() => {
      jest.spyOn(configLoader, 'loadConfig').mockReturnValue({
        config: {
          enabled: true,
          block_on_detection: false,
          confidence_threshold: 90,
          whitelist: {
            files: [],
            patterns: [],
          },
          settings: {
            max_file_size_kb: 1024,
            excluded_extensions: [],
          },
        },
      });
    });

    it('should handle scanner errors gracefully', async () => {
      jest
        .spyOn(scanner, 'scanFilesParallel')
        .mockRejectedValue(new Error('Scanner failed'));

      const exitCode = await scanCommand({ file: 'test.ts' });
      expect(exitCode).toBe(2);
    });

    it('should handle git command errors', async () => {
      (execSync as jest.Mock).mockImplementation(() => {
        throw new Error('Git command failed');
      });

      const exitCode = await scanCommand({ staged: true });
      expect(exitCode).toBe(0); // Should return 0 with empty file list
    });
  });

  describe('Confidence threshold', () => {
    it('should respect custom confidence threshold', async () => {
      jest.spyOn(configLoader, 'loadConfig').mockReturnValue({
        config: {
          enabled: true,
          block_on_detection: true,
          confidence_threshold: 70, // Lower threshold
          whitelist: {
            files: [],
            patterns: [],
          },
          settings: {
            max_file_size_kb: 1024,
            excluded_extensions: [],
          },
        },
      });

      jest.spyOn(scanner, 'scanFilesParallel').mockResolvedValue([
        {
          filePath: 'test.ts',
          detections: [
            {
              detected: true,
              line: 10,
              value: 'medium-confidence-secret',
              confidence: 75,
              pattern: mockPattern(
                'generic-api-key',
                'API Key',
                PatternCategory.Generic,
                /api/,
                75
              ),
            },
          ],
          scanTimeMs: 10,
          skipped: false,
        },
      ]);

      const exitCode = await scanCommand({ file: 'test.ts' });
      expect(exitCode).toBe(1); // Should block because 75 >= 70
    });
  });
});
