import { useEffect, useRef, useState } from "react";
import { formatTime } from "../utils";

// The player bar at the bottom.  Props: player (from usePlayer), isLiked, onLike
export default function Player({ player, isLiked, onLike }) {
  const { current, queue, playing, time, duration, volume, shuffle, repeat } = player;
  const [queueOpen, setQueueOpen] = useState(false);
  const lastVolume = useRef(1);

  // Close the queue panel when you click anywhere else
  useEffect(() => {
    if (!queueOpen) return;
    const close = (e) => { if (!e.target.closest(".queue-panel, #pbQueue")) setQueueOpen(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [queueOpen]);

  if (!current) return null; // nothing to show until a song is chosen

  const pct = (value, max) => (max ? (value / max) * 100 : 0);
  const volumeIcon = volume === 0 ? "fa-volume-xmark" : volume < 0.5 ? "fa-volume-low" : "fa-volume-high";
  const mute = () => {
    if (volume > 0) { lastVolume.current = volume; player.setVolume(0); }
    else player.setVolume(lastVolume.current || 0.5);
  };
  const currentIdx = queue.findIndex((s) => s.audio === current.audio);
  const upcoming = shuffle ? queue.filter((s) => s.audio !== current.audio) : queue.slice(currentIdx >= 0 ? currentIdx + 1 : 0);

  return (
    <>
      <div className="player-bar show">
        <div className="pb-track">
          <img src={current.img} alt="" />
          <div className="pb-info">
            <strong>{current.title}</strong>
            <span>{current.artist}</span>
          </div>
          <button type="button" className={"pb-like" + (isLiked ? " on" : "")} aria-label="Like this song" aria-pressed={isLiked} onClick={onLike}>
            <i className={(isLiked ? "fa-solid" : "fa-regular") + " fa-heart"} />
          </button>
        </div>

        <div className="pb-center">
          <div className="pb-controls">
            <button type="button" id="pbShuffle" className={shuffle ? "on" : ""} aria-label="Shuffle" aria-pressed={shuffle} onClick={player.toggleShuffle}>
              <i className="fa-solid fa-shuffle" />
            </button>
            <button type="button" aria-label="Previous song" onClick={player.prev}><i className="fa-solid fa-backward-step" /></button>
            <button type="button" className="pb-main" aria-label={playing ? "Pause" : "Play"} onClick={player.toggle}>
              <i className={"fa-solid " + (playing ? "fa-pause" : "fa-play")} />
            </button>
            <button type="button" aria-label="Next song" onClick={player.next}><i className="fa-solid fa-forward-step" /></button>
            <button type="button" id="pbRepeat" className={(repeat > 0 ? "on" : "") + (repeat === 2 ? " one" : "")} aria-label={["Repeat off", "Repeat all", "Repeat one"][repeat]} onClick={player.cycleRepeat}>
              <i className="fa-solid fa-repeat" />
            </button>
          </div>
          <div className="pb-seek">
            <span>{formatTime(time)}</span>
            <input
              type="range" min="0" max={duration || 0} step="0.1" value={time} aria-label="Seek"
              style={{ "--pct": pct(time, duration) + "%" }}
              onChange={(e) => player.seek(+e.target.value)}
            />
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="pb-volume">
          <button type="button" id="pbQueue" className={queueOpen ? "on" : ""} aria-label="Queue" onClick={() => setQueueOpen((o) => !o)}>
            <i className="fa-solid fa-list" />
          </button>
          <button type="button" aria-label={volume === 0 ? "Unmute" : "Mute"} onClick={mute}><i className={"fa-solid " + volumeIcon} /></button>
          <input
            type="range" min="0" max="1" step="0.01" value={volume} aria-label="Volume"
            style={{ "--pct": pct(volume, 1) + "%" }}
            onChange={(e) => player.setVolume(+e.target.value)}
          />
        </div>
      </div>

      <div className="queue-panel" hidden={!queueOpen}>
        <h3>Queue</h3>
        <h4>Now playing</h4>
        <QueueRow song={current} now />
        <h4>Next up{shuffle ? " (random order)" : ""}</h4>
        {upcoming.length ? upcoming.map((s) => <QueueRow key={s.audio} song={s} onClick={() => player.playSong(s, queue)} />) : <p className="q-empty">Nothing else is queued.</p>}
      </div>
    </>
  );
}

function QueueRow({ song, now, onClick }) {
  return (
    <button type="button" className={"q-row" + (now ? " now" : "")} onClick={onClick}>
      <img src={song.img} alt="" />
      <span><strong>{song.title}</strong><em>{song.artist}</em></span>
    </button>
  );
}
