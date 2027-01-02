import { useSyncExternalStore } from "react";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";

// Crema's own line drawings and HTML pieces, inside React
export const Html = ({ as: As = "div", html, ...rest }) => <As {...rest} dangerouslySetInnerHTML={{ __html: html }} />;
export const Ico = ({ html }) => <Html as="span" className="ico" aria-hidden="true" html={html} />;
export const Li = ({ name }) => <Ico html={LI(name)} />;

const phone = matchMedia("(max-width: 760px)");
export const usePhone = () =>
  useSyncExternalStore(f => (phone.addEventListener("change", f), () => phone.removeEventListener("change", f)), () => phone.matches, () => false);

// The heart and the bookmark. `small` is the one on a card.
export function Save({ cafe, kind, small }) {
  const heart = kind === "heart";
  const on = heart ? isFav(cafe.id) : isWish(cafe.id);
  const label = heart ? (on ? "Remove from favourites" : "Save to favourites") : on ? "Remove from Want to try" : "Want to try";
  const mark = <Ico html={heart ? ICON.heart : ICON.bookmark} />;
  return (
    <ToggleButton
      className={(small ? "save-sm " : "save-lg ") + (heart ? "is-heart" : "is-wish")}
      data-heart={heart ? cafe.id : undefined} data-wish={heart ? undefined : cafe.id}
      label={label} tooltip={label} isIconOnly size="lg" icon={mark} pressedIcon={mark}
      isPressed={on}
      onPressedChange={() => {
        (heart ? toggleFav : toggleWish)(cafe.id, () => { refreshCurrentPage(); cremaUI.redraw(); });
        cremaUI.redraw();
      }}
    />
  );
}

// The logo's cup, drawn in one place
export const Mark = ({ className = "brand-mark" }) => (
  <svg className={className} viewBox="0 0 48 48" aria-hidden="true" style={{ stroke: "none" }}>
    <circle cx="24" cy="24" r="23" fill="#efe5d6" />
    <circle cx="24" cy="24" r="23" fill="none" stroke="#d9bf9f" strokeWidth="1.5" />
    <circle cx="24" cy="24" r="17" fill="#fcfaf6" stroke="#e8ddcf" strokeWidth="1" />
    <circle cx="24" cy="24" r="13.5" fill="#6f4e37" />
    <circle cx="24" cy="24" r="12" fill="#b07d52" />
    <path d="M24 31.5c-4.6-3-7.2-5.7-7.2-8.7a3.7 3.7 0 0 1 7.2-1.2 3.7 3.7 0 0 1 7.2 1.2c0 3-2.6 5.7-7.2 8.7Z" fill="#f7f1e8" />
    <path d="M41 24h4.2a2.6 2.6 0 0 1 0 5.2H40" fill="none" stroke="#d9bf9f" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);
