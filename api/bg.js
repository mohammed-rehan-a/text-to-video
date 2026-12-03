module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const prompt = String(req.query.prompt || '').trim().slice(0, 320);
  if (!prompt) {
    res.status(400).json({ error: 'Missing prompt' });
    return;
  }

  const w = Math.min(1280, Math.max(320, parseInt(req.query.w || '960', 10) || 960));
  const h = Math.min(1280, Math.max(320, parseInt(req.query.h || '540', 10) || 540));
  const seed = Math.abs(parseInt(req.query.seed || '42', 10) || 42);

  const url =
    `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}` +
    `?width=${w}&height=${h}&seed=${seed}&nologo=true&model=flux`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 24000);
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!resp.ok) {
      res.status(502).json({ error: 'AI image upstream error', status: resp.status });
      return;
    }

    const ct = resp.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await resp.arrayBuffer());
    res.setHeader('Content-Type', ct);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.status(200).send(buf);
  } catch (err) {
    res.status(504).json({ error: 'AI image generation timed out', detail: err && err.message ? err.message : 'timeout' });
  }
};
