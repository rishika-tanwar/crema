// My journal. js/journal.js, js/book.js and js/suggest.js fill it in.
import { memo } from "react";
import { Paper } from "./pop.jsx";
import { Help } from "./help.jsx";

export const Journal = memo(({ ready, help }) => (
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
      {/* One copy of these forms: here, or on the Feedback page while that is open */}
      {help && <Help />}
    </>
));
