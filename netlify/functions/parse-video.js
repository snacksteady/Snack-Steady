/**
 * SnackSteady — Netlify Serverless Function for YouTube Video Parsing
 * Runtime: Node 18+ (zero external dependencies, uses native fetch)
 *
 * Endpoint: GET /.netlify/functions/parse-video?url=<encoded_youtube_url>
 * Alias:    GET /api/parse-video?url=<encoded_youtube_url>
 * Returns:  { videoId, title, author, chapters: [{ timestamp, title }], note }
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8'
};

const FETCH_TIMEOUT_MS = 6000;

async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function extractYouTubeId(rawUrl) {
  const input = String(rawUrl || '').trim();
  if (!input) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;

  let parsed;
  try {
    parsed = new URL(input.startsWith('http') ? input : 'https://' + input);
  } catch (err) {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').replace(/^m\./, '').toLowerCase();
  if (host === 'youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
    return /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : null;
  }

  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const v = parsed.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const parts = parsed.pathname.split('/').filter(Boolean);
    const idx = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'live' || p === 'v');
    if (idx !== -1 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
      return parts[idx + 1];
    }
  }
  return null;
}

function extractChaptersFromText(text) {
  if (!text) return [];
  const lines = String(text).split(/\r?\n/);
  const chapters = [];
  const seen = new Set();
  const tsLineRegex = /^[\s*•\-–—]*(\[?\(?\d{1,2}:\d{2}(?::\d{2})?\)?\]?)\s*(?:[-–—:|]\s*)?(.+)$/;

  for (const line of lines) {
    const trimmed = line.trim();
    const match = trimmed.match(tsLineRegex);
    if (!match) continue;
    const timestamp = match[1].replace(/[()[\]]/g, '');
    const title = match[2].trim();
    if (!title || title.length > 140) continue;
    const key = timestamp + '|' + title;
    if (seen.has(key)) continue;
    seen.add(key);
    chapters.push({ timestamp, title });
  }
  return chapters;
}

function extractDescriptionFromHtml(html) {
  if (!html) return '';
  const match = html.match(/"shortDescription":"((?:\\.|[^"\\])*)"/);
  if (match && match[1]) {
    try {
      return JSON.parse('"' + match[1] + '"');
    } catch (err) {
      return match[1].replace(/\\n/g, '\n');
    }
  }
  return '';
}

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }

  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Method not allowed. Use GET.' })
    };
  }

  const rawUrl = (event.queryStringParameters && event.queryStringParameters.url) || '';
  const videoId = extractYouTubeId(rawUrl);

  if (!videoId) {
    return {
      statusCode: 400,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        error: 'Invalid or missing YouTube URL. Supported formats: watch?v=, youtu.be/, or shorts/.'
      })
    };
  }

  const watchUrl = 'https://www.youtube.com/watch?v=' + encodeURIComponent(videoId);
  let title = '';
  let author = '';
  let chapters = [];

  // 1. Fetch basic metadata via YouTube oEmbed
  try {
    const oembedUrl = 'https://www.youtube.com/oembed?url=' + encodeURIComponent(watchUrl) + '&format=json';
    const oembedResp = await fetchWithTimeout(oembedUrl, {
      headers: { 'User-Agent': 'SnackSteady/1.0' }
    });
    if (oembedResp.ok) {
      const meta = await oembedResp.json();
      title = meta.title || '';
      author = meta.author_name || '';
    }
  } catch (err) {
    // Non-fatal: continue to chapter lookup
  }

  // 2. Attempt best-effort chapter timestamp extraction from public video description
  try {
    const pageResp = await fetchWithTimeout(watchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SnackSteady/1.0)',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });
    if (pageResp.ok) {
      const html = await pageResp.text();
      const description = extractDescriptionFromHtml(html);
      chapters = extractChaptersFromText(description);
    }
  } catch (err) {
    // Non-fatal: client falls back gracefully to manual chapter paste
  }

  return {
    statusCode: 200,
    headers: {
      ...CORS_HEADERS,
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600'
    },
    body: JSON.stringify({
      videoId,
      title,
      author,
      chapters,
      note: chapters.length
        ? 'Extracted chapters from video description.'
        : 'Video metadata loaded. No chapter timestamps found in the public description — paste moves manually in the tracker.'
    })
  };
};
