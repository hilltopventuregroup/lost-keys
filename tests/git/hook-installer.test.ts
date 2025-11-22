/**
 * Unit tests for git/hook-installer.ts
 */

import * as path from 'path';
import { installPreCommitHook } from '../../src/git/hook-installer';
import { HookManager } from '../../src/git/detector';
import * as fileUtils from '../../src/utils/file-utils';

// Mock dependencies
jest.mock('../../src/utils/file-utils');
jest.mock('../../src/utils/logger');

const mockedFileUtils = fileUtils as jest.Mocked<typeof fileUtils>;

describe('installPreCommitHook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Husky hook installation', () => {
    it('should install new Husky hook when none exists', () => {
      const hookManager: HookManager = 'husky';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(false);
      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.writeFile.mockReturnValue(true);
      mockedFileUtils.makeExecutable.mockReturnValue(true);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      expect(result.hookPath).toBe('.husky/pre-commit');
      expect(result.alreadyInstalled).toBeUndefined();
      expect(mockedFileUtils.ensureDirectory).toHaveBeenCalledWith('.husky');
      expect(mockedFileUtils.writeFile).toHaveBeenCalled();
      expect(mockedFileUtils.makeExecutable).toHaveBeenCalledWith('.husky/pre-commit');
    });

    it('should detect already installed hook in Husky', () => {
      const hookManager: HookManager = 'husky';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue(
        '#!/bin/sh\n# Lost Keys - Pre-commit secret scanner\nnpx lost-keys scan',
      );

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      expect(result.alreadyInstalled).toBe(true);
      expect(mockedFileUtils.writeFile).not.toHaveBeenCalled();
    });

    it('should append to existing Husky hook without Lost Keys', () => {
      const hookManager: HookManager = 'husky';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue('#!/bin/sh\nnpm test');
      mockedFileUtils.writeFile.mockReturnValue(true);
      mockedFileUtils.makeExecutable.mockReturnValue(true);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      expect(result.alreadyInstalled).toBeUndefined();
      expect(mockedFileUtils.writeFile).toHaveBeenCalled();
      const writeCall = mockedFileUtils.writeFile.mock.calls[0];
      expect(writeCall[1]).toContain('npm test');
      expect(writeCall[1]).toContain('lost-keys');
    });

    it('should fail when cannot create .husky directory', () => {
      const hookManager: HookManager = 'husky';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(false);
      mockedFileUtils.ensureDirectory.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to create .husky directory');
    });

    it('should fail when cannot write Husky hook file', () => {
      const hookManager: HookManager = 'husky';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(false);
      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.writeFile.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to create Husky pre-commit hook');
    });

    it('should fail when cannot update existing Husky hook', () => {
      const hookManager: HookManager = 'husky';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue('#!/bin/sh\nnpm test');
      mockedFileUtils.writeFile.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to update Husky pre-commit hook');
    });

    it('should handle makeExecutable failure gracefully for new hook', () => {
      const hookManager: HookManager = 'husky';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(false);
      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.writeFile.mockReturnValue(true);
      mockedFileUtils.makeExecutable.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      expect(result.hookPath).toBe('.husky/pre-commit');
    });

    it('should handle makeExecutable failure gracefully for updated hook', () => {
      const hookManager: HookManager = 'husky';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue('#!/bin/sh\nnpm test');
      mockedFileUtils.writeFile.mockReturnValue(true);
      mockedFileUtils.makeExecutable.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
    });
  });

  describe('simple-git-hooks installation', () => {
    it('should install hook in package.json for simple-git-hooks', () => {
      const hookManager: HookManager = 'simple-git-hooks';
      const gitDir = '/test/.git';
      const packageJson = JSON.stringify({
        name: 'test',
        version: '1.0.0',
      });

      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue(packageJson);
      mockedFileUtils.writeFile.mockReturnValue(true);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      expect(result.hookPath).toBe('package.json');
      expect(mockedFileUtils.writeFile).toHaveBeenCalled();
      const writeCall = mockedFileUtils.writeFile.mock.calls[0];
      const updatedPackageJson = JSON.parse(writeCall[1] as string);
      expect(updatedPackageJson['simple-git-hooks']).toBeDefined();
      expect(updatedPackageJson['simple-git-hooks']['pre-commit']).toContain('lost-keys');
    });

    it('should detect already installed simple-git-hooks configuration', () => {
      const hookManager: HookManager = 'simple-git-hooks';
      const gitDir = '/test/.git';
      const packageJson = JSON.stringify({
        name: 'test',
        'simple-git-hooks': {
          'pre-commit': 'npx lost-keys scan --staged --block',
        },
      });

      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue(packageJson);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      expect(result.alreadyInstalled).toBe(true);
      expect(mockedFileUtils.writeFile).not.toHaveBeenCalled();
    });

    it('should append to existing simple-git-hooks pre-commit command', () => {
      const hookManager: HookManager = 'simple-git-hooks';
      const gitDir = '/test/.git';
      const packageJson = JSON.stringify({
        name: 'test',
        'simple-git-hooks': {
          'pre-commit': 'npm test',
        },
      });

      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue(packageJson);
      mockedFileUtils.writeFile.mockReturnValue(true);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      const writeCall = mockedFileUtils.writeFile.mock.calls[0];
      const updatedPackageJson = JSON.parse(writeCall[1] as string);
      expect(updatedPackageJson['simple-git-hooks']['pre-commit']).toContain('npm test');
      expect(updatedPackageJson['simple-git-hooks']['pre-commit']).toContain('lost-keys');
      expect(updatedPackageJson['simple-git-hooks']['pre-commit']).toContain('&&');
    });

    it('should fail when package.json does not exist', () => {
      const hookManager: HookManager = 'simple-git-hooks';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('package.json not found');
    });

    it('should fail when cannot read package.json', () => {
      const hookManager: HookManager = 'simple-git-hooks';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue(null);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to read package.json');
    });

    it('should fail when package.json has invalid JSON', () => {
      const hookManager: HookManager = 'simple-git-hooks';
      const gitDir = '/test/.git';

      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue('{ invalid json }');

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to parse or update package.json');
    });

    it('should fail when cannot write to package.json', () => {
      const hookManager: HookManager = 'simple-git-hooks';
      const gitDir = '/test/.git';
      const packageJson = JSON.stringify({
        name: 'test',
      });

      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue(packageJson);
      mockedFileUtils.writeFile.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to update package.json');
    });
  });

  describe('Native git hook installation', () => {
    it('should install native git hook', () => {
      const hookManager: HookManager = 'native';
      const gitDir = '/test/.git';

      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.fileExists.mockReturnValue(false);
      mockedFileUtils.writeFile.mockReturnValue(true);
      mockedFileUtils.makeExecutable.mockReturnValue(true);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      expect(result.hookPath).toBe(path.join(gitDir, 'hooks', 'pre-commit'));
      expect(mockedFileUtils.ensureDirectory).toHaveBeenCalledWith(path.join(gitDir, 'hooks'));
      expect(mockedFileUtils.makeExecutable).toHaveBeenCalled();
    });

    it('should handle "none" hook manager as native', () => {
      const hookManager: HookManager = 'none';
      const gitDir = '/test/.git';

      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.fileExists.mockReturnValue(false);
      mockedFileUtils.writeFile.mockReturnValue(true);
      mockedFileUtils.makeExecutable.mockReturnValue(true);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      expect(result.hookPath).toBe(path.join(gitDir, 'hooks', 'pre-commit'));
    });

    it('should detect already installed native hook', () => {
      const hookManager: HookManager = 'native';
      const gitDir = '/test/.git';

      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue(
        '#!/bin/sh\n# Lost Keys - Pre-commit secret scanner\nnpx lost-keys scan',
      );

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      expect(result.alreadyInstalled).toBe(true);
      expect(mockedFileUtils.writeFile).not.toHaveBeenCalled();
    });

    it('should append to existing native hook', () => {
      const hookManager: HookManager = 'native';
      const gitDir = '/test/.git';

      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue('#!/bin/sh\nnpm test');
      mockedFileUtils.appendFile.mockReturnValue(true);
      mockedFileUtils.makeExecutable.mockReturnValue(true);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(true);
      expect(mockedFileUtils.appendFile).toHaveBeenCalled();
      const appendCall = mockedFileUtils.appendFile.mock.calls[0];
      expect(appendCall[1]).toContain('lost-keys');
    });

    it('should fail when cannot create hooks directory', () => {
      const hookManager: HookManager = 'native';
      const gitDir = '/test/.git';

      mockedFileUtils.ensureDirectory.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to create hooks directory');
    });

    it('should fail when cannot write native hook file', () => {
      const hookManager: HookManager = 'native';
      const gitDir = '/test/.git';

      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.fileExists.mockReturnValue(false);
      mockedFileUtils.writeFile.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to create pre-commit hook');
    });

    it('should fail when cannot make native hook executable for new hook', () => {
      const hookManager: HookManager = 'native';
      const gitDir = '/test/.git';

      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.fileExists.mockReturnValue(false);
      mockedFileUtils.writeFile.mockReturnValue(true);
      mockedFileUtils.makeExecutable.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to make hook executable');
    });

    it('should fail when cannot append to existing native hook', () => {
      const hookManager: HookManager = 'native';
      const gitDir = '/test/.git';

      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue('#!/bin/sh\nnpm test');
      mockedFileUtils.appendFile.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to update pre-commit hook');
    });

    it('should fail when cannot make updated native hook executable', () => {
      const hookManager: HookManager = 'native';
      const gitDir = '/test/.git';

      mockedFileUtils.ensureDirectory.mockReturnValue(true);
      mockedFileUtils.fileExists.mockReturnValue(true);
      mockedFileUtils.readFile.mockReturnValue('#!/bin/sh\nnpm test');
      mockedFileUtils.appendFile.mockReturnValue(true);
      mockedFileUtils.makeExecutable.mockReturnValue(false);

      const result = installPreCommitHook(hookManager, gitDir);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to make hook executable');
    });
  });
});
