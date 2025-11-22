/**
 * Slack secret patterns
 */

import { SecretPattern, PatternCategory } from '../types';

/**
 * Slack Bot Token pattern
 * Format: xoxb-[a-zA-Z0-9-]{10,}
 */
export const slackBotTokenPattern: SecretPattern = {
  id: 'slack-bot-token',
  name: 'Slack Bot Token',
  category: PatternCategory.Communication,
  service: 'Slack',
  regex: /xoxb-[a-zA-Z0-9-]{10,}/g,
  confidence: 95,
  examples: ['xoxb-EXAMPLE-NOT-REAL-abcdefghijklmnopqrstuvwxyz'],
  remediation: `Regenerate this token in Slack App Settings:
1. Go to api.slack.com/apps → Your App → OAuth & Permissions
2. Click "Regenerate" under Bot User OAuth Token
3. Update your application with the new token

Documentation: https://api.slack.com/authentication/token-types`,
  references: ['https://api.slack.com/authentication/token-types'],
};

/**
 * Slack User Token pattern
 * Format: xoxp-[a-zA-Z0-9-]{10,}
 */
export const slackUserTokenPattern: SecretPattern = {
  id: 'slack-user-token',
  name: 'Slack User Token',
  category: PatternCategory.Communication,
  service: 'Slack',
  regex: /xoxp-[a-zA-Z0-9-]{10,}/g,
  confidence: 95,
  examples: ['xoxp-1234567890-1234567890-abcdefghijklmnopqrstuvwxyz'],
  remediation: `Revoke this token in Slack workspace settings:
1. Go to Slack workspace → Settings & administration → Workspace settings
2. Navigate to Permissions → Tokens
3. Revoke the exposed token
4. Generate a new token if needed

Documentation: https://api.slack.com/authentication/token-types`,
  references: ['https://api.slack.com/authentication/token-types'],
};

/**
 * Slack Webhook URL pattern
 * Format: https://hooks.slack.com/services/T.../B.../...
 */
export const slackWebhookPattern: SecretPattern = {
  id: 'slack-webhook',
  name: 'Slack Webhook URL',
  category: PatternCategory.Communication,
  service: 'Slack',
  regex: /https:\/\/hooks\.slack\.com\/services\/T[a-zA-Z0-9]+\/B[a-zA-Z0-9]+\/[a-zA-Z0-9]+/g,
  confidence: 90,
  examples: ['https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX'],
  remediation: `Regenerate this webhook in Slack App Settings:
1. Go to api.slack.com/apps → Your App → Incoming Webhooks
2. Remove the exposed webhook
3. Add a new webhook
4. Update your application with the new webhook URL

Documentation: https://api.slack.com/messaging/webhooks`,
  references: ['https://api.slack.com/messaging/webhooks'],
};

export const slackPatterns: SecretPattern[] = [
  slackBotTokenPattern,
  slackUserTokenPattern,
  slackWebhookPattern,
];
