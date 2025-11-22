/**
 * File operation utilities
 */

import * as fs from 'fs';
import * as path from 'path';

/**
 * Check if a file exists
 * @param filePath - Path to file
 * @returns True if file exists
 */
export function fileExists(filePath: string): boolean {
  try {
    return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

/**
 * Check if a directory exists
 * @param dirPath - Path to directory
 * @returns True if directory exists
 */
export function directoryExists(dirPath: string): boolean {
  try {
    return fs.existsSync(dirPath) && fs.statSync(dirPath).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Read file contents as string
 * @param filePath - Path to file
 * @returns File contents or null if error
 */
export function readFile(filePath: string): string | null {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

/**
 * Write contents to file
 * @param filePath - Path to file
 * @param content - Content to write
 * @returns True if successful
 */
export function writeFile(filePath: string, content: string): boolean {
  try {
    fs.writeFileSync(filePath, content, 'utf8');
    return true;
  } catch {
    return false;
  }
}

/**
 * Append contents to file
 * @param filePath - Path to file
 * @param content - Content to append
 * @returns True if successful
 */
export function appendFile(filePath: string, content: string): boolean {
  try {
    fs.appendFileSync(filePath, content, 'utf8');
    return true;
  } catch {
    return false;
  }
}

/**
 * Make file executable (chmod +x)
 * @param filePath - Path to file
 * @returns True if successful
 */
export function makeExecutable(filePath: string): boolean {
  try {
    fs.chmodSync(filePath, 0o755);
    return true;
  } catch {
    return false;
  }
}

/**
 * Create directory if it doesn't exist
 * @param dirPath - Path to directory
 * @returns True if successful
 */
export function ensureDirectory(dirPath: string): boolean {
  try {
    if (!directoryExists(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve path relative to current working directory
 * @param relativePath - Relative path
 * @returns Absolute path
 */
export function resolvePath(relativePath: string): string {
  return path.resolve(process.cwd(), relativePath);
}
