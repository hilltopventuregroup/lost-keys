/**
 * Tests for file utilities
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  fileExists,
  directoryExists,
  readFile,
  writeFile,
  appendFile,
  makeExecutable,
  ensureDirectory,
  resolvePath,
} from '../../src/utils/file-utils';

describe('File Utils', () => {
  const testDir = path.join(__dirname, '../.test-tmp');
  const testFile = path.join(testDir, 'test.txt');

  beforeAll(() => {
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }
  });

  afterAll(() => {
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  afterEach(() => {
    // Clean up test files
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
  });

  describe('fileExists', () => {
    it('should return true for existing file', () => {
      fs.writeFileSync(testFile, 'test content');
      expect(fileExists(testFile)).toBe(true);
    });

    it('should return false for non-existent file', () => {
      expect(fileExists(path.join(testDir, 'nonexistent.txt'))).toBe(false);
    });

    it('should return false for directory', () => {
      expect(fileExists(testDir)).toBe(false);
    });
  });

  describe('directoryExists', () => {
    it('should return true for existing directory', () => {
      expect(directoryExists(testDir)).toBe(true);
    });

    it('should return false for non-existent directory', () => {
      expect(directoryExists(path.join(testDir, 'nonexistent'))).toBe(false);
    });

    it('should return false for file', () => {
      fs.writeFileSync(testFile, 'test');
      expect(directoryExists(testFile)).toBe(false);
    });
  });

  describe('readFile', () => {
    it('should read file contents', () => {
      const content = 'Hello, World!';
      fs.writeFileSync(testFile, content);
      expect(readFile(testFile)).toBe(content);
    });

    it('should return null for non-existent file', () => {
      expect(readFile(path.join(testDir, 'nonexistent.txt'))).toBeNull();
    });
  });

  describe('writeFile', () => {
    it('should write file contents', () => {
      const content = 'Test content';
      expect(writeFile(testFile, content)).toBe(true);
      expect(fs.readFileSync(testFile, 'utf8')).toBe(content);
    });

    it('should overwrite existing file', () => {
      fs.writeFileSync(testFile, 'old content');
      expect(writeFile(testFile, 'new content')).toBe(true);
      expect(fs.readFileSync(testFile, 'utf8')).toBe('new content');
    });
  });

  describe('appendFile', () => {
    it('should append to existing file', () => {
      fs.writeFileSync(testFile, 'initial content');
      expect(appendFile(testFile, '\nappended content')).toBe(true);
      expect(fs.readFileSync(testFile, 'utf8')).toBe('initial content\nappended content');
    });

    it('should create file if it does not exist', () => {
      expect(appendFile(testFile, 'new content')).toBe(true);
      expect(fs.readFileSync(testFile, 'utf8')).toBe('new content');
    });

    it('should return false for invalid path', () => {
      const invalidPath = path.join(testDir, 'nonexistent-dir', 'file.txt');
      expect(appendFile(invalidPath, 'content')).toBe(false);
    });
  });

  describe('ensureDirectory', () => {
    it('should create directory if it does not exist', () => {
      const newDir = path.join(testDir, 'new-directory');
      expect(ensureDirectory(newDir)).toBe(true);
      expect(fs.existsSync(newDir)).toBe(true);
      fs.rmdirSync(newDir);
    });

    it('should not fail if directory already exists', () => {
      expect(ensureDirectory(testDir)).toBe(true);
    });

    it('should create nested directories recursively', () => {
      const nestedDir = path.join(testDir, 'a', 'b', 'c');
      expect(ensureDirectory(nestedDir)).toBe(true);
      expect(fs.existsSync(nestedDir)).toBe(true);
      fs.rmSync(path.join(testDir, 'a'), { recursive: true });
    });
  });

  describe('makeExecutable', () => {
    it('should make file executable', () => {
      fs.writeFileSync(testFile, '#!/bin/sh\necho "test"');
      expect(makeExecutable(testFile)).toBe(true);

      const stats = fs.statSync(testFile);
      // Check if owner has execute permission (mode & 0o100)
      expect((stats.mode & 0o100) !== 0).toBe(true);
    });

    it('should return false for non-existent file', () => {
      expect(makeExecutable(path.join(testDir, 'nonexistent.txt'))).toBe(false);
    });
  });

  describe('resolvePath', () => {
    it('should resolve relative path to absolute', () => {
      const result = resolvePath('test.txt');
      expect(path.isAbsolute(result)).toBe(true);
      expect(result).toContain('test.txt');
    });

    it('should resolve nested relative path', () => {
      const result = resolvePath('foo/bar/baz.txt');
      expect(path.isAbsolute(result)).toBe(true);
      expect(result).toContain('foo');
      expect(result).toContain('bar');
      expect(result).toContain('baz.txt');
    });
  });
});
