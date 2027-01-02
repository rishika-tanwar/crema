// For cafe owners: what Crema would do for a cafe, and a form to join. Anyone can read it, no login.
// The counter itself (scan, log, offers, earnings) is Crema for Cafes, in cafes/.
import { memo, useRef, useState } from "react";
import { Html } from "./bits.jsx";
import { Toy } from "./pop.jsx";

const PAY = 120, CUP_COST = 60; // the same guesses as cafes/js/data.js
const rs = n => "₹" + n.toLocaleString("en-IN");
const STEPS = [
  ["aesthetic", "Scan", "A guest shows one code on their phone. Point your camera at it."],
  ["coffee", "Confirm", "You see what they get: a Brew Pass coffee, or your offer. Tap once."],
  ["budget", "Get paid", "It’s in your log at once. Crema pays for the week’s coffees every Monday."]
];
const WAYS = [
  [rs(PAY), "for every Brew Pass coffee", "The guest has already paid Crema, so Crema pays you."],
  ["100%", "of everything else they order", "The sandwich, the cake, the second cup: that money is all yours."],
  ["3 to 6 pm", "or whenever you’re quiet", "Put up an offer for those hours and give people a reason to come."]
];
const ASKS = [
  [`My cappuccino costs more than ${rs(PAY)}. Why would I say yes?`, `Because it’s for a guest you may not have had. A cup costs roughly ₹50 to ₹60 in ingredients, so about ${rs(PAY - CUP_COST)} is left, plus anything else they buy. You also choose which drinks count.`],
  ["What does it cost me?", "The app and Brew Pass are free for cafes. An offer is free for the first month. After that the plan is a small monthly fee, somewhere between ₹299 and ₹499. You’d be asked first."],
  ["Do I need a machine?", "No. Any phone with a camera works. You can also type the six-digit number under their code."],
  ["Can I stop?", "Yes. Brew Pass and your offer each have an on and off switch."]
];
const GUESTS = [["Brew Pass", PAY], ["Banana bread", 180], ["Brew Pass", PAY], ["Second cappuccino", 220], ["Brew Pass", PAY], ["Grilled sandwich", 260]];

// Every ring is a guest, and the slip prints what they had
function Counter() {
  const bell = useRef(), [n, setN] = useState(2);
  const ring = () => setN(x => x + 1), rows = Array.from({ length: Math.min(3, n) }, (_, i) => n - 1 - i);
  const clock = i => { const m = 9 * 60 + 10 + (i % 40) * 17; return ((Math.floor(m / 60) + 11) % 12 + 1) + ":" + String(m % 60).padStart(2, "0"); };
  const sum = Array.from({ length: n }, (_, i) => GUESTS[i % GUESTS.length][1]).reduce((a, b) => a + b, 0);
  return (
    <div className="ow-counter">
      <Toy kind="bell" handle={bell} onRing={ring} />
      <div className="slip">
        <b className="slip-name">Your cafe</b>
        <p>A sample morning</p>
        <ul aria-live="polite">{rows.map(i => <li key={i} className={i === n - 1 && n > 2 ? "fresh" : undefined}><span>{clock(i)}</span><b>{GUESTS[i % GUESTS.length][0]}</b><em>+{rs(GUESTS[i % GUESTS.length][1])}</em></li>)}</ul>
        <p className="slip-total"><span>You earn</span><b>{rs(sum)}</b></p>
        <button type="button" className="linklike" onClick={() => (bell.current ? bell.current.ring() : ring())}>Ring the bell</button>
      </div>
    </div>
  );
}

function Sum() {
  const [n, setN] = useState(5), month = n * PAY * 30;
  return (
    <div className="ow-sum">
      <label htmlFor="owDay">If <b>{n}</b> Brew Pass {n === 1 ? "guest comes" : "guests come"} each day</label>
      <input type="range" id="owDay" min="1" max="20" value={n} onChange={e => setN(+e.target.value)} style={{ "--at": (n - 1) / 19 * 100 + "%" }} />
      <p aria-live="polite">Crema pays you about <b>{rs(month)}</b> a month. After ingredients, that’s about <b>{rs(month - n * CUP_COST * 30)}</b>, before anything else they order.</p>
    </div>
  );
}

