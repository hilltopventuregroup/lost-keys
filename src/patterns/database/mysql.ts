/**
 * MySQL secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * MySQL Connection String pattern
 * Format: mysql://username:password@host:port/database
 */
export const mysqlConnectionStringPattern: SecretPattern = {
  id: 'mysql-connection-string',
  name: 'MySQL Connection String',
  category: PatternCategory.Database,
  service: 'MySQL',
  regex: /mysql:\/\/[a-zA-Z0-9_]+:[^@\s]+@[a-zA-Z0-9.-]+/g,
  confidence: 90,
  examples: [
    'mysql://user:password@localhost:3306/database',
    'mysql://root:mysecretpassword@mysql.example.com:3306/mydb',
  ],
  remediation: `Change the database password immediately:
1. Connect to your MySQL database as admin
2. Run: ALTER USER 'username'@'host' IDENTIFIED BY 'new_password';
3. Run: FLUSH PRIVILEGES;
4. Update your application connection string
5. Rotate any other credentials that may have been exposed

Documentation: https://dev.mysql.com/doc/refman/8.0/en/alter-user.html`,
  references: ['https://dev.mysql.com/doc/refman/8.0/en/alter-user.html'],
};

export const mysqlPatterns: SecretPattern[] = [mysqlConnectionStringPattern];
