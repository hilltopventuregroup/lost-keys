/**
 * Stripe secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * Stripe Secret Key pattern
 * Format: sk_(live|test)_[a-zA-Z0-9]{24,}
 */
export const stripeSecretKeyPattern: SecretPattern = {
  id: 'stripe-secret-key',
  name: 'Stripe Secret Key',
  category: PatternCategory.Payment,
  service: 'Stripe',
  regex: /sk_(live|test)_[a-zA-Z0-9]{24,}/g,
  confidence: 95,
  examples: ['sk_live_EXAMPLE_NOT_REAL_1234567890abcdefg', 'sk_test_EXAMPLE_NOT_REAL_1234567890abcdefg'],
  remediation: `Rotate this key immediately in Stripe Dashboard:
1. Go to Developers → API Keys
2. Click "Roll key" for the exposed key
3. Update your application with the new key
4. Monitor for any unauthorized charges

CRITICAL: sk_live keys can process real payments. sk_test keys are for testing only.

Documentation: https://stripe.com/docs/keys`,
  references: ['https://stripe.com/docs/keys', 'https://stripe.com/docs/security/best-practices'],
};

/**
 * Stripe Publishable Key pattern
 * Format: pk_(live|test)_[a-zA-Z0-9]{24,}
 */
export const stripePublishableKeyPattern: SecretPattern = {
  id: 'stripe-publishable-key',
  name: 'Stripe Publishable Key',
  category: PatternCategory.Payment,
  service: 'Stripe',
  regex: /pk_(live|test)_[a-zA-Z0-9]{24,}/g,
  confidence: 75, // Lower risk than secret keys
  examples: ['pk_live_EXAMPLE_NOT_REAL_1234567890abcdefg', 'pk_test_EXAMPLE_NOT_REAL_1234567890abcdefg'],
  remediation: `Rotate this key in Stripe Dashboard (lower priority than secret keys):
1. Go to Developers → API Keys
2. Click "Roll key" for the exposed publishable key
3. Update your frontend application with the new key

Note: Publishable keys are meant to be public but should still be rotated if exposed in unauthorized contexts.

Documentation: https://stripe.com/docs/keys`,
  references: ['https://stripe.com/docs/keys'],
};

export const stripePatterns: SecretPattern[] = [
  stripeSecretKeyPattern,
  stripePublishableKeyPattern,
];
