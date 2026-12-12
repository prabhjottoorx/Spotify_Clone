import { useEffect, useMemo, useState } from "react";
import { allArtists, allSongs } from "../data";
import { dedupeSongs, searchWorldwide } from "../api/musicApi";
import { classic, go, onKey } from "../utils";

const CATEGORIES = [
  ["Music", "#dc148c", "🎵"], ["Podcasts", "#006450", "🎙️"], ["Live Events", "#8400e7", "🎤"], ["Made For You", "#1e3264", "💿"],
  ["New Releases", "#e8115b", "✨"], ["Hindi", "#e13300", "🪕"], ["Punjabi", "#148a08", "🥁"], ["Tamil", "#477d95", "🎶"],
  ["Telugu", "#503750", "🎼"], ["Pop", "#8d67ab", "🎧"], ["Hip-Hop", "#ba5d07", "🎤"], ["Charts", "#2d46b9", "📈"],
  ["Party", "#af2896", "🪩"], ["Workout", "#777777", "💪"], ["Chill", "#4b917d", "🌙"], ["Romance", "#e91429", "❤️"],
];

const CATEGORY_QUERY = {
  Music: "top hits",
  "Live Events": "live concert",
  "Made For You": "greatest hits",
  "New Releases": "new music hits",
  Hindi: "hindi bollywood hits",
  Punjabi: "punjabi hits",
  Tamil: "tamil hits",
  Telugu: "telugu hits",
  Pop: "pop hits",
  "Hip-Hop": "hip hop",
  Charts: "billboard top hits",
  Party: "party dance hits",
  Workout: "workout motivation",
  Chill: "chill lofi",
  Romance: "romantic love songs",
};

// How well does a piece of text match what was typed?  Higher = better match.
function score(text, q) {
  const t = text.toLowerCase();
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  if (t.split(/\s+/).some((w) => w.startsWith(q))) return 60;
  return t.includes(q) ? 40 : 0;
}

function searchLocal(q, catalog) {
  const words = q.split(/\s+/);
  const songs = catalog
    .map((s) => {
      let sc = Math.max(score(s.title, q), score(s.artist, q) * 0.9);
      const both = (s.title + " " + s.artist).toLowerCase();
      if (!sc && words.every((w) => both.includes(w))) sc = 30;
      return { s, sc };
    })
    .filter((x) => x.sc > 0)
    .sort((a, b) => b.sc - a.sc);
  const artists = allArtists.map((a) => ({ a, sc: score(a.name, q) })).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc);
  return { songs, artists };
}

const imgFallback = (e) => {
  e.currentTarget.onerror = null;
  e.currentTarget.src = "logo.svg";
};

function SongRow({ s, isPlaying, onPlay, isLiked, onLike }) {
  return (
    <div className={"search-row" + (isPlaying ? " playing" : "")} role="button" tabIndex={0}
      aria-label={`Play ${s.title}`} onClick={onPlay} onKeyDown={onKey(onPlay)}>
      <div className="sr-img"><img src={s.img || "logo.svg"} alt="" onError={imgFallback} /><i className={"fa-solid " + (isPlaying ? "fa-pause" : "fa-play")} /></div>
      <div className="sr-text"><strong>{s.title}</strong><span>{s.artist}</span></div>
      {onLike && (
        <button
          type="button"
          className={"sr-like" + (isLiked ? " on" : "")}
          aria-label={isLiked ? `Remove ${s.title} from Liked Songs` : `Add ${s.title} to Liked Songs`}
          aria-pressed={!!isLiked}
          onClick={(e) => { e.stopPropagation(); onLike(); }}
        >
          <i className={(isLiked ? "fa-solid" : "fa-regular") + " fa-heart"} />
        </button>
      )}
    </div>
  );
}

function SearchArtistCard({ a, onPick }) {
  return (
    <div className="sr-artist" role="button" tabIndex={0} onClick={onPick} onKeyDown={onKey(onPick)}>
      <img src={a.img || "logo.svg"} alt="" onError={imgFallback} /><strong>{a.name}</strong><span>Artist</span>
    </div>
  );
}

