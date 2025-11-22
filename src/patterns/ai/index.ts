/**
 * AI service patterns
 */

import { openaiPatterns } from './openai';
import { anthropicPatterns } from './anthropic';

export * from './openai';
export * from './anthropic';

export const aiPatterns = [...openaiPatterns, ...anthropicPatterns];
