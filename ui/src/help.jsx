// "Suggest a cafe" and "Ideas & feedback". The two forms sit at the end of My journal and on a page
// of their own (#/feedback, #/suggest). js/suggest.js sends them.
import { memo, useEffect, useRef } from "react";
import { Toy } from "./pop.jsx";

export const Help = memo(({ alone }) => {
  useEffect(() => { suggest.bind(); suggest.render(); }, []);
  return (
      <section className="help-crema" id="helpCrema" aria-label="Help shape Crema">
        {!alone && <>
        <h2>Know a cafe <em>we've missed?</em></h2>
        <p className="hc-lede">That little corner cafe nobody talks about yet? Tell us its name, and if it's as good as you say, everyone on Crema gets to find it too.</p>
        </>}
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
  );
});

export const Feedback = memo(({ on }) => {
  const box = useRef();
  useEffect(() => { suggest.onSent = () => box.current && box.current.send(); }, []);
  return (
    <>
      <header className="say-head plate">
        <Toy kind="post" handle={box} />
        <div>
          <h1>Help us brew a better Crema</h1>
          <p>Tell us a cafe we’ve missed, or what you’d change.</p>
        </div>
      </header>
      {on && <Help alone />}
    </>
  );
});
