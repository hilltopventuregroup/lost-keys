/**
 * Google Cloud Platform secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * GCP API Key pattern
 * Format: AIza[a-zA-Z0-9_-]{35}
 */
export const gcpApiKeyPattern: SecretPattern = {
  id: 'gcp-api-key',
  name: 'Google Cloud Platform API Key',
  category: PatternCategory.Cloud,
  service: 'GCP',
  regex: /AIza[a-zA-Z0-9_-]{35}/g,
  confidence: 90,
  examples: ['AIzaSyD1234567890abcdefghijklmnopqr'],
  remediation: `Regenerate this key in GCP Console:
1. Go to APIs & Services → Credentials
2. Find the exposed API key
3. Click "Delete" or "Regenerate"
4. Update your application with the new key

Documentation: https://cloud.google.com/docs/authentication/api-keys`,
  references: ['https://cloud.google.com/docs/authentication/api-keys'],
};

export const gcpPatterns: SecretPattern[] = [gcpApiKeyPattern];
