// Worldwide music catalog powered by multiple zero-key APIs:
// 1. Apple iTunes Search & Top Charts RSS (via Vite proxy, JSONP, or direct CORS fetch)
// 2. Audius Open Music API (full-length worldwide MP3 streams across multiple discovery nodes)

const CACHE_PREFIX = "beatboxApiV2:";
const memoryCache = new Map();
const AUDIUS_NODES = [
  "/api/audius",
  "https://discoveryprovider.audius.co",
  "https://discoveryprovider2.audius.co",
  "https://discoveryprovider3.audius.co",
];

export function hiResArt(url) {
  if (!url) return "";
  return url.replace(/\/\d+x\d+bb\./, "/400x400bb.");
}

export function dedupeSongs(list) {
  const seenAudio = new Set();
  const seenName = new Set();
  const out = [];
  for (const s of list) {
    if (!s || !s.audio) continue;
    const key = `${(s.title || "").trim().toLowerCase()}::${(s.artist || "").trim().toLowerCase()}`;
    if (seenAudio.has(s.audio) || (key !== "::" && seenName.has(key))) continue;
    seenAudio.add(s.audio);
    seenName.add(key);
    out.push(s);
  }
  return out;
}

async function fetchJson(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("text/html")) throw new Error("Not JSON");
  return res.json();
}

// JSONP never triggers CORS errors in browsers, even on static hosting
function fetchJsonp(url, signal) {
  if (typeof document === "undefined") {
    return fetchJson(url, signal);
  }
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const cb = "__bbJsonp_" + Math.random().toString(36).slice(2);
    const script = document.createElement("script");
    let done = false;

    const cleanup = () => {
      if (done) return;
      done = true;
      delete window[cb];
      script.remove();
      clearTimeout(timer);
      if (signal) signal.removeEventListener("abort", onAbort);
    };

    const onAbort = () => {
      cleanup();
      reject(new DOMException("Aborted", "AbortError"));
    };

    const timer = setTimeout(() => {
      cleanup();
      reject(new Error("JSONP timeout"));
    }, 8000);

    if (signal) signal.addEventListener("abort", onAbort, { once: true });

    window[cb] = (data) => {
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      cleanup();
      reject(new Error("JSONP load failed"));
    };

    const sep = url.includes("?") ? "&" : "?";
    script.src = `${url}${sep}callback=${cb}`;
    document.head.appendChild(script);
  });
}

function mapItunesResults(results) {
  return dedupeSongs(
    (Array.isArray(results) ? results : [])
      .filter((r) => r && r.trackName && r.previewUrl)
      .map((r) => ({
        title: r.trackName,
        artist: r.artistName || "Unknown Artist",
        img: hiResArt(r.artworkUrl100 || r.artworkUrl60 || r.artworkUrl30 || ""),
        audio: r.previewUrl,
        genre: r.primaryGenreName || "",
        isExternal: true,
      }))
  );
}

function mapAudiusResults(results) {
  return dedupeSongs(
    (Array.isArray(results) ? results : [])
      .filter((t) => t && t.id && t.title && t.is_streamable !== false)
      .map((t) => {
        const art = t.artwork || {};
        const pic = (t.user && t.user.profile_picture) || {};
        return {
          title: t.title,
          artist: (t.user && (t.user.name || t.user.handle)) || "Audius Artist",
          img: art["480x480"] || art["150x150"] || pic["480x480"] || pic["150x150"] || "logo.svg",
          audio: `https://discoveryprovider.audius.co/v1/tracks/${encodeURIComponent(t.id)}/stream`,
          genre: t.genre || "",
          isExternal: true,
        };
      })
  );
}

async function queryItunesSearch(params, signal) {
  const qs = new URLSearchParams({ media: "music", entity: "song", ...params }).toString();

  // 1. Vite dev/preview same-origin proxy (zero CORS)
  if (typeof window !== "undefined") {
    try {
      const data = await fetchJson(`/api/itunes/search?${qs}`, signal);
      if (data && Array.isArray(data.results)) return mapItunesResults(data.results);
    } catch (e) {
      if (e.name === "AbortError") throw e;
    }
  }

  // 2. JSONP (bypasses CORS on static builds)
  try {
    const data = await fetchJsonp(`https://itunes.apple.com/search?${qs}`, signal);
    if (data && Array.isArray(data.results)) return mapItunesResults(data.results);
  } catch (e) {
    if (e.name === "AbortError") throw e;
  }

  // 3. Direct fetch (Node / fallback)
  const data = await fetchJson(`https://itunes.apple.com/search?${qs}`, signal);
  return mapItunesResults(data && data.results);
}

