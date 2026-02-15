/**
 * Twilio voice webhook: when someone calls the Twilio number, Twilio hits this URL.
 * We return TwiML that connects the call to our WebSocket (voice stream).
 * The stream is handled by voiceStream.js and uses Sarvam for STT/TTS.
 */
function getVoiceTwiml(streamUrl) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="${streamUrl}"/>
  </Connect>
</Response>`;
}

function getBaseUrl() {
  try {
    require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
  } catch (_) {}
  return (process.env.BASE_URL || '').trim().replace(/\/$/, '');
}

function twilioVoiceRouter() {
  const router = require('express').Router();
  const streamPath = '/voice-stream';

  const handleIncoming = (req, res) => {
    res.type('text/xml');
    const baseUrl = getBaseUrl();
    const streamUrl = baseUrl ? `${baseUrl.replace(/^http/, 'ws')}${streamPath}` : '';
    if (!streamUrl) {
      res.send(
        '<?xml version="1.0" encoding="UTF-8"?><Response><Say>Voice agent is not configured. Set base URL in env and restart.</Say></Response>'
      );
      return;
    }
    res.send(getVoiceTwiml(streamUrl));
  };

  router.get('/voice/incoming', handleIncoming);
  router.post('/voice/incoming', handleIncoming);

  return router;
}

module.exports = { twilioVoiceRouter, getVoiceTwiml };
