/**
 * Lost Keys Pattern Library
 * Exports all secret detection patterns
 */

import { cloudPatterns } from './cloud';
import { vcsPatterns } from './vcs';
import { paymentPatterns } from './payment';
import { communicationPatterns } from './communication';
import { aiPatterns } from './ai';
import { databasePatterns } from './database';
import { authPatterns } from './auth';
import { cryptoPatterns } from './crypto';
import { genericPatterns } from './generic';

export * from './types';
export * from './cloud';
export * from './vcs';
export * from './payment';
export * from './communication';
export * from './ai';
export * from './database';
export * from './auth';
export * from './crypto';
export * from './generic';

/**
 * All secret patterns combined
 * Ordered by specificity (most specific first, generic last)
 */
export const allPatterns = [
  ...cloudPatterns, // AWS, GCP (3 patterns)
  ...vcsPatterns, // GitHub (2 patterns)
  ...paymentPatterns, // Stripe (2 patterns)
  ...communicationPatterns, // Slack, SendGrid, Twilio (5 patterns)
  ...aiPatterns, // OpenAI, Anthropic (2 patterns)
  ...databasePatterns, // PostgreSQL, MySQL, MongoDB (3 patterns)
  ...cryptoPatterns, // SSH (1 pattern)
  ...authPatterns, // JWT, OAuth, Bearer (3 patterns)
  ...genericPatterns, // Generic API keys (1 pattern)
];
