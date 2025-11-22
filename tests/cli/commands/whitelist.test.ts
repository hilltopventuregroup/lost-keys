/**
 * Tests for whitelist commands
 */

import {
  whitelistAdd,
  whitelistRemove,
  whitelistList,
  whitelistClear,
} from '../../../src/cli/commands/whitelist';
import * as configUpdater from '../../../src/config/updater';

// Mock modules
jest.mock('../../../src/utils/logger');

describe('Whitelist Commands', () => {
  describe('whitelistAdd', () => {
    it('should add pattern successfully', () => {
      jest.spyOn(configUpdater, 'addWhitelistPattern').mockReturnValue({
        success: true,
      });

      const exitCode = whitelistAdd('test-key-*');
      expect(exitCode).toBe(0);
    });

    it('should fail when pattern is empty', () => {
      const exitCode = whitelistAdd('');
      expect(exitCode).toBe(1);
    });

    it('should fail when pattern is whitespace only', () => {
      const exitCode = whitelistAdd('   ');
      expect(exitCode).toBe(1);
    });

    it('should trim pattern before adding', () => {
      const addSpy = jest
        .spyOn(configUpdater, 'addWhitelistPattern')
        .mockReturnValue({
          success: true,
        });

      whitelistAdd('  test-key-*  ');
      expect(addSpy).toHaveBeenCalledWith('test-key-*');
    });

    it('should fail when adding duplicate pattern', () => {
      jest.spyOn(configUpdater, 'addWhitelistPattern').mockReturnValue({
        success: false,
        error: 'Pattern already exists',
      });

      const exitCode = whitelistAdd('test-key-*');
      expect(exitCode).toBe(1);
    });

    it('should fail when adding overly generic pattern', () => {
      jest.spyOn(configUpdater, 'addWhitelistPattern').mockReturnValue({
        success: false,
        error: 'Pattern is too generic',
      });

      const exitCode = whitelistAdd('*');
      expect(exitCode).toBe(1);
    });
  });

  describe('whitelistRemove', () => {
    it('should remove pattern successfully', () => {
      jest.spyOn(configUpdater, 'removeWhitelistPattern').mockReturnValue({
        success: true,
      });

      const exitCode = whitelistRemove('test-key-*');
      expect(exitCode).toBe(0);
    });

    it('should fail when pattern is empty', () => {
      const exitCode = whitelistRemove('');
      expect(exitCode).toBe(1);
    });

    it('should fail when pattern is whitespace only', () => {
      const exitCode = whitelistRemove('   ');
      expect(exitCode).toBe(1);
    });

    it('should trim pattern before removing', () => {
      const removeSpy = jest
        .spyOn(configUpdater, 'removeWhitelistPattern')
        .mockReturnValue({
          success: true,
        });

      whitelistRemove('  test-key-*  ');
      expect(removeSpy).toHaveBeenCalledWith('test-key-*');
    });

    it('should fail when pattern does not exist', () => {
      jest.spyOn(configUpdater, 'removeWhitelistPattern').mockReturnValue({
        success: false,
        error: 'Pattern not found in whitelist',
      });

      const exitCode = whitelistRemove('nonexistent-*');
      expect(exitCode).toBe(1);
    });
  });

  describe('whitelistList', () => {
    it('should list patterns successfully', () => {
      jest.spyOn(configUpdater, 'getWhitelistPatterns').mockReturnValue({
        patterns: ['test-key-*', 'EXAMPLE_*'],
      });

      const exitCode = whitelistList();
      expect(exitCode).toBe(0);
    });

    it('should handle empty whitelist', () => {
      jest.spyOn(configUpdater, 'getWhitelistPatterns').mockReturnValue({
        patterns: [],
      });

      const exitCode = whitelistList();
      expect(exitCode).toBe(0);
    });

    it('should handle undefined patterns array', () => {
      jest.spyOn(configUpdater, 'getWhitelistPatterns').mockReturnValue({});

      const exitCode = whitelistList();
      expect(exitCode).toBe(0);
    });

    it('should fail when config cannot be read', () => {
      jest.spyOn(configUpdater, 'getWhitelistPatterns').mockReturnValue({
        error: 'Failed to read config file',
      });

      const exitCode = whitelistList();
      expect(exitCode).toBe(1);
    });
  });

  describe('whitelistClear', () => {
    it('should require confirmation by default', () => {
      jest.spyOn(configUpdater, 'getWhitelistPatterns').mockReturnValue({
        patterns: ['test-key-*', 'EXAMPLE_*'],
      });

      const clearSpy = jest.spyOn(configUpdater, 'clearWhitelistPatterns');

      const exitCode = whitelistClear({});
      expect(exitCode).toBe(0);
      expect(clearSpy).not.toHaveBeenCalled(); // Should not clear without --yes
    });

    it('should clear patterns with --yes flag', () => {
      jest.spyOn(configUpdater, 'getWhitelistPatterns').mockReturnValue({
        patterns: ['test-key-*', 'EXAMPLE_*'],
      });

      jest.spyOn(configUpdater, 'clearWhitelistPatterns').mockReturnValue({
        success: true,
      });

      const exitCode = whitelistClear({ yes: true });
      expect(exitCode).toBe(0);
    });

    it('should handle already empty whitelist', () => {
      jest.spyOn(configUpdater, 'getWhitelistPatterns').mockReturnValue({
        patterns: [],
      });

      const exitCode = whitelistClear({ yes: true });
      expect(exitCode).toBe(0);
    });

    it('should fail when config cannot be read', () => {
      jest.spyOn(configUpdater, 'getWhitelistPatterns').mockReturnValue({
        error: 'Failed to read config file',
      });

      const exitCode = whitelistClear({ yes: true });
      expect(exitCode).toBe(1);
    });

    it('should fail when clear operation fails', () => {
      jest.spyOn(configUpdater, 'getWhitelistPatterns').mockReturnValue({
        patterns: ['test-key-*'],
      });

      jest.spyOn(configUpdater, 'clearWhitelistPatterns').mockReturnValue({
        success: false,
        error: 'Failed to write config file',
      });

      const exitCode = whitelistClear({ yes: true });
      expect(exitCode).toBe(1);
    });
  });

  describe('Edge cases', () => {
    it('should handle special characters in patterns', () => {
      jest.spyOn(configUpdater, 'addWhitelistPattern').mockReturnValue({
        success: true,
      });

      const exitCode = whitelistAdd('test-key-$%^&*');
      expect(exitCode).toBe(0);
    });

    it('should handle very long patterns', () => {
      jest.spyOn(configUpdater, 'addWhitelistPattern').mockReturnValue({
        success: true,
      });

      const longPattern = 'a'.repeat(1000);
      const exitCode = whitelistAdd(longPattern);
      expect(exitCode).toBe(0);
    });

    it('should handle unicode characters in patterns', () => {
      jest.spyOn(configUpdater, 'addWhitelistPattern').mockReturnValue({
        success: true,
      });

      const exitCode = whitelistAdd('test-😀-key');
      expect(exitCode).toBe(0);
    });
  });
});
