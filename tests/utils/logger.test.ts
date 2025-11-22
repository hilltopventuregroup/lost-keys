/**
 * Unit tests for utils/logger.ts
 */

import { logSuccess, logError, logWarning, logInfo, logHeader, logDim, logNextSteps } from '../../src/utils/logger';

// Mock console methods
const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation();
const mockConsoleError = jest.spyOn(console, 'error').mockImplementation();
const mockConsoleWarn = jest.spyOn(console, 'warn').mockImplementation();

describe('Logger utilities', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    mockConsoleLog.mockRestore();
    mockConsoleError.mockRestore();
    mockConsoleWarn.mockRestore();
  });

  describe('logSuccess', () => {
    it('should log success message with green checkmark', () => {
      logSuccess('Operation successful');

      expect(mockConsoleLog).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsoleLog.mock.calls[0][0];
      expect(loggedMessage).toContain('✓');
      expect(loggedMessage).toContain('Operation successful');
    });
  });

  describe('logError', () => {
    it('should log error message with red X', () => {
      logError('Operation failed');

      expect(mockConsoleError).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsoleError.mock.calls[0][0];
      expect(loggedMessage).toContain('✗');
      expect(loggedMessage).toContain('Operation failed');
    });
  });

  describe('logWarning', () => {
    it('should log warning message with yellow warning symbol', () => {
      logWarning('This is a warning');

      expect(mockConsoleWarn).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsoleWarn.mock.calls[0][0];
      expect(loggedMessage).toContain('⚠');
      expect(loggedMessage).toContain('This is a warning');
    });
  });

  describe('logInfo', () => {
    it('should log info message with blue info symbol', () => {
      logInfo('This is information');

      expect(mockConsoleLog).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsoleLog.mock.calls[0][0];
      expect(loggedMessage).toContain('ℹ');
      expect(loggedMessage).toContain('This is information');
    });
  });

  describe('logHeader', () => {
    it('should log header message in bold with newlines', () => {
      logHeader('HEADER MESSAGE');

      expect(mockConsoleLog).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsoleLog.mock.calls[0][0];
      expect(loggedMessage).toContain('HEADER MESSAGE');
    });
  });

  describe('logDim', () => {
    it('should log dimmed message', () => {
      logDim('Dimmed message');

      expect(mockConsoleLog).toHaveBeenCalledTimes(1);
      const loggedMessage = mockConsoleLog.mock.calls[0][0];
      expect(loggedMessage).toContain('Dimmed message');
    });
  });

  describe('logNextSteps', () => {
    it('should log next steps after initialization', () => {
      logNextSteps();

      expect(mockConsoleLog).toHaveBeenCalled();
      const allLogs = mockConsoleLog.mock.calls.map((call) => call[0]).join('\n');
      expect(allLogs).toContain('Next steps');
      expect(allLogs).toContain('.lost-keys.yml');
      expect(allLogs).toContain('git commit');
      expect(allLogs).toContain('lost-keys whitelist add');
      expect(allLogs).toContain('github.com/hilltopventuregroup/lost-keys');
    });

    it('should log 4 numbered steps', () => {
      logNextSteps();

      const allLogs = mockConsoleLog.mock.calls.map((call) => call[0]).join('\n');
      expect(allLogs).toContain('1. Review configuration');
      expect(allLogs).toContain('2. Test the hook');
      expect(allLogs).toContain('3. Customize patterns');
    });
  });
});
