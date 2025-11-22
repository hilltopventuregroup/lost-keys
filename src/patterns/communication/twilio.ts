/**
 * Twilio secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * Twilio Account SID pattern
 * Format: AC[a-f0-9]{32}
 */
export const twilioAccountSidPattern: SecretPattern = {
  id: 'twilio-account-sid',
  name: 'Twilio Account SID',
  category: PatternCategory.Communication,
  service: 'Twilio',
  regex: /AC[a-f0-9]{32}/g,
  confidence: 85, // Lower confidence as SID alone is less sensitive
  examples: ['ACEXAMPLENOTREAL1234567890abcdef'],
  remediation: `Rotate the Auth Token associated with this Account SID in Twilio Console:
1. Go to Console → Account → API keys & tokens
2. Click "View" next to your Auth Token
3. Generate a new primary or secondary Auth Token
4. Update your application with the new token

Note: The Account SID itself is less sensitive, but should be protected when paired with Auth Token.

Documentation: https://www.twilio.com/docs/iam/credentials`,
  references: ['https://www.twilio.com/docs/iam/credentials'],
};

export const twilioPatterns: SecretPattern[] = [twilioAccountSidPattern];
