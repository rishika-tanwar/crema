// Boxes that open over a page: sign in, map settings, share card, a photo.
import { memo } from "react";

export const SignIn = memo(() => (
    <dialog className="modal" id="authModal">
      <form className="modal-card" id="authForm" noValidate>
        <div className="modal-head">
          <h2 id="authTitle">Welcome to Crema</h2>
          <button type="button" className="icon-btn" id="authClose" aria-label="Close">
            <svg viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="tabs2" role="tablist">
          <button type="button" data-mode="signin" className="active">Sign in</button>
          <button type="button" data-mode="signup">Create account</button>
        </div>
        <p className="muted" id="authReason">Sign in to keep your favourites and tell others what to order.</p>
        <label className="field" id="nameField" hidden>
          <span>Your name</span>
          <input id="authName" maxLength={40} placeholder="e.g. Rishika" autoComplete="name" />
          <small className="field-error" role="alert" id="authNameError" />
        </label>
        <label className="field">
          <span>Email</span>
          <input id="authEmail" type="email" maxLength={80} placeholder="you@example.com" autoComplete="email" />
          <small className="field-error" role="alert" id="authEmailError" />
        </label>
        <label className="field">
          <span>Password</span>
          <input id="authPassword" type="password" maxLength={64} placeholder="At least 6 characters" autoComplete="current-password" />
          <small className="field-error" role="alert" id="authPasswordError" />
        </label>
        <button className="btn btn-primary" type="submit" id="authSubmit">Sign in</button>
        <p className="note">We only use your email to sign you in.</p>
      </form>
    </dialog>
));

export const MapKey = memo(() => (
    <dialog className="modal wide" id="keyModal">
      <form className="modal-card" id="keyForm" noValidate>
        <div className="modal-head">
          <h2>Map settings</h2>
          <button type="button" className="icon-btn" id="keyClose" aria-label="Close">
            <svg viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <p className="muted">The Google map already works without a key. Add your own key only if you want Crema's rating pins drawn on Google Maps.</p>
        <label className="field">
          <span>Google Maps API key</span>
          <input id="keyInput" placeholder="Paste your key (starts with AIza…)" autoComplete="off" spellCheck="false" maxLength={60} />
          <small className="field-error" role="alert" id="keyInputError" />
        </label>
        <p className="key-msg" id="keyMsg" />
        <div className="row">
          <button className="btn btn-primary" type="submit">Save key</button>
          <button className="btn btn-ghost" type="button" id="keyRemove">Remove key</button>
        </div>
        <details>
          <summary style={{ cursor: "pointer", fontWeight: "600" }}>How to get a key (about 10 minutes)</summary>
          <ol className="steps" style={{ marginTop: "10px" }}>
            <li>Open <a href="https://console.cloud.google.com/google/maps-apis/start" target="_blank" rel="noopener">Google Maps Platform</a> and sign in with your Google account.</li>
            <li>Create a project (call it “Crema”) and add a billing account when asked. Google asks for a card, but a personal app like this normally stays inside the free monthly allowance.</li>
            <li>Open <a href="https://console.cloud.google.com/apis/library/maps-backend.googleapis.com" target="_blank" rel="noopener">Maps JavaScript API</a> and click <b>Enable</b>.</li>
            <li>Open <a href="https://console.cloud.google.com/google/maps-apis/credentials" target="_blank" rel="noopener">Keys & Credentials</a> → <b>Create credentials</b> → <b>API key</b>. Copy it.</li>
            <li>Click the new key. Under <b>API restrictions</b> pick “Restrict key” and tick only <b>Maps JavaScript API</b>. Leave “Application restrictions” as <b>None</b> (this file runs from your computer, not a website). Save.</li>
            <li>Paste the key above and click <b>Save key</b>. The Google Maps tab will now show Crema's pins.</li>
          </ol>
        </details>
      </form>
    </dialog>
));

export const ShareCard = memo(() => (
    <dialog className="modal wide" id="shareModal">
      <div className="modal-card">
        <div className="modal-head">
          <h2>Your cafe card</h2>
          <button type="button" className="icon-btn" id="shareClose" aria-label="Close">
            <svg viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <p className="muted">Pick a design for your Instagram story. Add your own photo, and it uses your rating and favourite dish if you've added them.</p>
        <div className="share-tpls" id="shareTpls" role="tablist" aria-label="Card design" />
        <div className="share-stage">
          <img id="shareImg" className="share-img" alt="Shareable cafe card" />
        </div>
        <div className="share-acts">
          <div className="share-photo">
            <label className="btn btn-ghost share-photo-btn" id="sharePhotoBtn">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 8h3l2-2.5h6L17 8h3v11H4Z" />
                <circle cx="12" cy="13" r="3.5" />
              </svg>
              <span>Add photo</span>
              <input type="file" id="sharePhotoInput" accept="image/*" hidden />
            </label>
            <button type="button" className="share-photo-remove" id="sharePhotoRemove" hidden>Remove photo</button>
          </div>
          <button type="button" className="btn btn-ghost" id="shareNative">Share to story</button>
          <a className="btn btn-primary" id="shareDownload" download="crema.png">Download image</a>
        </div>
      </div>
    </dialog>
));

export const PhotoBox = memo(() => (
    <div className="lightbox" id="lightbox" hidden>
      <button type="button" className="icon-btn" id="lightboxClose" aria-label="Close">
        <svg viewBox="0 0 24 24">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
      <img id="lightboxImg" alt="Your photo" />
    </div>
));
