/**
 * Bearer token patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * Bearer Token pattern
 * Format: Bearer [a-zA-Z0-9_\-\.=]{20,}
 */
export const bearerTokenPattern: SecretPattern = {
  id: 'bearer-token',
  name: 'Bearer Token',
  category: PatternCategory.Auth,
  service: 'Bearer',
  regex: /Bearer\s+[a-zA-Z0-9_\-.=]{20,}/g,
  confidence: 70, // Lower confidence as Bearer tokens appear in API docs
  examples: [
    'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U',
    'Bearer 1234567890abcdefghijklmnopqrstuvwxyz',
  ],
  remediation: `Invalidate this token in your auth system:
1. Add the token to a blacklist/deny list
2. Issue a new token to the user
3. Review token expiration policies
4. Consider whether this token appeared in documentation or logs

Note: Bearer tokens often appear in API documentation examples.

Documentation: https://developer.mozilla.org/en-US/docs/Web/HTTP/Authentication`,
  references: ['https://developer.mozilla.org/en-US/docs/Web/HTTP/Authentication'],
};

export const bearerPatterns: SecretPattern[] = [bearerTokenPattern];
