import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { classic, enc, go, onKey } from "../utils";

const imgFallback = (e) => {
  e.currentTarget.onerror = null;
  e.currentTarget.src = "logo.svg";
};

// A horizontal row of cards with left / right arrow buttons (uses a ref + state)
export function ScrollRow({ className, children }) {
  const row = useRef(null);
  const [edge, setEdge] = useState({ left: true, right: false });

  const update = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const left = el.scrollLeft <= 4;
    const right = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setEdge((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(update, [children, update]);
  useEffect(() => {
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);
  const scroll = (dir) => row.current.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div className="row-wrap">
      <div className={className} ref={row} onScroll={update}>{children}</div>
      {!edge.left && <button type="button" className="row-arrow left" aria-label="Scroll left" onClick={() => scroll(-1)}><i className="fa-solid fa-chevron-left" /></button>}
      {!edge.right && <button type="button" className="row-arrow right" aria-label="Scroll right" onClick={() => scroll(1)}><i className="fa-solid fa-chevron-right" /></button>}
    </div>
  );
}

// One song card.  Props: song, isPlaying, onPlay, onArtistClick, isLiked, onLike
export function SongCard({ song, isPlaying, onPlay, onArtistClick, isLiked, onLike }) {
  return (
    <div className={"music-card" + (isPlaying ? " playing" : "")}>
      <div className="image-box" role="button" tabIndex={0} aria-label={`Play ${song.title} by ${song.artist}`} onClick={onPlay} onKeyDown={onKey(onPlay)}>
        <img src={song.img || "logo.svg"} alt={`${song.title} cover art`} loading="lazy" onError={imgFallback} />
        {onLike && (
          <button
            type="button"
            className={"card-like" + (isLiked ? " on" : "")}
            aria-label={isLiked ? `Remove ${song.title} from Liked Songs` : `Add ${song.title} to Liked Songs`}
            aria-pressed={!!isLiked}
            onClick={(e) => { e.stopPropagation(); onLike(); }}
          >
            <i className={(isLiked ? "fa-solid" : "fa-regular") + " fa-heart"} />
          </button>
        )}
        <button type="button" className="play-btn" tabIndex={-1} aria-hidden="true">
          <i className={"fa-solid " + (isPlaying ? "fa-pause" : "fa-play")} />
        </button>
      </div>
      <h3>
        {song.isExternal ? (
          <a href="#play" onClick={(e) => { e.preventDefault(); onPlay(); }}>{song.title}</a>
        ) : (
          <a href={classic("song/" + enc(song.audio))}>{song.title}</a>
        )}
      </h3>
      <p>
        {song.isExternal && onArtistClick ? (
          <a href="#artist" onClick={(e) => { e.preventDefault(); onArtistClick(song.artist); }}>{song.artist}</a>
        ) : (
          <a href={classic("artist/" + enc(song.artist))}>{song.artist}</a>
        )}
      </p>
    </div>
  );
}

export function ArtistCard({ artist, onArtistClick }) {
  const open = () => {
    if (artist.isExternal && onArtistClick) onArtistClick(artist.name);
    else go(classic("artist/" + enc(artist.name)));
  };
  return (
    <div className="artist-card" role="link" tabIndex={0} aria-label={`${artist.name}, artist`} onClick={open} onKeyDown={onKey(open)}>
      <img src={artist.img || "logo.svg"} alt="" loading="lazy" onError={imgFallback} />
      <h3>{artist.name}</h3>
      <p>Artist</p>
    </div>
  );
}

export function ChartCard({ chart, index, onPlay }) {
  const open = () => go(classic("chart/" + index));
  const name = [...chart.lines, chart.accent].filter(Boolean).join(" ");
  return (
    <div className={"chart-card " + chart.cls} role="link" tabIndex={0} aria-label={`${name}, ${chart.sub}`} onClick={open} onKeyDown={onKey(open)}>
      <h1>
        {chart.lines.map((line, idx) => (<Fragment key={line + idx}>{line}<br /></Fragment>))}
        {chart.accent && <span>{chart.accent}</span>}
      </h1>
      <p>{chart.sub}</p>
      <button type="button" className="play-btn" aria-label={`Play ${name}`} onClick={(e) => { e.stopPropagation(); onPlay(); }}>
        <i className="fa-solid fa-play" aria-hidden="true" />
      </button>
    </div>
  );
}
