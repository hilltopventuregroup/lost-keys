/**
 * SendGrid secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * SendGrid API Key pattern
 * Format: SG.[a-zA-Z0-9_-]{22}.[a-zA-Z0-9_-]{43}
 */
export const sendgridApiKeyPattern: SecretPattern = {
  id: 'sendgrid-api-key',
  name: 'SendGrid API Key',
  category: PatternCategory.Communication,
  service: 'SendGrid',
  regex: /SG\.[a-zA-Z0-9_-]{22}\.[a-zA-Z0-9_-]{43}/g,
  confidence: 95,
  examples: ['SG.abcdefghijklmnopqrstuv.1234567890abcdefghijklmnopqrstuvwxyzABCDEF'],
  remediation: `Revoke this key in SendGrid Settings:
1. Go to Settings → API Keys
2. Find the exposed key and click "Delete"
3. Create a new API key with minimal required permissions
4. Update your application with the new key

Documentation: https://docs.sendgrid.com/ui/account-and-settings/api-keys`,
  references: ['https://docs.sendgrid.com/ui/account-and-settings/api-keys'],
};

export const sendgridPatterns: SecretPattern[] = [sendgridApiKeyPattern];
