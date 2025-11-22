/**
 * OAuth secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * OAuth Client Secret pattern
 * Format: (client_secret|oauth_secret)["']?\s*[:=]\s*["']?[a-zA-Z0-9_-]{20,}
 */
export const oauthClientSecretPattern: SecretPattern = {
  id: 'oauth-client-secret',
  name: 'OAuth Client Secret',
  category: PatternCategory.Auth,
  service: 'OAuth',
  regex: /(client[_-]?secret|oauth[_-]?secret)["']?\s*[:=]\s*["']?[a-zA-Z0-9_-]{20,}/gi,
  confidence: 80,
  examples: [
    'client_secret = "abcdefghijklmnopqrstuvwxyz123456"',
    'oauth_secret: "1234567890abcdefghijklmnopqrstuv"',
  ],
  remediation: `Regenerate OAuth credentials in your OAuth provider:
1. Go to your OAuth provider's application settings
2. Regenerate the client secret
3. Update your application with the new secret
4. Revoke any active sessions using the old secret

Documentation varies by provider (Google, Auth0, Okta, etc.)`,
  references: ['https://oauth.net/2/'],
};

export const oauthPatterns: SecretPattern[] = [oauthClientSecretPattern];