function Join() {
  const [wrong, setWrong] = useState({}), [state, setState] = useState("");
  const submit = e => {
    e.preventDefault();
    const f = e.target, v = k => f.elements[k].value.trim(), bad = {};
    if (v("cafe").length < 2) bad.cafe = "What’s your cafe called?";
    if (!/^\+?[\d\s()-]+$/.test(v("phone")) || !/^\d{10,13}$/.test(v("phone").replace(/\D/g, ""))) bad.phone = "Please check the number. It needs at least 10 digits.";
    setWrong(bad);
    const first = Object.keys(bad)[0];
    if (first) return f.elements[first].focus();
    const message = `Wants to join.\nCafe: ${v("cafe")}\nWhere: ${v("place") || "not said"}\nPhone: ${v("phone")}`;
    const go = () => { setState("busy"); suggest.send(message, "cafe-join").then(() => setState("done"), err => { setState(""); setWrong({ all: err.message }); }); };
    if (!loginFirst("your details go to the Crema team", go, true)) go();
  };
  if (state === "done") return <div className="ow-done" role="status"><h2>Thank you</h2><p>Your details are with the Crema team. We’ll be in touch.</p></div>;
  const field = (k, label, more, small) => (
    <label className={"field" + (wrong[k] ? " invalid" : "")}><span>{label} {small && <small>{small}</small>}</span><input name={k} {...more} onInput={() => wrong[k] && setWrong({})} /><small className="field-error" role="alert">{wrong[k]}</small></label>
  );
  return (
    <form className="ow-form" onSubmit={submit} noValidate>
      {field("cafe", "Your cafe’s name", { maxLength: 80, autoComplete: "organization" })}
      {field("place", "City and area", { maxLength: 80, placeholder: "Jaipur, C-Scheme" }, "(optional)")}
      {field("phone", "Phone number", { type: "tel", inputMode: "tel", maxLength: 20, autoComplete: "tel" })}
      <p className="ow-small">We’ll use your number only to contact you about joining Crema. It’s never shown on the site.</p>
      {wrong.all && <p className="soc-err" role="alert">{wrong.all}</p>}
      <button type="submit" className="btn btn-primary" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send my details"}</button>
    </form>
  );
}

const join = () => document.querySelector("#owJoin").scrollIntoView({ behavior: "smooth", block: "start" });
export const Owners = memo(({ ready }) => ready && (
  <div className="owners">
    <section className="ow-hero">
      <div>
        <h1>New faces at your counter. Every coffee paid for.</h1>
        <p>Crema sends coffee lovers to your cafe. You scan their code, pour the coffee, and see what you’ve earned.</p>
        <div className="row">
          <button type="button" className="btn btn-cream" onClick={join}>I’d join</button>
          <button type="button" className="btn btn-outline" onClick={openCafeSide}>Open the demo cafe</button>
        </div>
      </div>
      <Counter />
    </section>
    <section aria-labelledby="owHow">
      <h2 id="owHow">Three steps, at the counter you already have</h2>
      <ol className="ow-steps">{STEPS.map(([art, title, text]) => <li key={art} className={"mood-" + art}><div><h3>{title}</h3><p>{text}</p></div><Html as="span" aria-hidden="true" html={TABLES[art]} /></li>)}</ol>
    </section>
    <section aria-labelledby="owEarn">
      <h2 id="owEarn">How you earn</h2>
      <ul className="ow-ways">{WAYS.map(([big, title, text]) => <li key={big}><b>{big}</b><h3>{title}</h3><p>{text}</p></li>)}</ul>
      <Sum />
    </section>
    <section aria-labelledby="owAsk">
      <h2 id="owAsk">What owners ask</h2>
      <div className="ow-asks">{ASKS.map(([ask, say]) => <details key={ask}><summary>{ask}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12" /></svg></summary><p>{say}</p></details>)}</div>
      <p className="ow-small">These prices are estimates. No cafe has joined yet.</p>
    </section>
    <section className="ow-join" id="owJoin" aria-labelledby="owJoinTitle">
      <div><h2 id="owJoinTitle">Want your cafe on Crema?</h2><p>Leave your name and number, and we’ll come and see you before anything starts. It isn’t a contract, and it costs nothing.</p></div>
      <Join />
    </section>
  </div>
));
