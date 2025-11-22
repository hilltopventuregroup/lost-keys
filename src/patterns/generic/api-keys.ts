/**
 * Generic API key patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * Generic API Key pattern
 * Format: (api_key|apikey|access_token)["']?\s*[:=]\s*["']?[a-zA-Z0-9_-]{20,}
 */
export const genericApiKeyPattern: SecretPattern = {
  id: 'generic-api-key',
  name: 'Generic API Key',
  category: PatternCategory.Generic,
  service: 'Generic',
  regex: /(api[_-]?key|apikey|access[_-]?token)["']?\s*[:=]\s*["']?[a-zA-Z0-9_-]{20,}/gi,
  confidence: 70, // Lower confidence - generic pattern with more false positives
  examples: [
    'api_key = "abc123def456ghi789jkl012mno345pqr678"',
    'apiKey: "1234567890abcdefghijklmnopqrstuvwxyz"',
    'ACCESS_TOKEN="zyxwvutsrqponmlkjihgfedcba0123456789"',
  ],
  remediation: `Rotate this API key in the relevant service:
1. Identify which service this key belongs to (check nearby code comments)
2. Go to that service's API key management page
3. Revoke or delete the exposed key
4. Generate a new API key
5. Update your application with the new key

Note: This is a generic pattern. Verify the key is real before taking action.`,
  references: [],
};

export const genericPatterns: SecretPattern[] = [genericApiKeyPattern];
