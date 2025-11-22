/**
 * Tests for binary file detection
 */

import {
  hasBinaryExtension,
  isBinaryFile,
  isFileTooLarge,
  shouldScanFile,
  MAX_FILE_SIZE,
} from '../../src/utils/binary-detection';
import { writeFileSync, unlinkSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const TEST_DIR = join(__dirname, '../test-temp');
const TEST_FILE = join(TEST_DIR, 'test-binary.txt');

beforeAll(() => {
  if (!existsSync(TEST_DIR)) {
    mkdirSync(TEST_DIR, { recursive: true });
  }
});

afterEach(() => {
  if (existsSync(TEST_FILE)) {
    unlinkSync(TEST_FILE);
  }
});

describe('hasBinaryExtension', () => {
  describe('image files', () => {
    it('should detect image extensions', () => {
      expect(hasBinaryExtension('image.jpg')).toBe(true);
      expect(hasBinaryExtension('photo.png')).toBe(true);
      expect(hasBinaryExtension('icon.gif')).toBe(true);
      expect(hasBinaryExtension('logo.svg')).toBe(true);
      expect(hasBinaryExtension('background.webp')).toBe(true);
    });
  });

  describe('video files', () => {
    it('should detect video extensions', () => {
      expect(hasBinaryExtension('video.mp4')).toBe(true);
      expect(hasBinaryExtension('movie.avi')).toBe(true);
      expect(hasBinaryExtension('clip.mov')).toBe(true);
      expect(hasBinaryExtension('presentation.wmv')).toBe(true);
    });
  });

  describe('audio files', () => {
    it('should detect audio extensions', () => {
      expect(hasBinaryExtension('song.mp3')).toBe(true);
      expect(hasBinaryExtension('audio.wav')).toBe(true);
      expect(hasBinaryExtension('music.flac')).toBe(true);
    });
  });

  describe('archive files', () => {
    it('should detect archive extensions', () => {
      expect(hasBinaryExtension('archive.zip')).toBe(true);
      expect(hasBinaryExtension('backup.tar')).toBe(true);
      expect(hasBinaryExtension('compressed.gz')).toBe(true);
      expect(hasBinaryExtension('data.7z')).toBe(true);
    });
  });

  describe('executable files', () => {
    it('should detect executable extensions', () => {
      expect(hasBinaryExtension('program.exe')).toBe(true);
      expect(hasBinaryExtension('library.dll')).toBe(true);
      expect(hasBinaryExtension('module.so')).toBe(true);
      expect(hasBinaryExtension('app.dmg')).toBe(true);
    });
  });

  describe('document files', () => {
    it('should detect binary document extensions', () => {
      expect(hasBinaryExtension('document.pdf')).toBe(true);
      expect(hasBinaryExtension('report.docx')).toBe(true);
      expect(hasBinaryExtension('spreadsheet.xlsx')).toBe(true);
      expect(hasBinaryExtension('slides.pptx')).toBe(true);
    });
  });

  describe('font files', () => {
    it('should detect font extensions', () => {
      expect(hasBinaryExtension('font.ttf')).toBe(true);
      expect(hasBinaryExtension('typeface.otf')).toBe(true);
      expect(hasBinaryExtension('webfont.woff')).toBe(true);
      expect(hasBinaryExtension('webfont2.woff2')).toBe(true);
    });
  });

  describe('text files', () => {
    it('should NOT detect text file extensions as binary', () => {
      expect(hasBinaryExtension('script.js')).toBe(false);
      expect(hasBinaryExtension('style.css')).toBe(false);
      expect(hasBinaryExtension('document.txt')).toBe(false);
      expect(hasBinaryExtension('config.json')).toBe(false);
      expect(hasBinaryExtension('data.xml')).toBe(false);
      expect(hasBinaryExtension('README.md')).toBe(false);
    });
  });

  describe('case insensitivity', () => {
    it('should be case insensitive', () => {
      expect(hasBinaryExtension('IMAGE.JPG')).toBe(true);
      expect(hasBinaryExtension('Video.MP4')).toBe(true);
      expect(hasBinaryExtension('Archive.ZIP')).toBe(true);
    });
  });
});

describe('isBinaryContent', () => {
  it('should detect binary content with null bytes', () => {
    // Write file with null byte
    const buffer = Buffer.from([0x48, 0x65, 0x6c, 0x6c, 0x6f, 0x00, 0x57, 0x6f, 0x72, 0x6c, 0x64]);
    writeFileSync(TEST_FILE, buffer);

    expect(isBinaryFile(TEST_FILE)).toBe(true);
  });

  it('should NOT detect plain text as binary', () => {
    writeFileSync(TEST_FILE, 'This is plain text content with no binary data.');

    expect(isBinaryFile(TEST_FILE)).toBe(false);
  });

  it('should detect file with high percentage of non-printable characters', () => {
    // Create buffer with mostly non-printable characters
    const buffer = Buffer.alloc(100);
    for (let i = 0; i < 100; i++) {
      buffer[i] = i < 50 ? 0x01 : 0x02; // Non-printable control characters
    }
    writeFileSync(TEST_FILE, buffer);

    expect(isBinaryFile(TEST_FILE)).toBe(true);
  });
});

describe('isBinaryFile', () => {
  it('should detect binary files by extension first', () => {
    const imagePath = join(TEST_DIR, 'test.jpg');
    writeFileSync(imagePath, 'Not actually an image');

    expect(isBinaryFile(imagePath)).toBe(true);

    unlinkSync(imagePath);
  });

  it('should fall back to content detection for unknown extensions', () => {
    writeFileSync(TEST_FILE, 'Plain text file');

    expect(isBinaryFile(TEST_FILE)).toBe(false);
  });
});

describe('isFileTooLarge', () => {
  it('should detect files larger than 1MB', () => {
    // Create a file larger than 1MB
    const largeContent = Buffer.alloc(MAX_FILE_SIZE + 1000);
    writeFileSync(TEST_FILE, largeContent);

    expect(isFileTooLarge(TEST_FILE)).toBe(true);

    unlinkSync(TEST_FILE);
  });

  it('should allow files smaller than 1MB', () => {
    writeFileSync(TEST_FILE, 'Small file content');

    expect(isFileTooLarge(TEST_FILE)).toBe(false);
  });

  it('should return false for non-existent files', () => {
    expect(isFileTooLarge('/nonexistent/file.txt')).toBe(false);
  });
});

describe('shouldScanFile', () => {
  it('should skip files that are too large', () => {
    const largeContent = Buffer.alloc(MAX_FILE_SIZE + 1000);
    writeFileSync(TEST_FILE, largeContent);

    const result = shouldScanFile(TEST_FILE);
    expect(result.skip).toBe(true);
    expect(result.reason).toContain('too large');

    unlinkSync(TEST_FILE);
  });

  it('should skip binary files', () => {
    const binaryPath = join(TEST_DIR, 'test.jpg');
    writeFileSync(binaryPath, 'fake image');

    const result = shouldScanFile(binaryPath);
    expect(result.skip).toBe(true);
    expect(result.reason).toContain('Binary');

    unlinkSync(binaryPath);
  });

  it('should allow text files within size limit', () => {
    writeFileSync(TEST_FILE, 'Normal text file content');

    const result = shouldScanFile(TEST_FILE);
    expect(result.skip).toBe(false);
    expect(result.reason).toBeUndefined();
  });

  it('should prioritize size check over binary check (performance)', () => {
    // Create a large binary file
    const largeBinaryPath = join(TEST_DIR, 'large.jpg');
    const largeContent = Buffer.alloc(MAX_FILE_SIZE + 1000);
    writeFileSync(largeBinaryPath, largeContent);

    const result = shouldScanFile(largeBinaryPath);
    expect(result.skip).toBe(true);
    expect(result.reason).toContain('too large'); // Size check comes first

    unlinkSync(largeBinaryPath);
  });
});

describe('MAX_FILE_SIZE constant', () => {
  it('should be 1MB in bytes', () => {
    expect(MAX_FILE_SIZE).toBe(1024 * 1024);
  });
});
