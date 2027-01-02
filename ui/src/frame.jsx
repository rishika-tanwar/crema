// What stays put around every page: top bar, footer, phone tabs, opening quote.
import { memo } from "react";

const Go = ({ to, route, page, own, children }) => (
  <a href={to} data-route={route} className={(own ? "a-own" : "") + (route === page ? " active" : "") || undefined} aria-current={route === page ? "page" : undefined}>{children}</a>
);

export const TopBar = memo(({ page }) => (
    <header className="topbar">
      <a className="brand" href="#/" aria-label="Crema home">
        <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true" style={{ stroke: "none" }}>
          <circle cx="24" cy="24" r="23" fill="#efe5d6" />
          <circle cx="24" cy="24" r="23" fill="none" stroke="#d9bf9f" strokeWidth="1.5" />
          <circle cx="24" cy="24" r="17" fill="#fcfaf6" stroke="#e8ddcf" strokeWidth="1" />
          <circle cx="24" cy="24" r="13.5" fill="#6f4e37" />
          <circle cx="24" cy="24" r="12" fill="#b07d52" />
          <path d="M24 31.5c-4.6-3-7.2-5.7-7.2-8.7a3.7 3.7 0 0 1 7.2-1.2 3.7 3.7 0 0 1 7.2 1.2c0 3-2.6 5.7-7.2 8.7Z" fill="#f7f1e8" />
          <path d="M41 24h4.2a2.6 2.6 0 0 1 0 5.2H40" fill="none" stroke="#d9bf9f" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <span className="brand-text">
          <span className="brand-name">Cr<i>e</i>ma</span>
          <span className="brand-sub">Cafes Worth the Sip</span>
        </span>
      </a>
      <nav className="nav" aria-label="Main">
        <Go to="#/" route="home" page={page}>Home</Go>
        <Go to="#/explore" route="explore" page={page} own>Explore</Go>
        <Go to="#/pass" route="pass" page={page}>Brew Pass</Go>
        <Go to="#/swipe" route="swipe" page={page}>Sip & Swipe</Go>
        <Go to="#/favourites" route="favourites" page={page}>My journal <span className="pill" id="favCount" hidden>0</span></Go>
      </nav>
      <button className="icon-btn quick-btn" id="quickBtn" type="button" aria-label="Search cafes, cities and dishes" aria-keyshortcuts="/ Control+K" title="Search">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <span>Search</span>
        <kbd aria-hidden="true">/</kbd>
      </button>
      <div className="topbar-right">
        <div className="sound-wrap">
          <button className="icon-btn sound-btn" id="soundBtn" type="button" aria-pressed="false" title="Cafe sounds" aria-label="Cafe sounds" aria-haspopup="true">
            <svg viewBox="0 0 24 24">
              <path d="M4 9v6h4l5 4V5L8 9H4Z" />
              <path className="wave" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
            </svg>
          </button>
          <div className="sound-bubble" id="soundInvite" role="dialog" aria-label="Café sounds" hidden>
            <button type="button" className="sb-text" id="soundInviteGo">
              <b>Dive into the café world</b>
              <small>Soft jazz and a busy espresso machine</small>
            </button>
            <button type="button" className="sb-x" id="soundInviteClose" aria-label="No thanks">×</button>
          </div>
        </div>
        <button className="icon-btn" id="themeBtn" type="button" aria-label="Light or dark mode" />
        <button className="profile-btn" id="profileBtn" aria-haspopup="true" />
      </div>
      <button className="icon-btn menu-btn" id="menuBtn" aria-label="Menu">
        <svg viewBox="0 0 24 24">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
    </header>
));

