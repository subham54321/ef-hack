/**
 * Build a WAV file with mulaw 8kHz mono for Sarvam STT.
 * Twilio sends audio as mulaw 8000 Hz; Sarvam accepts WAV (and mulaw WAV is valid with format 7).
 */
function createMulawWavHeader(numSamples) {
  const dataSize = numSamples;
  const header = Buffer.alloc(44);
  let offset = 0;
  header.write('RIFF', offset); offset += 4;
  header.writeUInt32LE(36 + dataSize, offset); offset += 4;
  header.write('WAVE', offset); offset += 4;
  header.write('fmt ', offset); offset += 4;
  header.writeUInt32LE(18, offset); offset += 4;  // fmt chunk size (18 for extensible)
  header.writeUInt16LE(7, offset); offset += 2;  // format 7 = mulaw
  header.writeUInt16LE(1, offset); offset += 2;  // channels
  header.writeUInt32LE(8000, offset); offset += 4;  // sample rate
  header.writeUInt32LE(8000, offset); offset += 4;  // byte rate (1 byte per sample)
  header.writeUInt16LE(1, offset); offset += 2;   // block align
  header.writeUInt16LE(8, offset); offset += 2;   // bits per sample
  header.writeUInt16LE(0, offset); offset += 2;   // extension size
  header.write('data', offset); offset += 4;
  header.writeUInt32LE(dataSize, offset);
  return header;
}

function mulawToWav(mulawBuffer) {
  if (!mulawBuffer || mulawBuffer.length === 0) return null;
  const header = createMulawWavHeader(mulawBuffer.length);
  return Buffer.concat([header, mulawBuffer]);
}

module.exports = { mulawToWav, createMulawWavHeader };
