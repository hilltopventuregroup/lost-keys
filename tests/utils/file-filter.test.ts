/**
 * Tests for file filtering utilities
 */

import {
  shouldSkipFile,
  getSkipReason,
  isInTestDirectory,
  isInDocsDirectory,
} from '../../src/utils/file-filter';

describe('shouldSkipFile', () => {
  describe('example files', () => {
    it('should skip .env.example files', () => {
      expect(shouldSkipFile('.env.example')).toBe(true);
      expect(shouldSkipFile('/path/to/.env.example')).toBe(true);
      expect(shouldSkipFile('config/.env.example')).toBe(true);
    });

    it('should skip *.example files', () => {
      expect(shouldSkipFile('config.example')).toBe(true);
      expect(shouldSkipFile('/path/to/config.json.example')).toBe(true);
    });
  });

  describe('sample files', () => {
    it('should skip *.sample files', () => {
      expect(shouldSkipFile('config.sample')).toBe(true);
      expect(shouldSkipFile('/path/to/settings.sample')).toBe(true);
    });

    it('should skip *.sample.* files', () => {
      expect(shouldSkipFile('config.sample.json')).toBe(true);
      expect(shouldSkipFile('/path/to/app.sample.yaml')).toBe(true);
    });

    it('should skip *-sample.* files', () => {
      expect(shouldSkipFile('config-sample.json')).toBe(true);
      expect(shouldSkipFile('/path/to/settings-sample.yml')).toBe(true);
    });

    it('should skip *_sample.* files', () => {
      expect(shouldSkipFile('config_sample.json')).toBe(true);
      expect(shouldSkipFile('/path/to/settings_sample.yml')).toBe(true);
    });
  });

  describe('template files', () => {
    it('should skip *.template files', () => {
      expect(shouldSkipFile('config.template')).toBe(true);
      expect(shouldSkipFile('/path/to/settings.template')).toBe(true);
    });

    it('should skip *.template.* files', () => {
      expect(shouldSkipFile('config.template.json')).toBe(true);
      expect(shouldSkipFile('/path/to/app.template.yaml')).toBe(true);
    });

    it('should skip *-template.* files', () => {
      expect(shouldSkipFile('config-template.json')).toBe(true);
      expect(shouldSkipFile('/path/to/settings-template.yml')).toBe(true);
    });

    it('should skip *_template.* files', () => {
      expect(shouldSkipFile('config_template.json')).toBe(true);
      expect(shouldSkipFile('/path/to/settings_template.yml')).toBe(true);
    });
  });

  describe('test files', () => {
    it('should skip *.test.* files', () => {
      expect(shouldSkipFile('app.test.ts')).toBe(true);
      expect(shouldSkipFile('/src/components/Button.test.tsx')).toBe(true);
      expect(shouldSkipFile('utils.test.js')).toBe(true);
    });

    it('should skip *.spec.* files', () => {
      expect(shouldSkipFile('app.spec.ts')).toBe(true);
      expect(shouldSkipFile('/src/components/Button.spec.tsx')).toBe(true);
      expect(shouldSkipFile('utils.spec.js')).toBe(true);
    });

    it('should skip *_test.* files', () => {
      expect(shouldSkipFile('app_test.ts')).toBe(true);
      expect(shouldSkipFile('/src/utils_test.go')).toBe(true);
    });

    it('should skip *-test.* files', () => {
      expect(shouldSkipFile('app-test.ts')).toBe(true);
      expect(shouldSkipFile('/src/utils-test.py')).toBe(true);
    });

    it('should skip *.test and *.spec extension files', () => {
      expect(shouldSkipFile('app.test')).toBe(true);
      expect(shouldSkipFile('app.spec')).toBe(true);
    });
  });

  describe('documentation directories', () => {
    it('should skip files in /docs/ directory', () => {
      expect(shouldSkipFile('/docs/config.json')).toBe(true);
      expect(shouldSkipFile('/project/docs/settings.yml')).toBe(true);
    });

    it('should skip files in /doc/ directory', () => {
      expect(shouldSkipFile('/doc/config.json')).toBe(true);
    });

    it('should skip files in /documentation/ directory', () => {
      expect(shouldSkipFile('/documentation/config.json')).toBe(true);
    });

    it('should skip files in /examples/ directory', () => {
      expect(shouldSkipFile('/examples/config.json')).toBe(true);
      expect(shouldSkipFile('/project/examples/settings.yml')).toBe(true);
    });

    it('should skip files in /example/ directory', () => {
      expect(shouldSkipFile('/example/config.json')).toBe(true);
    });
  });

  describe('test directories', () => {
    it('should skip files in /fixtures/ directory', () => {
      expect(shouldSkipFile('/fixtures/config.json')).toBe(true);
      expect(shouldSkipFile('/project/fixtures/data.yml')).toBe(true);
    });

    it('should skip files in /mocks/ directory', () => {
      expect(shouldSkipFile('/mocks/config.json')).toBe(true);
      expect(shouldSkipFile('/project/mocks/data.yml')).toBe(true);
    });

    it('should skip *.fixture.* files', () => {
      expect(shouldSkipFile('data.fixture.json')).toBe(true);
    });

    it('should skip *.mock.* files', () => {
      expect(shouldSkipFile('api.mock.js')).toBe(true);
    });
  });

  describe('real files should NOT be skipped', () => {
    it('should NOT skip regular config files', () => {
      expect(shouldSkipFile('.env')).toBe(false);
      expect(shouldSkipFile('config.json')).toBe(false);
      expect(shouldSkipFile('/path/to/settings.yml')).toBe(false);
    });

    it('should NOT skip source code files', () => {
      expect(shouldSkipFile('src/index.ts')).toBe(false);
      expect(shouldSkipFile('/app/components/Button.tsx')).toBe(false);
    });

    it('should NOT skip files with "test" in the name (but not test files)', () => {
      expect(shouldSkipFile('test-utils.ts')).toBe(false);
      expect(shouldSkipFile('testing.ts')).toBe(false);
      expect(shouldSkipFile('latest.ts')).toBe(false);
    });
  });
});

