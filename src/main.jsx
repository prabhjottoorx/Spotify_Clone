import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import StartGate from "./components/StartGate.jsx";
import "./styles.css";

// Links such as index.html#artist/... or index.html#profile belong to the
// pages that are not rebuilt in React yet, so forward them to classic.html.
if (/^#(song|artist|chart|showall|playlist|folder|liked|library|profile|podcasts)/.test(window.location.hash)) {
  window.location.replace("classic.html" + window.location.hash);
} else {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <StartGate>
        <App />
      </StartGate>
    </React.StrictMode>
  );
}
