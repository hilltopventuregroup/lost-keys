/**
 * Database connection patterns
 */

import { postgresPatterns } from './postgres';
import { mysqlPatterns } from './mysql';
import { mongodbPatterns } from './mongodb';

export * from './postgres';
export * from './mysql';
export * from './mongodb';

export const databasePatterns = [...postgresPatterns, ...mysqlPatterns, ...mongodbPatterns];
