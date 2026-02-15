/**
 * Sarvam AI: STT and TTS for the voice pipeline.
 * Used when a dealer/customer calls the Twilio number (real phone call).
 * Supports native Indian languages.
 */
const SARVAM_API_KEY = process.env.SARVAM_API_KEY || '';
const SARVAM_STT_URL = 'https://api.sarvam.ai/speech-to-text';
const SARVAM_TTS_URL = 'https://api.sarvam.ai/text-to-speech';

async function speechToText(mulawWavBuffer) {
  if (!SARVAM_API_KEY) throw new Error('SARVAM_API_KEY not set');
  const FormData = require('form-data');
  const form = new FormData();
  form.append('model', 'saaras:v3');
  form.append('mode', 'transcribe');
  form.append('file', mulawWavBuffer, { filename: 'audio.wav', contentType: 'audio/wav' });

  const res = await fetch(SARVAM_STT_URL, {
    method: 'POST',
    headers: {
      'api-subscription-key': SARVAM_API_KEY,
      ...form.getHeaders(),
    },
    body: form,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Sarvam STT ${res.status}: ${err}`);
  }
  const data = await res.json();
  return (data.transcript || '').trim();
}

async function textToSpeech(text, languageCode = 'hi-IN') {
  if (!SARVAM_API_KEY) throw new Error('SARVAM_API_KEY not set');
  if (!text) return null;
  const res = await fetch(SARVAM_TTS_URL, {
    method: 'POST',
    headers: {
      'api-subscription-key': SARVAM_API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      model: 'bulbul:v3',
      speaker: 'simran',
      target_language_code: languageCode,
      speech_sample_rate: 8000,
      output_audio_codec: 'mulaw',
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Sarvam TTS ${res.status}: ${err}`);
  }
  const data = await res.json();
  const audios = data.audios || [];
  if (audios.length === 0) return null;
  return Buffer.from(audios[0], 'base64');
}

module.exports = { speechToText, textToSpeech };
