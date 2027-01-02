// Brew Pass (demo). js/pass.js fills it in.
import { memo } from "react";

export const Pass = memo(() => (
    <>
      <div className="cp-bar">
        <p><b>This is a demo.</b> No cafes have joined, and nothing is charged.</p>
        <button type="button" className="linklike" data-feedback="">Tell us what you think</button>
      </div>
      <div id="passBody" />
    </>
));
