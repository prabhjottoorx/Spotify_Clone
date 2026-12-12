// Small helpers shared by several components
export const enc = encodeURIComponent;

// Makes a div with role="button" work with the keyboard (Enter or Space)
export const onKey = (fn) => (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    fn(e);
  }
};

export const formatTime = (sec) => {
  if (!isFinite(sec) || sec < 0) return "0:00";
  return Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0");
};

// Pages that are not part of the React home page live in classic.html
export const classic = (hash) => "classic.html#" + hash;
export const go = (url) => { window.location.href = url; };
