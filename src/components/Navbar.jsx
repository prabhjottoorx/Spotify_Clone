import { useEffect, useState } from "react";
import { logout } from "../hooks/useUser";
import { classic } from "../utils";

// Top bar: logo, home button, search box, links, login / profile, hamburger.
// Props: user (or null), query (search text), onQuery, onClear, onHome, onBrowse
export default function Navbar({ user, query, onQuery, onClear, onHome, onBrowse }) {
  const [menuOpen, setMenuOpen] = useState(false);       // mobile hamburger menu
  const [profileOpen, setProfileOpen] = useState(false); // profile dropdown

  // Close both menus when you click somewhere else or press Esc
  useEffect(() => {
    const click = (e) => {
      if (!e.target.closest(".hamburger, .hamburger-menu, .profile-btn, .profile-menu")) {
        setMenuOpen(false);
        setProfileOpen(false);
      }
    };
    const esc = (e) => { if (e.key === "Escape") { setMenuOpen(false); setProfileOpen(false); } };
    document.addEventListener("click", click);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", click); document.removeEventListener("keydown", esc); };
  }, []);

  const plan = user && user.plan !== "free";

  return (
    <>
      <header className="navbar" role="banner">
        <a className="logo" href="index.html" aria-label="BeatBox home">
          <img src="logo.svg" alt="" width="44" height="44" />
        </a>

        <button className="home-btn" aria-label="Home" onClick={onHome}>
          <i className="fa-solid fa-house" />
        </button>

        <div className="search-box">
          <i className="fa-solid fa-magnifying-glass" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && onClear()}
            placeholder="What do you want to play?"
            autoComplete="off"
            aria-label="Search songs and artists"
          />
          {query && (
            <button type="button" className="search-clear" aria-label="Clear search" onClick={onClear}>
              <i className="fa-solid fa-xmark" />
            </button>
          )}
          <span className="search-divider" />
          <button type="button" className="browse-btn" aria-label="Browse all" onClick={onBrowse}>
            <i className="fa-solid fa-box-archive" />
          </button>
        </div>

        <div className="nav-links">
          {plan ? (
            <a href="account.html" className="premium-btn active-premium">★ Premium Member</a>
          ) : (
            <a href="premium.html" className="premium-btn">Premium</a>
          )}
          <a href="support.html" className="support-btn">Support</a>
          <a href="download.html">Download</a>
          <span className="line" />
          <a href="download.html">
            <i className="fa-regular fa-circle-down" /> Install App
          </a>

          {/* Conditional rendering: different buttons for logged-in and logged-out users */}
          {user ? (
            <button
              className="profile-btn"
              style={{ display: "flex" }}
              aria-haspopup="true"
              aria-expanded={profileOpen}
              aria-label="Profile menu"
              onClick={() => setProfileOpen((o) => !o)}
            >
              <span>{user.name.charAt(0).toUpperCase()}</span>
            </button>
          ) : (
            <>
              <a href="signup.html">Sign up</a>
              <a href="login.html" className="login-btn">Log in</a>
            </>
          )}
        </div>

        <button
          type="button"
          className="hamburger"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="hamburgerMenu"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <i className={"fa-solid " + (menuOpen ? "fa-xmark" : "fa-bars")} />
        </button>
      </header>

      {profileOpen && user && (
        <div className="profile-menu" role="menu">
          <div className="pm-user">{user.name} · {plan ? "Premium" : "BeatBox Free"}</div>
          <a href="account.html" role="menuitem">Account <i className="fa-solid fa-arrow-up-right-from-square" /></a>
          <a href={classic("profile")} role="menuitem">Profile</a>
          <a href={plan ? "account.html" : "premium.html"} role="menuitem">
            {plan ? "Manage plan" : "Upgrade to Premium"} <i className="fa-solid fa-arrow-up-right-from-square" />
          </a>
          <a href="support.html" role="menuitem">Support <i className="fa-solid fa-arrow-up-right-from-square" /></a>
          <a href="download.html" role="menuitem">Download <i className="fa-solid fa-arrow-up-right-from-square" /></a>
          <hr />
          <button type="button" role="menuitem" onClick={logout}>Log out</button>
        </div>
      )}

      <div className={"hamburger-menu" + (menuOpen ? " active" : "")} id="hamburgerMenu">
        {[["premium.html", "Premium"], ["support.html", "Support"], ["download.html", "Download"],
          ...(user ? [["account.html", "Account"], [classic("profile"), "Profile"]] : [["signup.html", "Sign up"], ["login.html", "Log in"]]),
        ].map(([href, label]) => (
          <a key={label} href={href} onClick={() => setMenuOpen(false)}>
            <span>{label}</span><span>↗</span>
          </a>
        ))}
        {user && <a href="#" onClick={(e) => { e.preventDefault(); setMenuOpen(false); logout(); }}><span>Log out</span><span /></a>}
      </div>
    </>
  );
}
