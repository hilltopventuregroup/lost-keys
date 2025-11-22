/**
 * OpenAI secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * OpenAI API Key pattern
 * Format: sk-[a-zA-Z0-9]{48}
 */
export const openaiApiKeyPattern: SecretPattern = {
  id: 'openai-api-key',
  name: 'OpenAI API Key',
  category: PatternCategory.AI,
  service: 'OpenAI',
  regex: /sk-[a-zA-Z0-9]{48}/g,
  confidence: 95,
  examples: ['sk-1234567890abcdefghijklmnopqrstuvwxyzABCDEFGHIJKL'],
  remediation: `Revoke this key in OpenAI Account:
1. Go to platform.openai.com/account/api-keys
2. Find the exposed key and click "Delete"
3. Create a new API key
4. Update your application with the new key
5. Monitor usage for any unauthorized requests

Documentation: https://platform.openai.com/docs/api-reference/authentication`,
  references: ['https://platform.openai.com/docs/api-reference/authentication'],
};

export const openaiPatterns: SecretPattern[] = [openaiApiKeyPattern];
