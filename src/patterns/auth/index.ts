/**
 * Authentication patterns
 */

import { jwtPatterns } from './jwt';
import { oauthPatterns } from './oauth';
import { bearerPatterns } from './bearer';

export * from './jwt';
export * from './oauth';
export * from './bearer';

export const authPatterns = [...jwtPatterns, ...oauthPatterns, ...bearerPatterns];
