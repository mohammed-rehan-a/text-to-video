const ENV_WIKI_QUERIES = {
  aurora: 'Aurora borealis night sky mountains',
  city: 'Neon city street night skyline',
  forest: 'Lush green forest sunlight rays',
  space: 'Hubble nebula deep space stars',
  sunset: 'Golden sunset tropical beach ocean',
  studio: 'Modern cozy home office desk window',
  stage: 'Concert stage spotlights theater',
  rain: 'Rainy city street night reflections',
  castle: 'Medieval castle night moonlight',
  snow: 'Snowy alpine mountains winter pine',
  sky: 'Blue sky golden clouds sunlight',
  cafe: 'Cozy coffee shop interior warm lights'
};

async function fetchWikimediaPhoto(query) {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent('filetype:bitmap ' + query)}` +
    `&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=960&format=json`;

  const resp = await fetch(url, {
    headers: { 'User-Agent': 'CharacterStoryStudio/1.0 (https://text-to-video-vert.vercel.app)' }
  });
  if (!resp.ok) throw new Error('Wikimedia search failed: ' + resp.status);
  const data = await resp.json();
  const pages = data && data.query && data.query.pages ? Object.values(data.query.pages) : [];
  for (const p of pages) {
    const info = p && p.imageinfo && p.imageinfo[0];
    if (info && info.mime && info.mime.startsWith('image/') && (info.thumburl || info.url)) {
      const imgResp = await fetch(info.thumburl || info.url, {
        headers: { 'User-Agent': 'CharacterStoryStudio/1.0 (https://text-to-video-vert.vercel.app)' }
      });
      if (imgResp.ok) {
        return {
          ct: imgResp.headers.get('content-type') || 'image/jpeg',
          buf: Buffer.from(await imgResp.arrayBuffer())
        };
      }
    }
  }
  throw new Error('No Wikimedia photo found');
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const prompt = String(req.query.prompt || '').trim().slice(0, 320);
  const env = String(req.query.env || 'aurora').trim().toLowerCase();
  if (!prompt) {
    res.status(400).json({ error: 'Missing prompt' });
    return;
  }

  const w = Math.min(1280, Math.max(320, parseInt(req.query.w || '960', 10) || 960));
  const h = Math.min(1280, Math.max(320, parseInt(req.query.h || '540', 10) || 540));
  const seed = Math.abs(parseInt(req.query.seed || '42', 10) || 42);

  const pollUrl =
    `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}` +
    `?width=${w}&height=${h}&seed=${seed}&nologo=true`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    const resp = await fetch(pollUrl, { signal: controller.signal });
    clearTimeout(timer);

    if (resp.ok) {
      const ct = resp.headers.get('content-type') || 'image/jpeg';
      if (ct.startsWith('image/')) {
        const buf = Buffer.from(await resp.arrayBuffer());
        res.setHeader('Content-Type', ct);
        res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
        res.status(200).send(buf);
        return;
      }
    }
  } catch (_) {
    // Fall through to real Wikimedia photograph fallback
  }

  try {
    const wikiQuery = ENV_WIKI_QUERIES[env] || ENV_WIKI_QUERIES.aurora;
    const photo = await fetchWikimediaPhoto(wikiQuery);
    res.setHeader('Content-Type', photo.ct);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
    res.status(200).send(photo.buf);
  } catch (err) {
    res.status(502).json({ error: 'Background fetch failed', detail: err && err.message ? err.message : 'unknown' });
  }
};
