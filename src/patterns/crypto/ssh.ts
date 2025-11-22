/**
 * SSH private key patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * SSH Private Key pattern
 * Format: -----BEGIN (RSA|OPENSSH|DSA|EC) PRIVATE KEY-----
 */
export const sshPrivateKeyPattern: SecretPattern = {
  id: 'ssh-private-key',
  name: 'SSH Private Key',
  category: PatternCategory.Crypto,
  service: 'SSH',
  regex: /-----BEGIN (RSA|OPENSSH|DSA|EC|ENCRYPTED) PRIVATE KEY-----/g,
  confidence: 98, // Very high confidence
  examples: [
    '-----BEGIN RSA PRIVATE KEY-----',
    '-----BEGIN OPENSSH PRIVATE KEY-----',
    '-----BEGIN EC PRIVATE KEY-----',
  ],
  remediation: `URGENT: Generate new SSH keypair and remove old key from all servers:
1. Generate a new SSH keypair: ssh-keygen -t ed25519 -C "your_email@example.com"
2. Add the new public key to all servers (authorized_keys)
3. Remove the old public key from all servers
4. Update any services using this key (GitHub, GitLab, servers, etc.)
5. Review server access logs for unauthorized access

CRITICAL: SSH private keys should NEVER be committed to version control.

Documentation: https://docs.github.com/en/authentication/connecting-to-github-with-ssh/generating-a-new-ssh-key-and-adding-it-to-the-ssh-agent`,
  references: [
    'https://docs.github.com/en/authentication/connecting-to-github-with-ssh/generating-a-new-ssh-key-and-adding-it-to-the-ssh-agent',
  ],
};

export const sshPatterns: SecretPattern[] = [sshPrivateKeyPattern];
