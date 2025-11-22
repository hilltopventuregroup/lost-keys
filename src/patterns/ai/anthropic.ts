/**
 * Anthropic secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * Anthropic API Key pattern
 * Format: sk-ant-[a-zA-Z0-9-_]{95}
 */
export const anthropicApiKeyPattern: SecretPattern = {
  id: 'anthropic-api-key',
  name: 'Anthropic API Key',
  category: PatternCategory.AI,
  service: 'Anthropic',
  regex: /sk-ant-[a-zA-Z0-9-_]{95}/g,
  confidence: 95,
  examples: ['sk-ant-api03-' + 'A'.repeat(88)], // 95 chars after sk-ant-
  remediation: `Revoke this key in Anthropic Console:
1. Go to console.anthropic.com/settings/keys
2. Find the exposed key and click "Delete"
3. Create a new API key
4. Update your application with the new key
5. Monitor usage for any unauthorized requests

Documentation: https://docs.anthropic.com/claude/reference/getting-started-with-the-api`,
  references: ['https://docs.anthropic.com/claude/reference/getting-started-with-the-api'],
};

export const anthropicPatterns: SecretPattern[] = [anthropicApiKeyPattern];
