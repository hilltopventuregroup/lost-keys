/**
 * Payment provider patterns
 */

import { stripePatterns } from './stripe';

export * from './stripe';

export const paymentPatterns = [...stripePatterns];
