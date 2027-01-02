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
