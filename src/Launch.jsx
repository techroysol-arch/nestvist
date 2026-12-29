import { useState, useRef } from "react";
import { ArrowRight, X } from "lucide-react";
import "./index.css";
import "./App.css";
import Landing from "./Landing";
import { rows } from "./examples";
import "./Launch.css";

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
      <Landing
        {...{ Brand, menu, open }}
        launch
        demo
        all={examples}
        hash={location.hash}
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
