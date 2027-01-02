// Sip & Swipe. js/swipe.js deals the cafes and spins the ring.
import { memo } from "react";

const Reels = memo(() => <section className="reels reveal" id="reels" aria-labelledby="reelsTitle" />); // js/reels.js

export const Swipe = memo(() => (
    <>
      <div className="sw-room" id="swRoom">
        <div className="sw-backdrop" id="swBack" aria-hidden="true" />
        <div className="sw-in">
          <header className="sw-head">
            <div>
              <h1>Sip & Swipe</h1>
              <p>Drag the cafes left or right, and keep the ones you like.</p>
            </div>
            <label className="toggle">Open now<input type="checkbox" id="swOpen" /><span /></label>
            <label className="city-pick">
              <svg className="li" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" />
                <circle cx="12" cy="10" r="2.4" />
              </svg>
              <select id="swCity" aria-label="Change city" />
            </label>
          </header>
          <div className="sw-ring" id="swRing">
            <div className="sw-wheel" id="swWheel" />
            <p className="sw-none" id="swNone" />
          </div>
          <div className="sw-low frost">
            <svg className="sw-point" viewBox="0 0 24 20" aria-hidden="true">
              <path d="M12 3 21 17H3Z" />
            </svg>
            <section className="sw-mood" aria-label="Mood">
              <div className="dial">
                <div className="dial-cup" id="dialCup" />
                <svg className="dial-point" viewBox="0 0 24 20" aria-hidden="true">
                  <path d="M12 3 21 17H3Z" />
                </svg>
                <div id="dialMoods" role="radiogroup" aria-label="Mood" />
              </div>
              <div className="dial-says" aria-live="polite">
                <b id="dialName" />
                <span id="dialLine" />
              </div>
            </section>
            <div className="sw-acts">
              <span className="sw-count" id="swCount" />
              <div className="sw-btns">
                <button type="button" className="btn sw-btn" id="swNext"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4.5M11 5.5 4.5 12l6.5 6.5" /></svg>Next</button>
                <button type="button" className="btn sw-btn" id="swSpin"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4M19.5 3.5v4h-4" /></svg>Spin</button>
                <button type="button" className="btn btn-primary" id="swKeep">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 3h12v18l-6-4.5L6 21V3Z" />
                  </svg>
                  <span>Keep</span>
                </button>
              </div>
            </div>
            <section className="sw-shelf" id="swShelf" aria-label="Cafes you kept">
              <canvas id="swGlass" width="132" height="168" aria-hidden="true" />
              <div className="sw-list">
                <a className="sw-kept" id="swKept" />
                <div className="sw-tray" id="swTray" />
                <div className="sw-more" id="swActs" hidden>
                  <button type="button" id="swDuel">Help me choose</button>
                  <button type="button" id="swSend">Send the list</button>
                </div>
              </div>
            </section>
          </div>
        </div>
        <dialog className="duel" id="duel" aria-label="Help me choose" />
      </div>
      <Reels />
      {/* One tap, one cafe. js/coffee.js spills the coffee, js/idea-around.js adds the cup below. */}
      <section className="final reveal" aria-labelledby="finalTitle">
        <div className="final-cta">
          <div>
            <h2 id="finalTitle">Still can’t decide?</h2>
            <p>Let Crema pick one for you.</p>
            <div className="row"><button type="button" className="btn btn-cream" id="finalPick">Surprise me</button></div>
          </div>
          <div className="cups" id="cups" data-hairline="cups" />
        </div>
      </section>
    </>
));
