const ALLOWED_LANGS = new Set(['en', 'hi', 'kn', 'ta', 'te', 'es', 'fr', 'ar', 'ja']);

async function translateViaGtx(text, target) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(text)}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('GTX status ' + resp.status);
  const data = await resp.json();
  if (Array.isArray(data) && Array.isArray(data[0])) {
    const out = data[0].map(part => (Array.isArray(part) ? part[0] : '')).join('').trim();
    if (out) return out;
  }
  throw new Error('Unexpected GTX payload');
}

async function translateViaMyMemory(text, target) {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${encodeURIComponent(target)}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('MyMemory status ' + resp.status);
  const data = await resp.json();
  const out = data && data.responseData && data.responseData.translatedText;
  if (out) return String(out).trim();
  throw new Error('Unexpected MyMemory payload');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let body = {};
  if (req.method === 'POST') {
    body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  }

  const text = String((req.method === 'GET' ? req.query.text : body.text) || '').trim().slice(0, 500);
  const to = String((req.method === 'GET' ? req.query.to : body.to) || 'en').trim().toLowerCase();

  if (!text) {
    res.status(400).json({ error: 'Missing text' });
    return;
  }
  if (!ALLOWED_LANGS.has(to)) {
    res.status(400).json({ error: 'Unsupported language' });
    return;
  }

  try {
    let translated;
    try {
      translated = await translateViaGtx(text, to);
    } catch (_) {
      translated = await translateViaMyMemory(text, to);
    }
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.status(200).json({ text: translated, to });
  } catch (err) {
    res.status(502).json({ error: 'Translation failed', detail: err && err.message ? err.message : 'unknown' });
  }
};