describe('getSkipReason', () => {
  it('should return reason for .env.example', () => {
    const reason = getSkipReason('.env.example');
    expect(reason).toContain('Example environment file');
  });

  it('should return reason for .example files', () => {
    const reason = getSkipReason('config.example');
    expect(reason).toContain('Example file');
  });

  it('should return reason for .sample files', () => {
    const reason = getSkipReason('config.sample');
    expect(reason).toContain('Sample file');
  });

  it('should return reason for .template files', () => {
    const reason = getSkipReason('config.template');
    expect(reason).toContain('Template file');
  });

  it('should return reason for test files', () => {
    const reason = getSkipReason('app.test.ts');
    expect(reason).toContain('Test file');
  });

  it('should return reason for example directory', () => {
    const reason = getSkipReason('/examples/config.json');
    expect(reason).toContain('Example directory');
  });

  it('should return reason for docs directory', () => {
    const reason = getSkipReason('/docs/config.json');
    expect(reason).toContain('Documentation directory');
  });

  it('should return reason for fixtures directory', () => {
    const reason = getSkipReason('/fixtures/data.json');
    expect(reason).toContain('fixture');
  });

  it('should return null for normal files', () => {
    const reason = getSkipReason('src/index.ts');
    expect(reason).toBeNull();
  });
});

describe('isInTestDirectory', () => {
  it('should detect /test/ directory', () => {
    expect(isInTestDirectory('/test/app.ts')).toBe(true);
    expect(isInTestDirectory('/project/test/utils.js')).toBe(true);
  });

  it('should detect /tests/ directory', () => {
    expect(isInTestDirectory('/tests/app.ts')).toBe(true);
    expect(isInTestDirectory('/project/tests/utils.js')).toBe(true);
  });

  it('should detect /__tests__/ directory', () => {
    expect(isInTestDirectory('/__tests__/app.ts')).toBe(true);
    expect(isInTestDirectory('/project/__tests__/utils.js')).toBe(true);
  });

  it('should detect /spec/ directory', () => {
    expect(isInTestDirectory('/spec/app.ts')).toBe(true);
    expect(isInTestDirectory('/project/spec/utils.js')).toBe(true);
  });

  it('should NOT detect non-test directories', () => {
    expect(isInTestDirectory('/src/app.ts')).toBe(false);
    expect(isInTestDirectory('/lib/utils.js')).toBe(false);
  });
});

describe('isInDocsDirectory', () => {
  it('should detect /docs/ directory', () => {
    expect(isInDocsDirectory('/docs/guide.md')).toBe(true);
    expect(isInDocsDirectory('/project/docs/api.md')).toBe(true);
  });

  it('should detect /doc/ directory', () => {
    expect(isInDocsDirectory('/doc/guide.md')).toBe(true);
  });

  it('should detect /documentation/ directory', () => {
    expect(isInDocsDirectory('/documentation/guide.md')).toBe(true);
  });

  it('should NOT detect non-docs directories', () => {
    expect(isInDocsDirectory('/src/app.ts')).toBe(false);
    expect(isInDocsDirectory('/lib/utils.js')).toBe(false);
  });
});
