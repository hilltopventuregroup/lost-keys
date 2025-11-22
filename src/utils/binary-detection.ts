/**
 * Binary file detection utilities
 */

import { readFileSync, statSync } from 'fs';

/**
 * Maximum file size to scan (1MB)
 */
export const MAX_FILE_SIZE = 1024 * 1024; // 1MB in bytes

/**
 * Common binary file extensions
 */
const BINARY_EXTENSIONS = new Set([
  // Images
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.bmp',
  '.ico',
  '.svg',
  '.webp',
  '.tiff',
  '.tif',

  // Videos
  '.mp4',
  '.avi',
  '.mov',
  '.wmv',
  '.flv',
  '.webm',
  '.mkv',

  // Audio
  '.mp3',
  '.wav',
  '.flac',
  '.aac',
  '.ogg',
  '.m4a',

  // Archives
  '.zip',
  '.tar',
  '.gz',
  '.bz2',
  '.7z',
  '.rar',
  '.xz',

  // Executables
  '.exe',
  '.dll',
  '.so',
  '.dylib',
  '.bin',
  '.dmg',
  '.pkg',
  '.deb',
  '.rpm',

  // Documents (binary formats)
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',

  // Fonts
  '.ttf',
  '.otf',
  '.woff',
  '.woff2',
  '.eot',

  // Compiled/Minified
  '.class',
  '.pyc',
  '.o',
  '.a',
  '.lib',

  // Database
  '.db',
  '.sqlite',
  '.mdb',
]);

/**
 * Check if a file is binary based on its extension
 * @param filePath - Path to file
 * @returns True if file has binary extension
 */
export function hasBinaryExtension(filePath: string): boolean {
  const ext = filePath.toLowerCase().split('.').pop();
  return ext ? BINARY_EXTENSIONS.has(`.${ext}`) : false;
}

/**
 * Check if a file is binary by reading its content
 * @param filePath - Path to file
 * @returns True if file appears to be binary
 */
export function isBinaryContent(filePath: string): boolean {
  try {
    // Read first 8KB of file (enough to detect binary content)
    const buffer = readFileSync(filePath, { encoding: null }).slice(0, 8192);

    // Check for null bytes (common in binary files)
    for (let i = 0; i < buffer.length; i++) {
      if (buffer[i] === 0) {
        return true;
      }
    }

    // Check for high percentage of non-printable characters
    let nonPrintable = 0;
    for (let i = 0; i < buffer.length; i++) {
      const byte = buffer[i];
      // Printable ASCII: 32-126, plus tabs (9), newlines (10), carriage return (13)
      if (byte < 9 || (byte > 13 && byte < 32) || byte === 127 || (byte > 127 && byte < 160)) {
        nonPrintable++;
      }
    }

    // If >30% of characters are non-printable, consider it binary
    return nonPrintable / buffer.length > 0.3;
  } catch {
    // If we can't read the file, assume it's not binary
    return false;
  }
}

/**
 * Check if a file is binary (extension-based check first, then content-based)
 * @param filePath - Path to file
 * @returns True if file is binary
 */
export function isBinaryFile(filePath: string): boolean {
  // Fast check: extension
  if (hasBinaryExtension(filePath)) {
    return true;
  }

  // Slower check: content
  return isBinaryContent(filePath);
}

/**
 * Check if a file exceeds the maximum size limit
 * @param filePath - Path to file
 * @returns True if file is too large
 */
export function isFileTooLarge(filePath: string): boolean {
  try {
    const stats = statSync(filePath);
    return stats.size > MAX_FILE_SIZE;
  } catch {
    return false;
  }
}

/**
 * Check if a file should be scanned
 * Returns skip reason if file should be skipped, null otherwise
 * @param filePath - Path to file
 * @returns Skip reason or null
 */
export function shouldScanFile(filePath: string): { skip: boolean; reason?: string } {
  // Check file size first (fastest check)
  if (isFileTooLarge(filePath)) {
    return { skip: true, reason: 'File too large (>1MB)' };
  }

  // Check if binary
  if (isBinaryFile(filePath)) {
    return { skip: true, reason: 'Binary file' };
  }

  return { skip: false };
}