// Search results, or the "Browse all" grid when nothing is typed.
// Props: query, setQuery, player, catalog, liked, onLike
export default function SearchView({ query, setQuery, player, catalog = allSongs, liked = [], onLike }) {
  const [filter, setFilter] = useState("all");
  const [remote, setRemote] = useState({ q: "", songs: [], artists: [], loading: false });
  const q = query.trim().toLowerCase();
  const local = useMemo(() => (q ? searchLocal(q, catalog) : null), [q, catalog]);

  useEffect(() => {
    if (!q) {
      setRemote({ q: "", songs: [], artists: [], loading: false });
      return;
    }
    const ctrl = new AbortController();
    setRemote((prev) => ({ ...prev, q, loading: true }));
    const timer = setTimeout(async () => {
      try {
        const res = await searchWorldwide(q, 30, ctrl.signal);
        if (!ctrl.signal.aborted) {
          setRemote({ q, songs: res.songs, artists: res.artists, loading: false });
        }
      } catch {
        if (!ctrl.signal.aborted) {
          setRemote((prev) => ({ ...prev, q, loading: false }));
        }
      }
    }, 280);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q]);

  const isPlaying = (s) => !!(player.current && player.current.audio === s.audio && player.playing);

  if (!local) {
    return (
      <main className="content" id="main" tabIndex={-1}>
        <h2 className="sr-title">Browse all</h2>
        <div className="browse-grid">
          {CATEGORIES.map(([name, color, icon]) => (
            <button key={name} type="button" className="browse-tile" style={{ background: color }}
              onClick={() => (name === "Podcasts" ? go(classic("podcasts")) : setQuery(CATEGORY_QUERY[name] || name))}>
              <span>{name}</span><em aria-hidden="true">{icon}</em>
            </button>
          ))}
        </div>
      </main>
    );
  }

  const remoteSongs = remote.q === q ? remote.songs : [];
  const remoteArtists = remote.q === q ? remote.artists : [];

  const mergedSongObjs = dedupeSongs([...local.songs.map((x) => x.s), ...remoteSongs]);
  const songs = mergedSongObjs.map((s) => {
    const sc = Math.max(score(s.title, q), score(s.artist, q) * 0.9, 25);
    return { s, sc };
  });

  const seenArtist = new Set();
  const artists = [];
  for (const a of [...local.artists.map((x) => x.a), ...remoteArtists]) {
    const k = a.name.toLowerCase();
    if (seenArtist.has(k)) continue;
    seenArtist.add(k);
    artists.push({ a, sc: Math.max(score(a.name, q), 20) });
  }

  const isLoading = remote.loading && remote.q === q;

  if (!songs.length && !artists.length) {
    return (
      <main className="content" id="main" tabIndex={-1}>
        <div className="no-results">
          <h2>{isLoading ? `Searching worldwide for "${query}"...` : `No results found for "${query}"`}</h2>
          {!isLoading && <p>Please make sure your words are spelled correctly, or use fewer or different keywords.</p>}
        </div>
      </main>
    );
  }

  // The best match overall is the "Top result"
  const topSong = songs[0], topArtist = artists[0];
  const songWins = topSong && (!topArtist || topSong.sc >= topArtist.sc);
  const queueList = mergedSongObjs;

  return (
    <main className="content" id="main" tabIndex={-1}>
      <div className="chips">
        {["all", "songs", "artists"].map((f) => (
          <button key={f} type="button" className={"chip" + (filter === f ? " active" : "")} onClick={() => setFilter(f)}>
            {f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
        {isLoading && <span className="sr-status">Searching worldwide...</span>}
      </div>

      {filter === "all" && (
        <>
          <div className="sr-top">
            <section>
              <h2 className="sr-title">Top result</h2>
              {songWins ? (
                <div className="top-result" role="button" tabIndex={0} onClick={() => player.playSong(topSong.s, queueList)} onKeyDown={onKey(() => player.playSong(topSong.s, queueList))}>
                  <img src={topSong.s.img} alt="" /><strong>{topSong.s.title}</strong>
                  <p>{topSong.s.artist} <span className="pill">Song</span></p>
                </div>
              ) : (
                <div className="top-result" role="button" tabIndex={0} onClick={() => setQuery(topArtist.a.name)} onKeyDown={onKey(() => setQuery(topArtist.a.name))}>
                  <img className="round" src={topArtist.a.img} alt="" /><strong>{topArtist.a.name}</strong>
                  <p><span className="pill">Artist</span></p>
                </div>
              )}
            </section>
            {songs.length > 0 && (
              <section><h2 className="sr-title">Songs</h2>{songs.slice(0, 5).map(({ s }) => <SongRow key={s.audio} s={s} isPlaying={isPlaying(s)} onPlay={() => player.playSong(s, queueList)} isLiked={liked.includes(s.audio)} onLike={onLike ? () => onLike(s) : undefined} />)}</section>
            )}
          </div>
          {artists.length > 0 && (
            <section><h2 className="sr-title">Artists</h2>
              <div className="sr-artists">{artists.slice(0, 8).map(({ a }) => <SearchArtistCard key={a.name} a={a} onPick={() => setQuery(a.name)} />)}</div></section>
          )}
        </>
      )}
      {filter === "songs" && <section>{songs.map(({ s }) => <SongRow key={s.audio} s={s} isPlaying={isPlaying(s)} onPlay={() => player.playSong(s, queueList)} isLiked={liked.includes(s.audio)} onLike={onLike ? () => onLike(s) : undefined} />)}</section>}
      {filter === "artists" && <section><div className="sr-artists wrap">{artists.map(({ a }) => <SearchArtistCard key={a.name} a={a} onPick={() => setQuery(a.name)} />)}</div></section>}
    </main>
  );
}
