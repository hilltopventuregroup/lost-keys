/**
 * Communication service patterns
 */

import { slackPatterns } from './slack';
import { sendgridPatterns } from './sendgrid';
import { twilioPatterns } from './twilio';

export * from './slack';
export * from './sendgrid';
export * from './twilio';

export const communicationPatterns = [...slackPatterns, ...sendgridPatterns, ...twilioPatterns];
