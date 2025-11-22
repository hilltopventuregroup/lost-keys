/**
 * PostgreSQL secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * PostgreSQL Connection String pattern
 * Format: postgres://username:password@host:port/database
 */
export const postgresConnectionStringPattern: SecretPattern = {
  id: 'postgres-connection-string',
  name: 'PostgreSQL Connection String',
  category: PatternCategory.Database,
  service: 'PostgreSQL',
  regex: /postgres(?:ql)?:\/\/[a-zA-Z0-9_]+:[^@\s]+@[a-zA-Z0-9.-]+/g,
  confidence: 90,
  examples: [
    'postgres://user:password@localhost:5432/database',
    'postgresql://admin:secret123@db.example.com:5432/mydb',
  ],
  remediation: `Change the database password immediately:
1. Connect to your PostgreSQL database as admin
2. Run: ALTER USER username WITH PASSWORD 'new_password';
3. Update your application connection string
4. Rotate any other credentials that may have been exposed

Documentation: https://www.postgresql.org/docs/current/sql-alterrole.html`,
  references: ['https://www.postgresql.org/docs/current/sql-alterrole.html'],
};

export const postgresPatterns: SecretPattern[] = [postgresConnectionStringPattern];
