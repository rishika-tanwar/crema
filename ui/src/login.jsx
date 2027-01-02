// The login page, drawn over everything. js/login.js runs it.
import { memo } from "react";

export const Gate = memo(() => (
    <div className="gate" id="gate" hidden>
      <div className="gate-bg" aria-hidden="true" />
      <div className="gate-card" role="dialog" aria-modal="true" aria-labelledby="gateTitle">
        <div className="gate-art">
          <span className="gate-brand">
            <svg className="brand-mark" viewBox="0 0 48 48" aria-hidden="true" style={{ stroke: "none" }}>
              <circle cx="24" cy="24" r="23" fill="#efe5d6" />
              <circle cx="24" cy="24" r="17" fill="#fcfaf6" />
              <circle cx="24" cy="24" r="13.5" fill="#6f4e37" />
              <circle cx="24" cy="24" r="12" fill="#b07d52" />
              <path d="M24 31.5c-4.6-3-7.2-5.7-7.2-8.7a3.7 3.7 0 0 1 7.2-1.2 3.7 3.7 0 0 1 7.2 1.2c0 3-2.6 5.7-7.2 8.7Z" fill="#f7f1e8" />
            </svg>
            <span>Cr<i>e</i>ma</span>
          </span>
          <div className="gate-pitch" id="gatePitch">
            <h2>New in town? <em>Skip the guesswork.</em></h2>
            <p>Any city, any town. We hand-pick the cafes worth the trip, all 4★+ and matched to your vibe, so the right one is just a click away.</p>
          </div>
          <p className="gate-foot" id="gateFoot">Free to use, with your own private journal.</p>
        </div>
        <form className="gate-form" id="gateForm" noValidate>
          <button type="button" className="gate-back" id="gateBack"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Back to home</button>
          <h1 id="gateTitle" tabIndex={-1}>Create your account</h1>
          <fieldset className="gate-side" id="gateSide">
            <legend>Which one are you?</legend>
            <label>
              <input type="radio" name="gateSide" value="coffee" />
              <span className="mood-coffee">
                <i className="gs-art" data-art="coffee" />
                <b>I’m here for coffee</b>
              </span>
            </label>
            <label>
              <input type="radio" name="gateSide" value="cafe" />
              <span className="mood-aesthetic">
                <i className="gs-art" data-art="aesthetic" />
                <b>I own a cafe</b>
              </span>
            </label>
          </fieldset>
          <div className="gate-fields" id="gateFields">
            <p className="muted gate-sub" id="gateSub">It takes ten seconds. Then the cafes are all yours.</p>
            <label className="field" id="gateNameField">
              <span>Name</span>
              <input id="gateName" maxLength={40} placeholder="Your name" autoComplete="name" />
              <small className="field-error" role="alert" id="gateNameError" />
            </label>
            <label className="field">
              <span>Email</span>
              <input id="gateEmail" type="email" maxLength={80} placeholder="you@gmail.com" autoComplete="email" />
              <small className="field-error" role="alert" id="gateEmailError" />
            </label>
            <label className="field">
              <span>Password</span>
              <span className="pw-wrap">
                <input id="gatePassword" type="password" maxLength={64} placeholder="6+ characters, with a number" autoComplete="new-password" />
                <button type="button" className="pw-eye" id="gateEye" aria-label="Show password">Show</button>
              </span>
              <small className="field-error" role="alert" id="gatePasswordError" />
            </label>
            <button className="btn gate-btn" type="submit" id="gateSubmit">Create account</button>
            <p className="gate-switch"><span id="gateSwitchText">Already have an account?</span> <button type="button" className="link-btn" id="gateSwitch">Sign in</button></p>
          </div>
        </form>
      </div>
    </div>
));
