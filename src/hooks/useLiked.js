import { useEffect, useMemo, useState } from "react";

function readArray(key) {
  try {
    const parsed = key ? JSON.parse(localStorage.getItem(key)) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readMeta(key) {
  try {
    const parsed = key ? JSON.parse(localStorage.getItem(key)) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

// Liked songs are saved per user (or guest), in the same key the classic page uses
export default function useLiked(user, catalog = []) {
  const suffix = user ? user.email : "guest";
  const key = "beatboxLiked:" + suffix;
  const metaKey = "beatboxLikedMeta:" + suffix;

  const [liked, setLiked] = useState(() => readArray(key));
  const [meta, setMeta] = useState(() => readMeta(metaKey));

  // Re-sync if user changes
  useEffect(() => {
    setLiked(readArray(key));
    setMeta(readMeta(metaKey));
  }, [key, metaKey]);

  const toggle = (songOrId) => {
    const id = typeof songOrId === "string" ? songOrId : songOrId && songOrId.audio;
    if (!id) return false;

    const already = liked.includes(id);
    const next = already ? liked.filter((x) => x !== id) : [...liked, id];
    setLiked(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* storage full or blocked */
    }

    if (!already) {
      const songObj =
        (typeof songOrId === "object" && songOrId) ||
        catalog.find((s) => s.audio === id);
      if (songObj) {
        const nextMeta = {
          ...meta,
          [id]: {
            title: songObj.title,
            artist: songObj.artist,
            img: songObj.img,
            audio: songObj.audio,
            isExternal: !!songObj.isExternal,
          },
        };
        setMeta(nextMeta);
        try {
          localStorage.setItem(metaKey, JSON.stringify(nextMeta));
        } catch {
          /* ignore */
        }
      }
    }
    return !already;
  };

  const likedSongs = useMemo(() => {
    const byAudio = new Map(catalog.map((s) => [s.audio, s]));
    return liked
      .map((id) => byAudio.get(id) || meta[id])
      .filter((s) => s && s.audio);
  }, [liked, meta, catalog]);

  return [liked, toggle, likedSongs];
}
