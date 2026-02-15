#!/usr/bin/env node
/**
 * One-step setup to test the voice call.
 * 1. Ensures BASE_URL is set (prompts if not).
 * 2. Writes BASE_URL to .env so the running server picks it up on next request.
 * 3. Sets Twilio voice webhook to BASE_URL/voice/incoming.
 * 4. Tells you to call the number.
 *
 * Usage:
 *   node scripts/test-call.js
 *   BASE_URL=https://your-ngrok-url.ngrok.io node scripts/test-call.js
 */
const path = require('path');
const fs = require('fs');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const envPath = path.join(__dirname, '..', '.env');
let baseUrl = (process.env.BASE_URL || process.argv[2] || '').trim().replace(/\/$/, '');

if (!baseUrl || !baseUrl.startsWith('http')) {
  console.log('');
  console.log('To test a real call you need a public URL (e.g. from ngrok).');
  console.log('');
  console.log('1. In a separate terminal run:  ngrok http 3000');
  console.log('2. Copy the https URL (e.g. https://abc123.ngrok-free.app)');
  console.log('3. Run this script again with that URL:');
  console.log('   BASE_URL=https://YOUR-URL node scripts/test-call.js');
  console.log('');
  console.log('Make sure your app is already running (npm start) in another terminal.');
  console.log('');
  process.exit(1);
}

function updateEnvFile(key, value) {
  let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const line = `${key}=${value}`;
  const keyRegex = new RegExp(`^${key}=.*$`, 'm');
  if (keyRegex.test(content)) {
    content = content.replace(keyRegex, line);
  } else {
    content = content.trimEnd() + (content ? '\n' : '') + line + '\n';
  }
  fs.writeFileSync(envPath, content);
}

async function main() {
  updateEnvFile('BASE_URL', baseUrl);

  const twilio = require('twilio');
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const phoneNumber = process.env.TWILIO_PHONE_NUMBER;

  if (!accountSid || !authToken) {
    console.error('Missing TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN in .env');
    process.exit(1);
  }

  const voiceUrl = baseUrl + '/voice/incoming';
  const client = twilio(accountSid, authToken);
  const numbers = await client.incomingPhoneNumbers.list({ phoneNumber });
  if (numbers.length === 0) {
    console.error('Twilio number not found:', phoneNumber);
    process.exit(1);
  }
  await client.incomingPhoneNumbers(numbers[0].sid).update({ voiceUrl });

  console.log('');
  console.log('Voice webhook set to:', voiceUrl);
  console.log('');
  console.log('Call this number now to test:', phoneNumber);
  console.log('');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
