/**
 * Tests for GitHub patterns
 */

import { matchPatterns } from '../../../src/detection/matcher';
import {
  githubPatClassicPattern,
  githubPatFineGrainedPattern,
} from '../../../src/patterns/vcs/github';

describe('GitHub PAT Classic Pattern', () => {
  it('should detect valid GitHub PAT classic', () => {
    const content = 'const token = "ghp_1234567890abcdefghijklmnopqrstuvwxyz";';
    const results = matchPatterns(content, [githubPatClassicPattern]);

    expect(results).toHaveLength(1);
    expect(results[0].pattern?.name).toBe('GitHub Personal Access Token (Classic)');
    expect(results[0].confidence).toBe(95);
  });

  it('should not detect incorrect prefix', () => {
    const content = 'const token = "gho_1234567890abcdefghijklmnopqrstuvwxyz";';
    const results = matchPatterns(content, [githubPatClassicPattern]);

    expect(results).toHaveLength(0);
  });

  it('should not detect too short token', () => {
    const content = 'const token = "ghp_123";';
    const results = matchPatterns(content, [githubPatClassicPattern]);

    expect(results).toHaveLength(0);
  });
});

describe('GitHub PAT Fine-grained Pattern', () => {
  it('should detect valid GitHub PAT fine-grained', () => {
    const token = 'github_pat_11A' + 'A'.repeat(79); // 82 chars after prefix
    const content = `const token = "${token}";`;
    const results = matchPatterns(content, [githubPatFineGrainedPattern]);

    expect(results).toHaveLength(1);
    expect(results[0].pattern?.name).toBe('GitHub Personal Access Token (Fine-grained)');
    expect(results[0].confidence).toBe(95);
  });

  it('should not detect with wrong prefix', () => {
    const token = 'github_xxx_11A' + 'A'.repeat(79);
    const content = `const token = "${token}";`;
    const results = matchPatterns(content, [githubPatFineGrainedPattern]);

    expect(results).toHaveLength(0);
  });
});
