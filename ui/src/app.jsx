// The whole Crema site as one React tree. ui/build.mjs also draws it once into index.html,
// so the page is there before any script has run.
import { memo, useLayoutEffect, useRef } from "react";
import { TopBar, Footer, TabBar, Splash } from "./frame.jsx";
import { Home } from "./home.jsx";
import { Explore } from "./explore.jsx";
import { Swipe } from "./swipe.jsx";
import { Journal } from "./journal.jsx";
import { Pass } from "./pass.jsx";
import { Feedback } from "./help.jsx";
import { Owners } from "./owners.jsx";
import { Gate } from "./login.jsx";
import { SignIn, MapKey, ShareCard, PhotoBox } from "./boxes.jsx";
import { CafePage } from "./cafe.jsx";
import { Search } from "./search.jsx";
import { Nudge } from "./nudge.jsx";

function Page({ name, page, wide, children }) {
  const ref = useRef(), on = page === name;
  useLayoutEffect(() => {
    if (!on) return;
    const el = ref.current;
    el.classList.remove("enter");
    void el.offsetWidth;
    el.classList.add("enter");
  }, [on]);
  return <section ref={ref} className={"page" + (wide || "")} id={"page-" + name} hidden={!on}>{children}</section>;
}
const SkipLink = memo(() => <a className="skip-link" href="#main">Skip to the cafes</a>);
const ProfileMenu = memo(() => <div className="profile-menu" id="profileMenu" hidden />); // js/auth.js fills it in
const InstallCard = memo(() => <div className="install-card" id="installCard" role="dialog" aria-label="Install Crema" hidden />); // js/install.js
const Toast = memo(() => <div className="toast" id="toast" role="status" aria-live="polite" />);

export function App({ v }) {
  const { ready, page } = v;
  return (
    <>
      <SkipLink />
      <TopBar page={page} />
      <ProfileMenu />
      <main id="main" tabIndex={-1}>
        <Page name="home" page={page}><Home ready={ready} on={page === "home"} tick={v.tick} /></Page>
        <Page name="swipe" page={page}><Swipe ready={ready} /></Page>
        <Page name="explore" page={page}><Explore ready={ready} on={page === "explore"} list={v.list} here={v.here} tick={v.tick} /></Page>
        <Page name="favourites" page={page} wide=" narrow"><Journal ready={ready} help={ready && page === "favourites"} /></Page>
        <Page name="pass" page={page}><Pass ready={ready} /></Page>
        <Page name="feedback" page={page} wide=" narrow">{ready && v.said && <Feedback on={page === "feedback"} />}</Page>
        <Page name="owners" page={page}>{v.owned && <Owners ready={ready} />}</Page>
      </main>
      <Gate />
      <Splash />
      <Footer />
      <TabBar page={page} />
      <SignIn />
      <MapKey />
      <ShareCard />
      <PhotoBox />
      <InstallCard />
      <Toast />
      {ready && <Nudge page={page} />}
      {ready && <div className="ui"><CafePage page={v.cafePage} open={v.open} n={v.n} /><Search open={v.search} onOpenChange={v.onSearch} /></div>}
    </>
  );
}
export const START = { ready: false, page: "home", list: [], here: [], cafePage: null, open: false, n: 0, search: false, tick: 0 };
