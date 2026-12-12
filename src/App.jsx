import { useEffect, useMemo, useRef, useState } from "react";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import Player from "./components/Player";
import SearchView from "./components/SearchView";
import { ArtistCard, ChartCard, ScrollRow, SongCard } from "./components/Cards";
import { PageFooter, SignupBar } from "./components/Footer";
import usePlayer from "./hooks/usePlayer";
import useUser from "./hooks/useUser";
import useLiked from "./hooks/useLiked";
import { dedupeSongs, fetchAudiusTrending, fetchTopSongs } from "./api/musicApi";
import { albums, allSongs, artists, chartSongs, charts, trending } from "./data";
import { classic, go, onKey } from "./utils";

// A titled row on the home page
function Section({ title, onMore, children }) {
  return (
    <section>
      <div className="section-header">
        <h2>{title}</h2>
        {onMore && (
          <a href="#showall" onClick={(e) => { e.preventDefault(); onMore(); }}>Show all</a>
        )}
      </div>
      {children}
    </section>
  );
}

export default function App() {
  const user = useUser();                 // who is logged in (or null)
  const [worldSongs, setWorldSongs] = useState({ global: [], india: [], uk: [], audius: [], loading: true });

  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      fetchTopSongs("us", 50),
      fetchTopSongs("in", 50),
      fetchTopSongs("gb", 50),
      fetchAudiusTrending(50),
    ]).then(([us, ind, gb, aud]) => {
      if (!alive) return;
      setWorldSongs({
        global: us.status === "fulfilled" ? us.value : [],
        india: ind.status === "fulfilled" ? ind.value : [],
        uk: gb.status === "fulfilled" ? gb.value : [],
        audius: aud.status === "fulfilled" ? aud.value : [],
        loading: false,
      });
    });
    return () => { alive = false; };
  }, []);

  const trendingList = useMemo(() => dedupeSongs([...trending, ...worldSongs.india]), [worldSongs.india]);
  const albumList = useMemo(() => dedupeSongs([...albums, ...worldSongs.uk]), [worldSongs.uk]);
  const globalList = useMemo(() => dedupeSongs(worldSongs.global), [worldSongs.global]);
  const audiusList = useMemo(() => dedupeSongs(worldSongs.audius), [worldSongs.audius]);

  const artistList = useMemo(() => {
    const seen = new Set(artists.map((a) => a.name.toLowerCase()));
    const extra = [];
    for (const s of [...worldSongs.india, ...worldSongs.global, ...worldSongs.audius]) {
      const name = (s.artist || "").trim();
      const key = name.toLowerCase();
      if (!name || seen.has(key)) continue;
      seen.add(key);
      extra.push({ name, img: s.img, isExternal: true });
      if (extra.length >= 18) break;
    }
    return [...artists, ...extra];
  }, [worldSongs]);

  const catalog = useMemo(
    () => dedupeSongs([...allSongs, ...worldSongs.india, ...worldSongs.global, ...worldSongs.uk, ...worldSongs.audius]),
    [worldSongs]
  );

  const player = usePlayer(catalog);      // the music player (a custom hook)
  const [liked, toggleLike, likedSongs] = useLiked(user, catalog);
  const [view, setView] = useState("home"); // "home", "search", "showall", or "liked"
  const [showAllKey, setShowAllKey] = useState("trending");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef();

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  };

  const handleLike = (song) => {
    if (!song) return;
    const added = toggleLike(song);
    showToast(added ? "Added to Liked Songs" : "Removed from Liked Songs");
  };

  // Show player errors (for example a missing mp3) as a message
  useEffect(() => { if (player.error) showToast(player.error); }, [player.error]);

  // Space bar plays or pauses
  useEffect(() => {
    const onSpace = (e) => {
      if (e.code === "Space" && player.current && !e.target.closest("input, textarea, select, button, a, [role='button']")) {
        e.preventDefault();
        player.toggle();
      }
    };
    window.addEventListener("keydown", onSpace);
    return () => window.removeEventListener("keydown", onSpace);
  }, [player.current, player.toggle]);

  // Typing in the search box switches to the search view
  const changeQuery = (text) => { setQuery(text); setView("search"); };
  const clearSearch = () => setQuery("");
  const goHome = () => { setQuery(""); setView("home"); };
  const openShowAll = (key) => { setShowAllKey(key); setView("showall"); };
  const openLiked = () => { setQuery(""); setView("liked"); };

  const playing = (song) => !!(player.current && player.current.audio === song.audio && player.playing);
  const playChart = (i) => {
    const liveChart = i % 2 === 0 ? globalList : trendingList;
    const list = liveChart.length ? liveChart : chartSongs(i);
    player.playSong(list[0], list);
  };

  const likedPlaying = !!(player.playing && player.current && likedSongs.some((s) => s.audio === player.current.audio));
  const toggleLikedList = () => {
    if (!likedSongs.length) return;
    if (player.current && likedSongs.some((s) => s.audio === player.current.audio)) player.toggle();
    else player.playSong(likedSongs[0], likedSongs);
  };

  const showAllMeta = {
    trending: { title: `Trending songs (${trendingList.length})`, kind: "songs", items: trendingList },
    artists: { title: `Popular artists (${artistList.length})`, kind: "artists", items: artistList },
    albums: { title: `Popular albums and singles (${albumList.length})`, kind: "songs", items: albumList },
    global: { title: `Worldwide Top Hits (${globalList.length})`, kind: "songs", items: globalList },
    audius: { title: `Full-Length Global Tracks (${audiusList.length})`, kind: "songs", items: audiusList },
    charts: { title: "Featured Charts", kind: "charts", items: charts },
  };
  const activeAll = showAllMeta[showAllKey] || showAllMeta.trending;

  return (
    <>
      <a className="skip-link" href="#main">Skip to main content</a>

      <Navbar user={user} query={query} onQuery={changeQuery} onClear={clearSearch} onHome={goHome} onBrowse={() => { setQuery(""); setView("search"); }} />

      <div className="layout">
        <Sidebar user={user} onToast={showToast} likedCount={likedSongs.length} onOpenLiked={openLiked} />

        {view === "search" ? (
          <SearchView query={query} setQuery={changeQuery} player={player} catalog={catalog} liked={liked} onLike={handleLike} />
        ) : view === "liked" ? (
          <main className="content" id="main" tabIndex={-1}>
            <div className="playlist-header pg-hero" style={{ background: "linear-gradient(transparent, rgba(0, 0, 0, 0.5)), #4a2fa0" }}>
              <div className="playlist-cover liked-cover"><i className="fa-solid fa-heart" /></div>
              <div className="pg-info">
                <span className="pg-kind">Playlist</span>
                <h1>Liked Songs</h1>
                <p className="pg-meta">{user ? user.name : "Your Library"} • {likedSongs.length} {likedSongs.length === 1 ? "song" : "songs"}</p>
              </div>
            </div>

            <div className="pg-bar">
              {likedSongs.length > 0 && (
                <button type="button" className="pg-play" aria-label={likedPlaying ? "Pause Liked Songs" : "Play Liked Songs"} onClick={toggleLikedList}>
                  <i className={"fa-solid " + (likedPlaying ? "fa-pause" : "fa-play")} />
                </button>
              )}
              <button type="button" className="btn-add" onClick={goHome}>← Back to Home</button>
            </div>

            {likedSongs.length > 0 ? (
              <div className="trk-list">
                {likedSongs.map((s, idx) => (
                  <div
                    key={s.audio}
                    className={"trk-row" + (playing(s) ? " playing" : "")}
                    tabIndex={0}
                    role="button"
                    aria-label={`Play ${s.title}`}
                    onClick={() => player.playSong(s, likedSongs)}
                    onKeyDown={onKey(() => player.playSong(s, likedSongs))}
                  >
                    <span className="trk-n">
                      <b>{idx + 1}</b>
                      <i className={"fa-solid " + (playing(s) ? "fa-pause" : "fa-play")} />
                    </span>
                    <img src={s.img || "logo.svg"} alt="" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "logo.svg"; }} />
                    <span className="trk-text">
                      <strong>{s.title}</strong>
                      <span className="trk-artist" onClick={(e) => { e.stopPropagation(); changeQuery(s.artist); }}>{s.artist}</span>
                    </span>
                    <span className="trk-acts" style={{ opacity: 1 }}>
                      <button
                        type="button"
                        className="trk-act liked-heart"
                        aria-label={`Remove ${s.title} from Liked Songs`}
                        title="Remove from Liked Songs"
                        onClick={(e) => { e.stopPropagation(); handleLike(s); }}
                      >
                        <i className="fa-solid fa-heart" />
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">
                <h3>Songs you like will appear here</h3>
                <p>Save songs by tapping the heart icon on any song card, search result, or the player bar.</p>
                <button type="button" className="btn-add" onClick={goHome}>Find songs</button>
              </div>
            )}

            <PageFooter />
          </main>
        ) : view === "showall" ? (
          <main className="content" id="main" tabIndex={-1}>
            <div className="section-header">
              <h2>{activeAll.title}</h2>
              <a href="#home" onClick={(e) => { e.preventDefault(); goHome(); }}>← Back to Home</a>
            </div>
            <div className="gc-grid">
              {activeAll.kind === "songs" && activeAll.items.map((s) => (
                <SongCard
                  key={s.audio}
                  song={s}
                  isPlaying={playing(s)}
                  isLiked={liked.includes(s.audio)}
                  onLike={() => handleLike(s)}
                  onPlay={() => player.playSong(s, activeAll.items)}
                  onArtistClick={changeQuery}
                />
              ))}
              {activeAll.kind === "artists" && activeAll.items.map((a) => (
                <ArtistCard key={a.name} artist={a} onArtistClick={changeQuery} />
              ))}
              {activeAll.kind === "charts" && activeAll.items.map((c, i) => (
                <ChartCard key={c.cls} chart={c} index={i} onPlay={() => playChart(i)} />
              ))}
            </div>
            <PageFooter />
          </main>
        ) : (
          <main className="content" id="main" tabIndex={-1}>
            {worldSongs.loading && (
              <p className="muted" style={{ marginBottom: 14 }}>Loading worldwide songs...</p>
            )}

            {likedSongs.length > 0 && (
              <Section title="Liked Songs" onMore={openLiked}>
                <ScrollRow className="card-container">
                  {likedSongs.map((s) => (
                    <SongCard
                      key={s.audio}
                      song={s}
                      isPlaying={playing(s)}
                      isLiked
                      onLike={() => handleLike(s)}
                      onPlay={() => player.playSong(s, likedSongs)}
                      onArtistClick={changeQuery}
                    />
                  ))}
                </ScrollRow>
              </Section>
            )}

            <Section title="Trending songs" onMore={() => openShowAll("trending")}>
              <ScrollRow className="card-container">
                {trendingList.map((s) => (
                  <SongCard
                    key={s.audio}
                    song={s}
                    isPlaying={playing(s)}
                    isLiked={liked.includes(s.audio)}
                    onLike={() => handleLike(s)}
                    onPlay={() => player.playSong(s, trendingList)}
                    onArtistClick={changeQuery}
                  />
                ))}
              </ScrollRow>
            </Section>

            <Section title="Popular artists" onMore={() => openShowAll("artists")}>
              <ScrollRow className="artist-container">
                {artistList.map((a) => <ArtistCard key={a.name} artist={a} onArtistClick={changeQuery} />)}
              </ScrollRow>
            </Section>

            <Section title="Popular albums and singles" onMore={() => openShowAll("albums")}>
              <ScrollRow className="card-container">
                {albumList.map((s) => (
                  <SongCard
                    key={s.audio}
                    song={s}
                    isPlaying={playing(s)}
                    isLiked={liked.includes(s.audio)}
                    onLike={() => handleLike(s)}
                    onPlay={() => player.playSong(s, albumList)}
                    onArtistClick={changeQuery}
                  />
                ))}
              </ScrollRow>
            </Section>

            {globalList.length > 0 && (
              <Section title="Worldwide Top Hits" onMore={() => openShowAll("global")}>
                <ScrollRow className="card-container">
                  {globalList.map((s) => (
                    <SongCard
                      key={s.audio}
                      song={s}
                      isPlaying={playing(s)}
                      isLiked={liked.includes(s.audio)}
                      onLike={() => handleLike(s)}
                      onPlay={() => player.playSong(s, globalList)}
                      onArtistClick={changeQuery}
                    />
                  ))}
                </ScrollRow>
              </Section>
            )}

            {audiusList.length > 0 && (
              <Section title="Full-Length Global Tracks" onMore={() => openShowAll("audius")}>
                <ScrollRow className="card-container">
                  {audiusList.map((s) => (
                    <SongCard
                      key={s.audio}
                      song={s}
                      isPlaying={playing(s)}
                      isLiked={liked.includes(s.audio)}
                      onLike={() => handleLike(s)}
                      onPlay={() => player.playSong(s, audiusList)}
                      onArtistClick={changeQuery}
                    />
                  ))}
                </ScrollRow>
              </Section>
            )}

            <Section title="Featured Charts" onMore={() => openShowAll("charts")}>
              <ScrollRow className="chart-container">
                {charts.map((c, i) => <ChartCard key={c.cls} chart={c} index={i} onPlay={() => playChart(i)} />)}
              </ScrollRow>
            </Section>

            <PageFooter />
          </main>
        )}
      </div>

      {!user && <SignupBar />}

      <Player player={player} isLiked={!!player.current && liked.includes(player.current.audio)}
        onLike={() => handleLike(player.current)} />

      <nav className="bottom-nav" aria-label="Mobile navigation">
        <button className={view === "home" ? "active" : ""} onClick={goHome}><i className="fa-solid fa-house" /><span>Home</span></button>
        <button className={view === "search" ? "active" : ""} onClick={() => { setQuery(""); setView("search"); }}><i className="fa-solid fa-magnifying-glass" /><span>Search</span></button>
        <button className={view === "liked" ? "active" : ""} onClick={() => (user ? go(classic("library")) : openLiked())}><i className="fa-solid fa-book-open" /><span>{user ? "Your Library" : "Liked"}</span></button>
      </nav>

      <div className={"toast" + (toast ? " show" : "")} role="status">{toast}</div>
    </>
  );
}
