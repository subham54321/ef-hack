#!/usr/bin/env node
/**
 * Set the Twilio phone number's Voice webhook to BASE_URL/voice/incoming.
 * Run: BASE_URL=https://your-ngrok-url.ngrok.io node scripts/set-twilio-webhook.js
 * Or set BASE_URL in .env and run: node scripts/set-twilio-webhook.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const twilio = require('twilio');

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const phoneNumber = process.env.TWILIO_PHONE_NUMBER;
const baseUrl = process.env.BASE_URL || process.argv[2];

if (!accountSid || !authToken) {
  console.error('Missing TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN in .env');
  process.exit(1);
}

if (!baseUrl || !baseUrl.startsWith('http')) {
  console.error('Set BASE_URL in .env (e.g. https://xxxx.ngrok.io) or pass as first argument.');
  process.exit(1);
}

const voiceUrl = baseUrl.replace(/\/$/, '') + '/voice/incoming';

async function main() {
  const client = twilio(accountSid, authToken);
  const numbers = await client.incomingPhoneNumbers.list({ phoneNumber });
  if (numbers.length === 0) {
    console.error('No Twilio number found for', phoneNumber);
    process.exit(1);
  }
  const sid = numbers[0].sid;
  await client.incomingPhoneNumbers(sid).update({ voiceUrl });
  console.log('Twilio voice webhook set to:', voiceUrl);
  console.log('Call', phoneNumber, 'to test.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
