/**
 * Cloud provider patterns
 */

import { awsPatterns } from './aws';
import { gcpPatterns } from './gcp';

export * from './aws';
export * from './gcp';

export const cloudPatterns = [...awsPatterns, ...gcpPatterns];
