const REPOS = {
  rice: 'princeeqwerty/ISY122-PROJECT-DATAANALYSIS',
  attendance: 'MSU-Students/q-attendance',
  tictactoe: 'princeeqwerty/TIC-TAC-TOE-sample',
};

const GITHUB_CACHE_TTL = 21600;
const GITHUB_USER_AGENT = 'portfoliox-portfolio';

// Per-isolate memory cache. The Cache API is the first choice, but the preview
// runtime did not keep entries between requests, so a warm isolate also keeps
// the last successful payload for the same TTL.
let memoryCache = { at: 0, body: null };

const LANGUAGE_NAMES = {
  python: 'Python',
  html: 'HTML',
  css: 'CSS',
  vue: 'Vue',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  java: 'Java',
  r: 'R',
  sql: 'SQL',
  php: 'PHP',
  'c++': 'C++',
  'c#': 'C#',
  go: 'Go',
  rust: 'Rust',
  ruby: 'Ruby',
  'jupyter notebook': 'Jupyter Notebook',
};

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
};

function jsonResponse(body, status, cacheControl) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, 'cache-control': cacheControl },
  });
}

async function fetchJson(url, headers) {
  try {
    const response = await fetch(url, {
      headers,
      cf: { cacheTtl: GITHUB_CACHE_TTL, cacheEverything: true },
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function displayLanguage(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const known = LANGUAGE_NAMES[cleaned.toLowerCase()];
  if (known) return known;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

// GitHub's REST API rate-limits the shared Sites egress IPs (HTTP 403), so the
// metadata comes from two public, unauthenticated mirrors instead:
// - ungh.cc for stars and last push time
// - shields.io for the top language
// If either source fails, the field comes back null and the static value in
// the HTML stays in place.
async function fetchRepo(slug) {
  const headers = { Accept: 'application/json', 'User-Agent': GITHUB_USER_AGENT };

  const [meta, lang] = await Promise.all([
    fetchJson(`https://ungh.cc/repos/${slug}`, headers),
    fetchJson(`https://img.shields.io/github/languages/top/${slug}.json`, headers),
  ]);

  const repo = meta && meta.repo ? meta.repo : null;
  const language = displayLanguage(lang ? lang.name || lang.label : null);
  const stars = repo && typeof repo.stars === 'number' ? repo.stars : null;
  const pushedAt = repo && typeof repo.pushedAt === 'string' ? repo.pushedAt : null;

  if (language === null && stars === null && pushedAt === null) return null;

  return { language, stars, pushedAt };
}

async function getRepoMetadata(request) {
  const now = Date.now();
  if (memoryCache.body && now - memoryCache.at < GITHUB_CACHE_TTL * 1000) {
    return new Response(memoryCache.body, {
      headers: {
        ...JSON_HEADERS,
        'cache-control': `public, max-age=300, s-maxage=${GITHUB_CACHE_TTL}`,
        'x-metadata-cache': 'memory',
      },
    });
  }

  let cache = null;
  let cacheKey = null;
  try {
    cache = caches.default;
    cacheKey = new Request(new URL('/api/github', request.url).toString(), { method: 'GET' });
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  } catch {
    cache = null;
  }

  const keys = Object.keys(REPOS);
  const results = await Promise.all(keys.map((key) => fetchRepo(REPOS[key])));
  const repos = {};
  keys.forEach((key, index) => {
    repos[key] = results[index];
  });

  if (!results.some(Boolean)) {
    return jsonResponse({ repos, error: 'github_unavailable' }, 502, 'no-store');
  }

  const body = JSON.stringify({ repos, fetchedAt: new Date().toISOString() });
  memoryCache = { at: Date.now(), body };
  const response = new Response(body, {
    headers: {
      ...JSON_HEADERS,
      'cache-control': `public, max-age=300, s-maxage=${GITHUB_CACHE_TTL}`,
      'x-metadata-cache': 'miss',
    },
  });

  if (cache && cacheKey) {
    try {
      await cache.put(cacheKey, response.clone());
    } catch {
      // Cache storage is an optimisation. A failure still returns fresh data.
    }
  }
  return response;
}

async function serveHtml(request, env, url) {
  const response = await env.ASSETS.fetch(request);
  const type = (response.headers.get('content-type') || '').toLowerCase();
  if (!response.ok || !type.includes('text/html')) return response;

  const html = (await response.text()).replaceAll('__SITE_URL__', url.origin);
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('etag');
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('cache-control', 'no-cache');
  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/github') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method Not Allowed', {
          status: 405,
          headers: { allow: 'GET, HEAD' },
        });
      }
      return getRepoMetadata(request);
    }

    const isDocument =
      (request.method === 'GET' || request.method === 'HEAD') &&
      (url.pathname === '/' || url.pathname === '/index.html');

    if (isDocument) return serveHtml(request, env, url);

    return env.ASSETS.fetch(request);
  },
};
