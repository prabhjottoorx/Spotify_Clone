import { useEffect, useState } from "react";

const KEY = "beatboxStarted";

// Shows the Start button first, then a 4-second loading screen, then the home page.
export default function StartGate({ children }) {
  const [stage, setStage] = useState(() => {
    try {
      return sessionStorage.getItem(KEY) ? "ready" : "start";
    } catch {
      return "start";
    }
  });

  useEffect(() => {
    if (stage !== "loading") return;
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {
        /* ignore */
      }
      setStage("ready");
    }, 4000);
    return () => clearTimeout(timer);
  }, [stage]);

  if (stage === "ready") return children;

  if (stage === "loading") {
    return (
      <main className="loading-screen">
        <img src="logo.svg" alt="BeatBox" width="72" height="72" style={{ marginBottom: 24 }} />
        <div className="loading-spinner" role="status" aria-label="Loading" />
        <h2>Loading BeatBox...</h2>
      </main>
    );
  }

  return (
    <main className="start-screen">
      <div className="start-container">
        <img className="start-logo" src="logo.svg" alt="BeatBox" width="110" height="110" />
        <button type="button" className="start-btn" onClick={() => setStage("loading")}>
          Open BeatBox
        </button>
      </div>
    </main>
  );
}
