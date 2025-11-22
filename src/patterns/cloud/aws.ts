/**
 * AWS secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * AWS Access Key pattern
 * Format: AKIA[0-9A-Z]{16}
 */
export const awsAccessKeyPattern: SecretPattern = {
  id: 'aws-access-key',
  name: 'AWS Access Key',
  category: PatternCategory.Cloud,
  service: 'AWS IAM',
  regex: /AKIA[0-9A-Z]{16}/g,
  confidence: 95,
  examples: ['AKIAIOSFODNN7EXAMPLE', 'AKIAJG73EXAMPLE12345'],
  remediation: `Rotate this key immediately in AWS IAM Console:
1. Go to IAM → Users → [User] → Security Credentials
2. Click "Make inactive" for the exposed key
3. Create a new key and update your application
4. Delete the old key after confirming the new key works

Documentation: https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_access-keys.html`,
  references: ['https://docs.aws.amazon.com/general/latest/gr/aws-access-keys-best-practices.html'],
};

/**
 * AWS Secret Access Key pattern
 * Format: Variable assignment with 40-character base64-like string
 */
export const awsSecretKeyPattern: SecretPattern = {
  id: 'aws-secret-key',
  name: 'AWS Secret Access Key',
  category: PatternCategory.Cloud,
  service: 'AWS IAM',
  regex: /aws[_-]?secret[_-]?access[_-]?key["']?\s*[:=]\s*["']?([a-zA-Z0-9/+=]{40})["']?/gi,
  confidence: 90,
  examples: [
    'aws_secret_access_key = wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    'AWS_SECRET_ACCESS_KEY="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"',
  ],
  remediation: 'Same as AWS Access Key (rotate in IAM Console)',
  references: ['https://docs.aws.amazon.com/general/latest/gr/aws-access-keys-best-practices.html'],
};

export const awsPatterns: SecretPattern[] = [awsAccessKeyPattern, awsSecretKeyPattern];
