// My journal. js/journal.js, js/book.js and js/suggest.js fill it in.
import { memo } from "react";
import { Paper } from "./pop.jsx";

export const Journal = memo(({ ready }) => (
    <>
      <div className="journal-head plate">
        {ready && <Paper kind="journal" city={lastCity()} />}
        <div>
          <h1 id="favTitle">Your cafe journal</h1>
          <p className="muted">Your saved cafes, your photos, your little notes. Only you can see this.</p>
        </div>
        <div className="fav-stats" id="favStats" />
      </div>
      <div className="journal-switch" id="journalSwitch">
        <button type="button" data-js="fav" className="active"><svg className="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10Z" /></svg> Favourites</button>
        <button type="button" data-js="wish"><svg className="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4h11v16l-5.5-4-5.5 4Z" /></svg> Want to try <span id="wishCount" /></button>
        <button type="button" data-js="book"><svg className="li" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.8C10 5.3 7 5 4 5.4v12.8c3-.4 6-.1 8 1.4 2-1.5 5-1.8 8-1.4V5.4c-3-.4-6-.1-8 1.4ZM12 6.8v12.8" /></svg> Notebook</button>
      </div>
      <section className="book-home" id="book" hidden aria-label="Your journal as a book" />
      <section className="desk" id="desk" hidden aria-label="Write a page" />
      <section className="passport reveal" id="passport" hidden />
      <div className="kind-tabs" id="favFilters" hidden style={{ marginTop: "18px" }}>
        <button type="button" data-ff="all" className="active">All saved</button>
        <button type="button" data-ff="visited">Visited</button>
        <button type="button" data-ff="want">Want to go</button>
      </div>
      <div className="journal" id="favGrid" />
      {/* Help shape Crema: suggest a cafe we've missed, or send an idea */}
      <section className="help-crema" id="helpCrema" hidden>
        <h2>Know a cafe <em>we've missed?</em></h2>
        <p className="hc-lede">That little corner cafe nobody talks about yet? Tell us its name, and if it's as good as you say, everyone on Crema gets to find it too.</p>
        <div className="hc-grid">
          <form className="hc-card" id="hcSuggest" noValidate>
            <h3>Suggest a <em>cafe</em></h3>
            <p className="hc-sub">We'll look it up on Google straight away. If it's open and loved, rated 4★ or more by at least 30 people, it goes live for everyone.</p>
            <label className="field">
              <span>Cafe name</span>
              <input id="hcName" maxLength={120} placeholder="e.g. The Hidden Brew" autoComplete="off" />
            </label>
            <label className="field">
              <span>City</span>
              <select id="hcCity" aria-label="City" />
            </label>
            <label className="field">
              <span>Area <small>(optional)</small></span>
              <input id="hcArea" maxLength={120} placeholder="e.g. C-Scheme" autoComplete="off" />
            </label>
            <label className="field">
              <span>Why you love it <small>(optional)</small></span>
              <textarea id="hcNote" maxLength={500} rows={2} placeholder="Best cold coffee in town, quiet corner seats…" />
            </label>
            <p className="soc-err" role="alert" id="hcErr" hidden />
            <button className="btn btn-primary" type="submit">Suggest this cafe</button>
            <div className="hc-mine" id="hcMine" />
          </form>
          <form className="hc-card" id="hcFeedback" noValidate tabIndex={-1}>
            <h3>Ideas & <em>feedback</em></h3>
            <p className="hc-sub">A bug to fix, a feature you'd love, a city we should add next? Tell us. We read every single note.</p>
            <label className="field">
              <span>Your note</span>
              <textarea id="hcMsg" maxLength={2000} rows={6} placeholder="I'd love it if Crema…" />
            </label>
            <p className="soc-err" role="alert" id="hcFbErr" hidden />
            <button className="btn btn-primary" type="submit">Send feedback</button>
          </form>
        </div>
      </section>
    </>
));
