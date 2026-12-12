import { useEffect, useMemo, useState } from "react";
import { classic, go } from "../utils";

// Reads the playlists the user made on the classic page (read-only here)
function readLibrary(user) {
  if (!user) return { playlists: [], folders: [], liked: 0 };
  try {
    const lib = JSON.parse(localStorage.getItem("beatboxLibrary:" + user.email)) || {};
    const liked = JSON.parse(localStorage.getItem("beatboxLiked:" + user.email)) || [];
    const allPlaylists = lib.playlists || [];
    return {
      playlists: allPlaylists.filter((p) => !p.folder),
      folders: (lib.folders || []).map((f) => ({
        ...f,
        count: allPlaylists.filter((p) => p.folder === f.id).length,
      })),
      liked: Array.isArray(liked) ? liked.length : 0,
    };
  } catch {
    return { playlists: [], folders: [], liked: 0 };
  }
}

// "Your Library" panel on the left.  Props: user, onToast, likedCount, onOpenLiked
export default function Sidebar({ user, onToast, likedCount, onOpenLiked }) {
  const [collapsed, setCollapsed] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const lib = useMemo(() => readLibrary(user), [user]);
  const totalLiked = typeof likedCount === "number" ? likedCount : lib.liked;
  const hasItems = lib.playlists.length > 0 || lib.folders.length > 0;
  const showLibraryList = !!user || totalLiked > 0;

  useEffect(() => {
    if (!createOpen) return;
    const click = (e) => {
      if (!e.target.closest(".create-menu, .create-btn")) setCreateOpen(false);
    };
    const esc = (e) => { if (e.key === "Escape") setCreateOpen(false); };
    document.addEventListener("click", click);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", click); document.removeEventListener("keydown", esc); };
  }, [createOpen]);

  // Creating playlists is done on the classic page
  const create = () => {
    setCreateOpen(false);
    if (!user) onToast("Log in to create and share playlists.");
    else go(classic("library"));
  };

  return (
    <aside className={"sidebar" + (collapsed ? " collapsed" : "")} aria-label="Your Library">
      <div className="library-header">
        <div className="lib-title">
          <button
            type="button"
            className="lib-toggle"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand Your Library" : "Collapse Your Library"}
            onClick={() => setCollapsed((c) => !c)}
          >
            <i className="fa-solid fa-book-open" />
          </button>
          <h3>Your Library</h3>
        </div>
        <button type="button" className={"create-btn" + (createOpen ? " open" : "")} aria-haspopup="true" aria-expanded={createOpen} onClick={() => setCreateOpen((o) => !o)}>
          <i className={"fa-solid " + (createOpen ? "fa-xmark" : "fa-plus")} /> Create
        </button>
      </div>

      <div className={"create-menu" + (createOpen ? " show" : "")} role="menu">
        {[["fa-music", "Playlist", "Create a playlist with songs or episodes"],
          ["fa-circle-half-stroke", "Blend", "Combine your friends' tastes into a playlist"],
          ["fa-folder", "Folder", "Organize your playlists"]].map(([icon, title, sub]) => (
          <button key={title} type="button" className="create-item" role="menuitem" onClick={create}>
            <span className="ci-icon"><i className={"fa-solid " + icon} /></span>
            <span><strong>{title}</strong><span className="sub">{sub}</span></span>
          </button>
        ))}
      </div>

      <div className="side-scroll">
        {showLibraryList && (
          <div className="library-list">
            <button
              type="button"
              className="lib-item"
              onClick={() => (onOpenLiked ? onOpenLiked() : go(classic("liked")))}
            >
              <span className="lib-cover liked-cover"><i className="fa-solid fa-heart" /></span>
              <span className="lib-text"><strong>Liked Songs</strong><em>Playlist • {totalLiked} {totalLiked === 1 ? "song" : "songs"}</em></span>
            </button>
            {user && lib.folders.map((f) => (
              <a key={f.id} className="lib-item" href={classic("folder/" + f.id)} style={{ textDecoration: "none" }}>
                <span className="lib-cover"><i className="fa-solid fa-folder" /></span>
                <span className="lib-text"><strong>{f.name}</strong><em>Folder • {f.count} {f.count === 1 ? "playlist" : "playlists"}</em></span>
              </a>
            ))}
            {user && lib.playlists.map((p) => (
              <a key={p.id} className="lib-item" href={classic("playlist/" + p.id)} style={{ textDecoration: "none" }}>
                <span className="lib-cover"><i className={"fa-solid " + (p.blend ? "fa-circle-half-stroke" : "fa-music")} /></span>
                <span className="lib-text"><strong>{p.name}</strong><em>{p.blend ? "Blend" : "Playlist"} • {p.songs.length} {p.songs.length === 1 ? "song" : "songs"}</em></span>
              </a>
            ))}
          </div>
        )}

        {!hasItems && (
          <div className="side-box">
            <h3>Create your first playlist</h3>
            <p>It's easy, we'll help you</p>
            <button type="button" onClick={create}>Create playlist</button>
          </div>
        )}

        <div className="side-box">
          <h3>Let's find some podcasts to follow</h3>
          <p>We'll keep you updated on new episodes</p>
          <button type="button" onClick={() => go(classic("podcasts"))}>Browse podcasts</button>
        </div>
      </div>

      <div className="side-footer">
        <div>
          <a href="info.html?page=legal">Legal</a>
          <a href="info.html?page=safety">Safety & Privacy Center</a>
          <a href="info.html?page=privacy">Privacy Policy</a>
          <a href="info.html?page=cookies">Cookies</a>
        </div>
        <div>
          <a href="info.html?page=ads">About Ads</a>
          <a href="info.html?page=accessibility">Accessibility</a>
        </div>
        <a href="info.html?page=cookies" className="cookies-solo">Cookies</a>
        <button type="button" className="language" onClick={() => onToast("English is the only language available right now.")}><i className="fa-solid fa-globe" /> English</button>
      </div>
    </aside>
  );
}