export const Footer = memo(() => (
    <footer className="site-footer">
      <div className="sf-inner">
        <div className="sf-brand">
          <b>Cr<i>e</i>ma</b>
          <p>Hand-picked cafes worth the trip, city by city across India.</p>
        </div>
        <nav aria-label="Cities" className="sf-cities">
          <h5>Cities</h5>
          <a href="#/explore?city=Jaipur&kind=all">Jaipur</a>
          <a href="#/explore?city=Delhi&kind=all">Delhi</a>
          <a href="#/explore?city=Mumbai&kind=all">Mumbai</a>
          <a href="#/explore?city=Pune&kind=all">Pune</a>
          <a href="#/explore?city=Goa&kind=all">Goa</a>
          <a href="#/explore?city=Bengaluru&kind=all">Bengaluru</a>
          <a href="#/explore?city=Hyderabad&kind=all">Hyderabad</a>
          <a href="#/explore?city=Chennai&kind=all">Chennai</a>
          <a href="#/explore?city=Kolkata&kind=all">Kolkata</a>
          <a href="#/explore?city=Chandigarh&kind=all">Chandigarh</a>
          <a href="#/explore?city=Ahmedabad&kind=all">Ahmedabad</a>
        </nav>
        <nav aria-label="Your Crema">
          <h5>Your Crema</h5>
          <a href="#/favourites">Journal & passport</a>
          <a href="#/" data-foot="moods">Mood finder</a>
          <a href="#/" data-foot="cities">Choose your city</a>
        </nav>
        <nav aria-label="Talk to us">
          <h5>Talk to us</h5>
          <a href="#/feedback">Send feedback</a>
          <a href="#/suggest">Suggest a cafe</a>
          <a href="#/owners">Own a cafe?</a>
        </nav>
        <div className="sf-note">
          <h5>Good to know</h5>
          <p>Ratings, hours and prices are a guide, so check before you go. Photos marked “Vibe photo” show the feel; real cafe photos load from Google or Wikipedia where available. Your journal photos are private to your account.</p>
        </div>
      </div>
      <div className="sf-bottom">
        <span>© 2027 Crema</span>
        <span>Made for cafe lovers in India. <a href="privacy.html">Privacy</a></span>
      </div>
    </footer>
));

export const TabBar = memo(({ page }) => (
    <nav className="tabbar" id="tabbar" aria-label="Main">
      <Go to="#/" route="home" page={page}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4Z" />
        </svg>
        <span>Home</span>
      </Go>
      <Go to="#/explore" route="explore" page={page}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" />
          <path d="m15.5 8.5-2 5-5 2 2-5Z" />
        </svg>
        <span>Explore</span>
      </Go>
      <Go to="#/pass" route="pass" page={page}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6V8Zm13 2h1.5a2.5 2.5 0 0 1 0 5H17" />
        </svg>
        <span>Pass</span>
      </Go>
      <Go to="#/swipe" route="swipe" page={page}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="8.5" y="4" width="11" height="15" rx="2" />
          <path d="M5.5 7.5 4 8l3.5 12 7-1" />
        </svg>
        <span>Swipe</span>
      </Go>
      <Go to="#/favourites" route="favourites" page={page}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 4h10.5A1.5 1.5 0 0 1 18 5.5V20l-6-3.5L6 20Z" />
        </svg>
        <span>Journal</span>
      </Go>
      <button type="button" id="tabMe">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8.5" r="3.8" />
          <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
        </svg>
        <span>You</span>
      </button>
    </nav>
));

export const Splash = memo(() => (
    <div className="splash" id="splash" role="presentation">
      <div className="splash-inner">
        <span className="splash-cup" aria-hidden="true">
          <svg className="li" viewBox="0 0 24 24">
            <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z" />
            <path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16" />
            <path className="si-steam" d="M9 3.5c-.7.9-.7 1.6 0 2.5M12.5 3.5c-.7.9-.7 1.6 0 2.5" />
          </svg>
        </span>
        <p className="splash-eyebrow">Cr<i>e</i>ma</p>
        <blockquote className="splash-quote" id="splashQuote" />
      </div>
    </div>
));
