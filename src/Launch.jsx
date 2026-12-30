import { useEffect, useState, useRef } from "react";
import { ArrowRight, X } from "lucide-react";
import "./index.css";
import "./App.css";
import Landing from "./Landing";
import { rows } from "./examples";
import "./Launch.css";
import { cloud } from "./cloud";
import AuthPage from "./AuthPage";
import CloudLogin from "./CloudLogin";

const examples = rows
  .map(([title, org, domain, type, place, fund, , skill], id) => ({
    id,
    title,
    org,
    domain,
    type,
    place,
    fund,
    skill,
    score: [96, 94, 90, 87, 84, 92, 91][id] ?? 85,
  }))
  .filter((x) => x.title !== "Google for Startups Accelerator");
function Brand({ inline }) {
  const logo = (
    <img
      className="wordmark"
      src="/nesvist.svg"
      alt="NESVIST"
      width="1741"
      height="356"
    />
  );
  return inline ? (
    logo
  ) : (
    <a href="#welcome" className="brand" onClick={() => window.scrollTo(0, 0)}>
      {logo}
    </a>
  );
}
export default function Launch() {
  const [menu, open] = useState(false);
  const [items, setItems] = useState([]);
  const dialog = useRef(null);
  const [hash, setHash] = useState(location.hash);
  const [signedIn, setSignedIn] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!cloud) return;
    function navigate() {
      open(false);
      setHash(location.hash);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    const { data } = cloud.auth.onAuthStateChange((event, session) => {
      setSignedIn(Boolean(session));
      if (session && ["#signup", "#signin"].includes(location.hash)) {
        history.replaceState(null, "", "/");
        navigate();
      }
      if (event === "SIGNED_IN" || session)
        setNotice("You’re signed in. Your dashboard isn’t available yet.");
      if (event === "SIGNED_OUT") setNotice("");
    });
    return () => {
      window.removeEventListener("hashchange", navigate);
      data.subscription.unsubscribe();
    };
  }, []);
  async function accountAction(action) {
    if (action !== "signout") {
      location.hash = action;
      return;
    }
    const { error } = await cloud.auth.signOut({ scope: "local" });
    if (error) setNotice("Sign-out failed. Please try again.");
  }
  if (cloud && !signedIn && (hash === "#signup" || hash === "#signin")) {
    return (
      <AuthPage mode={hash.slice(1)}>
        <CloudLogin signup={hash === "#signup"} />
      </AuthPage>
    );
  }
  function preview(page, org) {
    open(false);
    const choices = examples.filter((x) =>
      org ? x.org === org : page >= 2 && page <= 5 ? x.type === page - 2 : true,
    );
    setItems(choices.length ? choices : examples);
    dialog.current.showModal();
  }

  return (
    <>
      {notice && <p className="launch-notice" role="status">{notice}</p>}
      <Landing
        accountAction={cloud ? accountAction : undefined}
        signedIn={signedIn}
        {...{ Brand, menu, open }}
        launch
        demo
        all={examples}
        hash={hash}
        go={preview}
        show={(item) => {
          setItems([item]);
          dialog.current.showModal();
        }}
      />
      <dialog
        className="launch-preview"
        ref={dialog}
        aria-labelledby="preview-label"
      >
        <button
          className="close"
          aria-label="Close preview"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
        <small>NESVIST · Coming soon</small>
        <h2 id="preview-label">Sample opportunities</h2>
        <p>
          Explore how matches will look. These examples aren’t open for
          applications here.
        </p>
        {items.map((x) => (
          <div key={x.id}>
            <img width="38" height="38" src={"/" + x.domain + ".png"} alt="" />
            <div>
              <b>{x.title}</b>
              <small>
                {x.org} · {x.place} · {x.fund}
              </small>
            </div>
          </div>
        ))}
        <button
          className="primary"
          onClick={() => {
            dialog.current.close();
            document.getElementById("how")?.scrollIntoView();
          }}
        >
          See how it works <ArrowRight />
        </button>
      </dialog>
    </>
  );
}
