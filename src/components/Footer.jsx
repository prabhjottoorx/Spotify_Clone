// The footer at the bottom of the home page
export function PageFooter() {
  const columns = [
    ["Company", [["About", "about.html"], ["Jobs", "info.html?page=jobs"], ["For the Record", "info.html?page=record"]]],
    ["Communities", [["For Artists", "info.html?page=artists"], ["Developers", "info.html?page=developers"], ["Advertising", "info.html?page=advertising"]]],
    ["Useful links", [["Support", "support.html"], ["Free Mobile App", "download.html"], ["Popular by Country", "info.html?page=popular"]]],
    ["BeatBox Plans", [["Premium Standard", "premium.html"], ["Premium Platinum", "premium.html"], ["Premium Student", "premium.html"]]],
  ];
  return (
    <footer>
      {columns.map(([title, links]) => (
        <div className="footer-column" key={title}>
          <h3>{title}</h3>
          {links.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
        </div>
      ))}
    </footer>
  );
}

// The pink bar for visitors who are not logged in
export function SignupBar() {
  return (
    <div className="signup-bar">
      <div>
        <strong>Preview of BeatBox</strong>
        <p>Sign up to get unlimited songs and podcasts with occasional ads. No credit card needed.</p>
      </div>
      <button onClick={() => (window.location.href = "signup.html")}>Sign up free</button>
    </div>
  );
}
