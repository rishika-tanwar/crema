// Brew Pass (demo). js/pass.js fills it in.
import { memo } from "react";
import { Paper } from "./pop.jsx";

export const Pass = memo(({ ready }) => (
    <>
      <div className="cp-bar">
        <p><b>This is a demo.</b> No cafes have joined, and nothing is charged.</p>
        <button type="button" className="linklike" data-feedback="">Tell us what you think</button>
      </div>
      <header className="pass-head plate">
        {ready && <Paper kind="street" city={lastCity()} />}
        <div>
          <h1><span className="cp-name">Br<i>e</i>w Pass</span></h1>
          <p>One pass. Coffee at cafes across your city.</p>
        </div>
      </header>
      <div id="passBody" />
    </>
));
