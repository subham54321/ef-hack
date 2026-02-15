/**
 * Twilio Media Stream WebSocket handler.
 * Caller speaks -> Twilio sends mulaw -> we buffer -> Sarvam STT -> conversation engine -> Sarvam TTS -> send mulaw back to Twilio.
 * Sarvam is used here for STT and TTS (native language, low latency).
 */
const { handleTurn } = require('./engine');
const { speechToText, textToSpeech } = require('./sarvam');
const { mulawToWav } = require('./audioUtils');

const CHUNK_MS = 3000;
const BYTES_PER_MS = 8;
const MIN_BUFFER_BYTES = 8000 * 2;

function createVoicePipeline(ws, streamSid) {
  let state = null;
  let buffer = Buffer.alloc(0);
  let chunkTimer = null;
  let isProcessing = false;
  let greetingSent = false;

  function sendMedia(payloadBase64) {
    if (!streamSid || !payloadBase64) return;
    try {
      ws.send(JSON.stringify({
        event: 'media',
        streamSid,
        media: { payload: payloadBase64 },
      }));
    } catch (e) {
      console.error('voiceStream sendMedia', e);
    }
  }

  function sendMark(name) {
    if (!streamSid) return;
    try {
      ws.send(JSON.stringify({ event: 'mark', streamSid, mark: { name } }));
    } catch (e) {
      console.error('voiceStream sendMark', e);
    }
  }

  async function playReply(text) {
    if (!text) return;
    try {
      const lang = process.env.SARVAM_LANGUAGE || 'hi-IN';
      const audioBuf = await textToSpeech(text, lang);
      if (audioBuf && audioBuf.length > 0) {
        const base64 = audioBuf.toString('base64');
        sendMedia(base64);
        sendMark('reply');
      }
    } catch (e) {
      console.error('voiceStream TTS error', e);
    }
  }

  async function processBuffer() {
    if (isProcessing || buffer.length < MIN_BUFFER_BYTES) return;
    isProcessing = true;
    const toSend = Buffer.from(buffer);
    buffer = Buffer.alloc(0);

    try {
      const wav = mulawToWav(toSend);
      if (!wav) {
        isProcessing = false;
        return;
      }
      const transcript = await speechToText(wav);
      if (!transcript) {
        isProcessing = false;
        return;
      }
      const result = handleTurn(null, transcript, state);
      state = result.state;
      if (result.reply) await playReply(result.reply);
    } catch (e) {
      console.error('voiceStream processBuffer', e);
    }
    isProcessing = false;
  }

  function scheduleChunk() {
    if (chunkTimer) clearTimeout(chunkTimer);
    chunkTimer = setTimeout(() => {
      processBuffer();
      scheduleChunk();
    }, CHUNK_MS);
  }

  return {
    appendMedia(payloadBase64) {
      try {
        buffer = Buffer.concat([buffer, Buffer.from(payloadBase64, 'base64')]);
      } catch (_) {}
    },
    async start() {
      const result = handleTurn(null, null, null);
      state = result.state;
      if (result.reply && !greetingSent) {
        greetingSent = true;
        await playReply(result.reply);
      }
      scheduleChunk();
    },
    processBuffer,
    stop() {
      if (chunkTimer) clearTimeout(chunkTimer);
    },
  };
}

function attachVoiceStream(server, path = '/voice-stream') {
  const WebSocket = require('ws');
  const wss = new WebSocket.Server({ server, path });

  wss.on('connection', (ws) => {
    let streamSid = null;
    let pipeline = null;

    ws.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.event === 'connected') {
          return;
        }
        if (msg.event === 'start') {
          streamSid = msg.streamSid || (msg.start && msg.start.streamSid);
          pipeline = createVoicePipeline(ws, streamSid);
          await pipeline.start();
          return;
        }
        if (msg.event === 'media' && pipeline && msg.media && msg.media.payload) {
          pipeline.appendMedia(msg.media.payload);
          return;
        }
        if (msg.event === 'stop') {
          if (pipeline) pipeline.stop();
        }
      } catch (e) {
        console.error('voiceStream message', e);
      }
    });

    ws.on('close', () => {
      if (pipeline) pipeline.stop();
    });
  });

  return wss;
}

module.exports = { attachVoiceStream, createVoicePipeline };
