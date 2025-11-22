/**
 * GitHub secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * GitHub Personal Access Token (Classic) pattern
 * Format: ghp_[a-zA-Z0-9]{36}
 */
export const githubPatClassicPattern: SecretPattern = {
  id: 'github-pat-classic',
  name: 'GitHub Personal Access Token (Classic)',
  category: PatternCategory.VCS,
  service: 'GitHub',
  regex: /ghp_[a-zA-Z0-9]{36}/g,
  confidence: 95,
  examples: ['ghp_1234567890abcdefghijklmnopqrstuvwxyz'],
  remediation: `Revoke this token immediately in GitHub:
1. Go to Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Find the exposed token and click "Delete"
3. Generate a new token with minimal required scopes
4. Update your application with the new token

Documentation: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens`,
  references: [
    'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens',
  ],
};

/**
 * GitHub Personal Access Token (Fine-grained) pattern
 * Format: github_pat_[a-zA-Z0-9_]{82}
 */
export const githubPatFineGrainedPattern: SecretPattern = {
  id: 'github-pat-fine-grained',
  name: 'GitHub Personal Access Token (Fine-grained)',
  category: PatternCategory.VCS,
  service: 'GitHub',
  regex: /github_pat_[a-zA-Z0-9_]{82}/g,
  confidence: 95,
  examples: ['github_pat_11A' + 'A'.repeat(79)], // 82 chars total after prefix
  remediation: `Revoke this token immediately in GitHub:
1. Go to Settings → Developer settings → Personal access tokens → Fine-grained tokens
2. Find the exposed token and click "Delete"
3. Generate a new token with minimal required permissions
4. Update your application with the new token

Documentation: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens`,
  references: [
    'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens',
  ],
};

export const githubPatterns: SecretPattern[] = [
  githubPatClassicPattern,
  githubPatFineGrainedPattern,
];
