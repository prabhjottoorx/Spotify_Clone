# BeatBox – React home page

The BeatBox home page (`index.html`) is now built with **React 18** and **Vite**.
All the other pages (login, signup, Premium, checkout, Support, About ...) are the
same static HTML pages as before and live in the `public/` folder.

## How to run

You need Node.js (https://nodejs.org, the LTS version).

```bash
npm install        # downloads React and Vite (only the first time)
npm run dev        # starts the site, open the link it prints (http://localhost:5173)
npm run build      # makes the final site in the "dist" folder
npm run preview    # tries the built site
```

## What is where

```
index.html            the one page React fills in  (<div id="root">)
src/main.jsx          starts React
src/App.jsx           the home page: puts all the components together
src/data.js           songs, albums, artists and charts (add new songs here)
src/styles.css        all the styles
src/components/
  Navbar.jsx          top bar: search box, links, profile menu, hamburger menu
  Sidebar.jsx         "Your Library" panel
  Cards.jsx           SongCard, ArtistCard, ChartCard and the scrolling row
  Player.jsx          the player bar (play, seek, shuffle, repeat, queue, like, volume)
  SearchView.jsx      search results and the "Browse all" grid
  Footer.jsx          page footer and the "Sign up free" bar
src/hooks/
  usePlayer.js        all the audio logic in one custom hook
  useUser.js          who is logged in
  useLiked.js         liked songs
public/               the other pages (login.html, premium.html, support.html ...)
public/classic.html   the earlier plain-JavaScript home page, with the extra features below
```

## React ideas used (good to mention in the viva)

- **Components and props**: each part of the page is a function that returns JSX
  (`<SongCard song={...} onPlay={...} />`).
- **State with `useState`**: the search text, which view is open, menus open or
  closed, the current song, volume, shuffle ...
- **Effects with `useEffect`**: closing menus when you click outside, connecting the
  `<audio>` element to state, keyboard shortcuts.
- **Refs with `useRef`**: the scrolling rows and the always-fresh values used inside
  audio events.
- **Custom hooks**: `usePlayer`, `useUser` and `useLiked` keep the logic out of the
  components.
- **Lists and keys**: `songs.map(song => <SongCard key={song.audio} ... />)`.
- **Conditional rendering**: logged-in vs logged-out buttons, the player bar only
  shows once a song is chosen.

## Still on the classic page

These need a lot of extra code and still run in `public/classic.html`. The React home
page links to them, so they open when you click: creating playlists, folders and
Blends, the Liked Songs page, artist / song / chart pages, "Show all" pages and the
Podcasts page. Links such as `index.html#profile` forward there automatically.

## Songs

Put mp3 files in `public/audio/` and add an entry to `src/data.js`.
