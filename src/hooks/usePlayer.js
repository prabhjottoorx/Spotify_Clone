import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "beatboxPlayer"; // same key as the classic page, so both remember the song

// All the music-player logic lives in this one custom hook.
// Components just call player.playSong(song), player.toggle(), player.next() ...
export default function usePlayer(allSongs) {
  const [audio] = useState(() => new Audio()); // one <audio> element for the whole app
  const [current, setCurrent] = useState(null);
  const [queue, setQueue] = useState(allSongs);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(0); // 0 = off, 1 = repeat all, 2 = repeat one
  const [error, setError] = useState("");

  // Audio events fire later, so they read the newest values from this ref
  const live = useRef({});
  live.current = { current, queue, shuffle, repeat, volume };
  const allSongsRef = useRef(allSongs);
  allSongsRef.current = allSongs;
  const history = useRef([]);
  const restored = useRef(false);
  const pendingSeek = useRef(0);

  const load = useCallback((song) => {
    pendingSeek.current = 0;
    setCurrent(song);
    setTime(0);
    setDuration(0);
    setError("");
    audio.src = song.audio;
    audio.play().catch(() => {});
  }, [audio]);

  const next = useCallback((auto = false) => {
    const { current: cur, queue: q, shuffle: sh, repeat: rep } = live.current;
    if (!q.length) return;
    if (auto && rep === 2) { audio.currentTime = 0; audio.play().catch(() => {}); return; }
    const i = cur ? q.findIndex((s) => s.audio === cur.audio) : -1;
    let target;
    if (sh && q.length > 1) {
      do { target = q[Math.floor(Math.random() * q.length)]; } while (cur && target.audio === cur.audio);
    } else {
      if (auto && rep === 0 && i === q.length - 1) { audio.pause(); audio.currentTime = 0; return; }
      target = q[(i + 1) % q.length];
    }
    if (cur) history.current.push(cur);
    load(target);
  }, [audio, load]);

  const prev = () => {
    const { current: cur, queue: q, shuffle: sh } = live.current;
    if (!q.length) return;
    if (audio.currentTime > 3) { audio.currentTime = 0; return; } // like Spotify
    if (sh && history.current.length) { load(history.current.pop()); return; }
    const idx = cur ? q.findIndex((s) => s.audio === cur.audio) : -1;
    load(q[idx <= 0 ? q.length - 1 : idx - 1]);
  };

  const toggle = useCallback(() => {
    if (live.current.current) {
      if (audio.paused) audio.play().catch(() => {});
      else audio.pause();
    }
  }, [audio]);

  // Play a song. "list" is the row it came from, so Next/Previous stay in that row.
  const playSong = (song, list = allSongsRef.current) => {
    if (live.current.current && song.audio === live.current.current.audio) { toggle(); return; }
    setQueue(list);
    load(song);
  };

  const seek = (sec) => {
    if (!isFinite(audio.duration)) return;
    audio.currentTime = sec;
    setTime(sec);
  };
  const setVolume = (v) => { audio.volume = v; setVolumeState(v); };

  const save = useCallback(() => {
    if (!restored.current) return;
    const { current: cur, shuffle: sh, repeat: rep } = live.current;
    const t = pendingSeek.current > 0 && audio.readyState < 1 ? pendingSeek.current : (audio.currentTime || 0);
    const songMeta = cur ? { title: cur.title, artist: cur.artist, img: cur.img, audio: cur.audio, isExternal: !!cur.isExternal } : null;
    try {
      localStorage.setItem(KEY, JSON.stringify({ id: cur ? cur.audio : null, song: songMeta, t, vol: audio.volume, shuffle: sh, repeat: rep }));
    } catch { /* ignore */ }
  }, [audio]);

  // Connect the audio element to React state (runs once)
  useEffect(() => {
    let lastSave = 0;
    const on = {
      timeupdate: () => { setTime(audio.currentTime); if (Date.now() - lastSave > 1500) { lastSave = Date.now(); save(); } },
      loadedmetadata: () => setDuration(audio.duration),
      play: () => setPlaying(true),
      pause: () => { setPlaying(false); save(); },
      ended: () => next(true),
      error: () => { if (audio.getAttribute("src")) { setPlaying(false); setError("Couldn’t play this song. Check that the file is in the audio folder."); } },
    };
    Object.entries(on).forEach(([name, fn]) => audio.addEventListener(name, fn));
    window.addEventListener("beforeunload", save);

    // Remember what was playing last time (paused, at the same spot)
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved) {
        if (typeof saved.vol === "number") { audio.volume = saved.vol; setVolumeState(saved.vol); }
        setShuffle(!!saved.shuffle);
        setRepeat(saved.repeat || 0);
        const song = allSongsRef.current.find((s) => s.audio === saved.id) || (saved.song && saved.song.audio === saved.id ? saved.song : null);
        if (song) {
          setCurrent(song);
          audio.src = song.audio;
          if (saved.t > 0) pendingSeek.current = saved.t;
          audio.addEventListener("loadedmetadata", () => {
            if (saved.t > 0 && saved.t < audio.duration) {
              audio.currentTime = saved.t;
              setTime(saved.t);
            }
            pendingSeek.current = 0;
          }, { once: true });
        }
      }
    } catch { /* ignore */ }
    restored.current = true;

    return () => {
      Object.entries(on).forEach(([name, fn]) => audio.removeEventListener(name, fn));
      window.removeEventListener("beforeunload", save);
    };
  }, [audio, next, save]);

  useEffect(() => { save(); }, [shuffle, repeat, volume, current, save]);

  return {
    current, queue, playing, time, duration, volume, shuffle, repeat, error,
    playSong, toggle, next: () => next(false), prev, seek, setVolume,
    toggleShuffle: () => setShuffle((s) => !s),
    cycleRepeat: () => setRepeat((r) => (r + 1) % 3),
  };
}
