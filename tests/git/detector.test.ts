/**
 * Unit tests for git/detector.ts
 */

import { detectHookManager, isGitRepository, getGitDirectory, detectGitEnvironment } from '../../src/git/detector';
import * as fileUtils from '../../src/utils/file-utils';
import { simpleGit } from 'simple-git';

// Mock dependencies
jest.mock('simple-git');
jest.mock('../../src/utils/file-utils');

const mockedSimpleGit = simpleGit as jest.MockedFunction<typeof simpleGit>;
const mockedFileUtils = fileUtils as jest.Mocked<typeof fileUtils>;

describe('detectHookManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should detect Husky when .husky directory exists', () => {
    mockedFileUtils.directoryExists.mockImplementation((path) => path === '.husky');

    const result = detectHookManager();

    expect(result).toBe('husky');
    expect(mockedFileUtils.directoryExists).toHaveBeenCalledWith('.husky');
  });

  it('should detect simple-git-hooks from package.json', () => {
    mockedFileUtils.directoryExists.mockReturnValue(false);
    mockedFileUtils.fileExists.mockImplementation((path) => path === 'package.json');
    mockedFileUtils.readFile.mockReturnValue(
      JSON.stringify({
        name: 'test',
        'simple-git-hooks': {
          'pre-commit': 'npm test',
        },
      }),
    );

    const result = detectHookManager();

    expect(result).toBe('simple-git-hooks');
  });

  it('should detect native git hooks when .git/hooks exists', () => {
    mockedFileUtils.directoryExists.mockImplementation((path) => path === '.git/hooks');
    mockedFileUtils.fileExists.mockReturnValue(false);

    const result = detectHookManager();

    expect(result).toBe('native');
  });

  it('should return none when no hook manager detected', () => {
    mockedFileUtils.directoryExists.mockReturnValue(false);
    mockedFileUtils.fileExists.mockReturnValue(false);

    const result = detectHookManager();

    expect(result).toBe('none');
  });

  it('should prioritize Husky over simple-git-hooks', () => {
    mockedFileUtils.directoryExists.mockImplementation((path) => path === '.husky');
    mockedFileUtils.fileExists.mockImplementation((path) => path === 'package.json');
    mockedFileUtils.readFile.mockReturnValue(
      JSON.stringify({
        'simple-git-hooks': {},
      }),
    );

    const result = detectHookManager();

    expect(result).toBe('husky');
  });

  it('should handle invalid JSON in package.json', () => {
    mockedFileUtils.directoryExists.mockReturnValue(false);
    mockedFileUtils.fileExists.mockImplementation((path) => path === 'package.json');
    mockedFileUtils.readFile.mockReturnValue('{ invalid json }');

    const result = detectHookManager();

    // Should fall through to check for .git/hooks
    expect(result).not.toBe('simple-git-hooks');
  });

  it('should handle missing simple-git-hooks key in package.json', () => {
    mockedFileUtils.directoryExists.mockReturnValue(false);
    mockedFileUtils.fileExists.mockImplementation((path) => path === 'package.json');
    mockedFileUtils.readFile.mockReturnValue(
      JSON.stringify({
        name: 'test',
        version: '1.0.0',
      }),
    );

    const result = detectHookManager();

    expect(result).not.toBe('simple-git-hooks');
  });
});

describe('isGitRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return true when in git repository', async () => {
    const mockGit = {
      checkIsRepo: jest.fn().mockResolvedValue(true),
    };
    mockedSimpleGit.mockReturnValue(mockGit as any);

    const result = await isGitRepository();

    expect(result).toBe(true);
    expect(mockGit.checkIsRepo).toHaveBeenCalled();
  });

  it('should return false when not in git repository', async () => {
    const mockGit = {
      checkIsRepo: jest.fn().mockResolvedValue(false),
    };
    mockedSimpleGit.mockReturnValue(mockGit as any);

    const result = await isGitRepository();

    expect(result).toBe(false);
  });

  it('should return false when git command throws error', async () => {
    const mockGit = {
      checkIsRepo: jest.fn().mockRejectedValue(new Error('Not a git repository')),
    };
    mockedSimpleGit.mockReturnValue(mockGit as any);

    const result = await isGitRepository();

    expect(result).toBe(false);
  });
});

describe('getGitDirectory', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return git directory path', async () => {
    const mockGit = {
      revparse: jest.fn().mockResolvedValue('.git\n'),
    };
    mockedSimpleGit.mockReturnValue(mockGit as any);

    const result = await getGitDirectory();

    expect(result).toBe('.git');
    expect(mockGit.revparse).toHaveBeenCalledWith(['--git-dir']);
  });

  it('should trim whitespace from git directory path', async () => {
    const mockGit = {
      revparse: jest.fn().mockResolvedValue('  /path/to/.git  \n'),
    };
    mockedSimpleGit.mockReturnValue(mockGit as any);

    const result = await getGitDirectory();

    expect(result).toBe('/path/to/.git');
  });

  it('should return null when git command fails', async () => {
    const mockGit = {
      revparse: jest.fn().mockRejectedValue(new Error('Not a git repository')),
    };
    mockedSimpleGit.mockReturnValue(mockGit as any);

    const result = await getGitDirectory();

    expect(result).toBe(null);
  });
});

describe('detectGitEnvironment', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should detect full git environment with Husky', async () => {
    const mockGit = {
      checkIsRepo: jest.fn().mockResolvedValue(true),
      revparse: jest.fn().mockResolvedValue('.git'),
    };
    mockedSimpleGit.mockReturnValue(mockGit as any);
    mockedFileUtils.directoryExists.mockImplementation((path) => path === '.husky');

    const result = await detectGitEnvironment();

    expect(result.isGitRepo).toBe(true);
    expect(result.gitDir).toBe('.git');
    expect(result.hookManager).toBe('husky');
  });

  it('should detect git environment with native hooks', async () => {
    const mockGit = {
      checkIsRepo: jest.fn().mockResolvedValue(true),
      revparse: jest.fn().mockResolvedValue('/project/.git'),
    };
    mockedSimpleGit.mockReturnValue(mockGit as any);
    mockedFileUtils.directoryExists.mockImplementation((path) => path === '.git/hooks');
    mockedFileUtils.fileExists.mockReturnValue(false);

    const result = await detectGitEnvironment();

    expect(result.isGitRepo).toBe(true);
    expect(result.gitDir).toBe('/project/.git');
    expect(result.hookManager).toBe('native');
  });

  it('should return none hook manager when not in git repo', async () => {
    const mockGit = {
      checkIsRepo: jest.fn().mockResolvedValue(false),
    };
    mockedSimpleGit.mockReturnValue(mockGit as any);

    const result = await detectGitEnvironment();

    expect(result.isGitRepo).toBe(false);
    expect(result.gitDir).toBe(null);
    expect(result.hookManager).toBe('none');
  });

  it('should handle error when getting git directory', async () => {
    const mockGit = {
      checkIsRepo: jest.fn().mockResolvedValue(true),
      revparse: jest.fn().mockRejectedValue(new Error('Git error')),
    };
    mockedSimpleGit.mockReturnValue(mockGit as any);
    mockedFileUtils.directoryExists.mockReturnValue(false);

    const result = await detectGitEnvironment();

    expect(result.isGitRepo).toBe(true);
    expect(result.gitDir).toBe(null);
  });
});
