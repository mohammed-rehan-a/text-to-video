const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

const ALLOWED_VOICES = new Set([
  // English
  'en-US-AriaNeural',
  'en-US-JennyNeural',
  'en-US-GuyNeural',
  'en-US-AndrewNeural',
  'en-US-BrianNeural',
  'en-US-AnaNeural',
  'en-US-ChristopherNeural',
  'en-US-EricNeural',
  'en-GB-RyanNeural',
  'en-GB-SoniaNeural',
  'en-AU-NatashaNeural',
  // Hindi
  'hi-IN-SwaraNeural',
  'hi-IN-MadhurNeural',
  // Kannada
  'kn-IN-SapnaNeural',
  'kn-IN-GaganNeural',
  // Tamil
  'ta-IN-PallaviNeural',
  'ta-IN-ValluvarNeural',
  // Telugu
  'te-IN-ShrutiNeural',
  'te-IN-MohanNeural',
  // Spanish
  'es-ES-ElviraNeural',
  'es-ES-AlvaroNeural',
  // French
  'fr-FR-DeniseNeural',
  'fr-FR-HenriNeural',
  // Arabic
  'ar-SA-ZariyahNeural',
  'ar-SA-HamedNeural',
  // Japanese
  'ja-JP-NanamiNeural',
  'ja-JP-KeitaNeural'
]);

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let body = {};
  if (req.method === 'POST') {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  }

  const rawText = String((req.method === 'GET' ? req.query.text : body.text) || '').trim();
  const reqVoice = String((req.method === 'GET' ? req.query.voice : body.voice) || 'en-US-AriaNeural').trim();

  if (!rawText) {
    res.status(400).json({ error: 'Missing text parameter' });
    return;
  }

  const text = rawText.slice(0, 450);
  const voice = ALLOWED_VOICES.has(reqVoice) ? reqVoice : 'en-US-AriaNeural';

  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text);

    const chunks = [];
    await new Promise((resolve, reject) => {
      audioStream.on('data', c => chunks.push(c));
      audioStream.on('end', resolve);
      audioStream.on('error', reject);
    });

    const mp3 = Buffer.concat(chunks);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.status(200).send(mp3);
  } catch (err) {
    res.status(502).json({ error: 'TTS generation failed', detail: err && err.message ? err.message : 'unknown' });
  }
};
