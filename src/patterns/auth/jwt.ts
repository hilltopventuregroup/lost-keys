/**
 * JWT token patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * JWT Token pattern
 * Format: eyJ[a-zA-Z0-9_-]+.eyJ[a-zA-Z0-9_-]+.[a-zA-Z0-9_-]+
 */
export const jwtTokenPattern: SecretPattern = {
  id: 'jwt-token',
  name: 'JWT Token',
  category: PatternCategory.Auth,
  service: 'JWT',
  regex: /eyJ[a-zA-Z0-9_-]+\.eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g,
  confidence: 75, // Lower confidence as JWTs appear in tests/docs
  examples: [
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
  ],
  remediation: `Invalidate this token in your auth system:
1. Add the token to a blacklist/deny list
2. Issue a new token to the user
3. Consider rotating your JWT signing secret if the token is still valid
4. Review token expiration policies

Note: JWTs often appear in tests and documentation. Verify this is a real production token before taking action.

Documentation: https://jwt.io/introduction`,
  references: ['https://jwt.io/introduction'],
};

export const jwtPatterns: SecretPattern[] = [jwtTokenPattern];