function readSessionCache(key) {
  if (memoryCache.has(key)) return memoryCache.get(key);
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) {
        memoryCache.set(key, parsed);
        return parsed;
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

function writeSessionCache(key, data) {
  if (!data || !data.length) return;
  memoryCache.set(key, data);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

export async function fetchTopSongs(country = "us", limit = 50) {
  const cacheKey = `top:${country}:${limit}`;
  const cached = readSessionCache(cacheKey);
  if (cached) return cached;

  const rssPath = `/${country}/rss/topsongs/limit=${limit}/json`;
  const candidates = typeof window !== "undefined"
    ? [`/api/itunes${rssPath}`, `https://itunes.apple.com${rssPath}`]
    : [`https://itunes.apple.com${rssPath}`];

  for (const url of candidates) {
    try {
      const data = await fetchJson(url);
      const entries = (data && data.feed && data.feed.entry) || [];
      const songs = dedupeSongs(
        entries.map((e) => {
          const links = Array.isArray(e.link) ? e.link : e.link ? [e.link] : [];
          const preview = links.find((l) => l && l.attributes && l.attributes.rel === "enclosure");
          const audio = preview && preview.attributes ? preview.attributes.href : "";
          const images = Array.isArray(e["im:image"]) ? e["im:image"] : [];
          const img = hiResArt(images.length ? images[images.length - 1].label : "");
          return {
            title: e["im:name"] ? e["im:name"].label : "",
            artist: e["im:artist"] ? e["im:artist"].label : "",
            img,
            audio,
            genre: e.category && e.category.attributes ? e.category.attributes.label : "",
            isExternal: true,
          };
        })
      );
      if (songs.length) {
        writeSessionCache(cacheKey, songs);
        return songs;
      }
    } catch {
      /* try next candidate */
    }
  }

  // Fallback to iTunes Search JSONP if RSS is blocked in browser
  const fallbackTerm = country === "in" ? "bollywood punjabi hits" : country === "gb" ? "uk top hits" : "top hits";
  const fallback = await queryItunesSearch({ term: fallbackTerm, country, limit: String(limit) });
  writeSessionCache(cacheKey, fallback);
  return fallback;
}

export async function fetchAudiusTrending(limit = 50) {
  const cacheKey = `audius:${limit}`;
  const cached = readSessionCache(cacheKey);
  if (cached) return cached;

  const nodes = typeof window !== "undefined" ? AUDIUS_NODES : AUDIUS_NODES.slice(1);
  for (const base of nodes) {
    try {
      const json = await fetchJson(`${base}/v1/tracks/trending?limit=${limit}&app_name=BeatBox`);
      const songs = mapAudiusResults(json && json.data);
      if (songs.length) {
        writeSessionCache(cacheKey, songs);
        return songs;
      }
    } catch {
      /* try next discovery node */
    }
  }
  return [];
}

async function searchAudius(query, limit = 20, signal) {
  const nodes = typeof window !== "undefined" ? AUDIUS_NODES : AUDIUS_NODES.slice(1);
  for (const base of nodes) {
    try {
      const json = await fetchJson(
        `${base}/v1/tracks/search?query=${encodeURIComponent(query)}&limit=${limit}&app_name=BeatBox`,
        signal
      );
      const songs = mapAudiusResults(json && json.data);
      if (songs.length) return songs;
    } catch (e) {
      if (e.name === "AbortError") throw e;
    }
  }
  return [];
}

export async function searchWorldwide(query, limit = 35, signal) {
  const q = String(query || "").trim();
  if (!q) return { songs: [], artists: [] };

  const [itRes, audRes] = await Promise.allSettled([
    queryItunesSearch({ term: q, limit: String(limit) }, signal),
    searchAudius(q, Math.min(20, limit), signal),
  ]);

  if (
    (itRes.status === "rejected" && itRes.reason && itRes.reason.name === "AbortError") ||
    (audRes.status === "rejected" && audRes.reason && audRes.reason.name === "AbortError")
  ) {
    throw new DOMException("Aborted", "AbortError");
  }

  const itSongs = itRes.status === "fulfilled" ? itRes.value : [];
  const audSongs = audRes.status === "fulfilled" ? audRes.value : [];
  const songs = dedupeSongs([...itSongs, ...audSongs]);

  const seenArtists = new Set();
  const artists = [];
  for (const s of songs) {
    const key = s.artist.toLowerCase();
    if (!seenArtists.has(key)) {
      seenArtists.add(key);
      artists.push({ name: s.artist, img: s.img, isExternal: true });
    }
  }

  return { songs, artists };
}
