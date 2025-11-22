/**
 * MongoDB secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * MongoDB Connection String pattern
 * Format: mongodb://username:password@host:port/database
 */
export const mongodbConnectionStringPattern: SecretPattern = {
  id: 'mongodb-connection-string',
  name: 'MongoDB Connection String',
  category: PatternCategory.Database,
  service: 'MongoDB',
  regex: /mongodb(?:\+srv)?:\/\/[a-zA-Z0-9_]+:[^@\s]+@[a-zA-Z0-9.-]+/g,
  confidence: 90,
  examples: [
    'mongodb://user:password@localhost:27017/database',
    'mongodb+srv://admin:secret123@cluster0.mongodb.net/mydb',
  ],
  remediation: `Change the database password immediately:
1. Connect to your MongoDB database as admin
2. Run: db.updateUser("username", {pwd: "new_password"})
3. Update your application connection string
4. Rotate any other credentials that may have been exposed

For MongoDB Atlas:
1. Go to Database Access
2. Edit the user and change password
3. Update your application connection string

Documentation: https://www.mongodb.com/docs/manual/reference/method/db.updateUser/`,
  references: ['https://www.mongodb.com/docs/manual/reference/method/db.updateUser/'],
};

export const mongodbPatterns: SecretPattern[] = [mongodbConnectionStringPattern];
