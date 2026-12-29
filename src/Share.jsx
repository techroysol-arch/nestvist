import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import "./Share.css";

const kinds = [
  "Scholarship",
  "Fellowship",
  "Job",
  "Internship",
  "Grant",
  "Travel",
  "Accelerator",
  "Incubator",
];
const day = (date) => (date ? new Date(date).toISOString().slice(0, 10) : "");

// children holds the buttons. The clicked button's value reaches submit.
function ListingForm({ listing = {}, submit, children }) {
  const [busy, wait] = useState(false),
    [message, say] = useState("");
  const field = (name, label, props = {}) => (
    <label>
      {label}
      <input
        name={name}
        defaultValue={name === "date" ? day(listing.date) : listing[name] || ""}
        {...props}
      />
    </label>
  );
  return (
    <form
      className="share-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.target;
        const values = Object.fromEntries(new FormData(form));
        wait(true);
        say("");
        try {
          await submit(values, form);
        } catch (e) {
          say(e.message);
        }
        wait(false);
      }}
    >
      <div className="share-fields">
        {field("title", "Title", { required: true, maxLength: 140 })}
        {field("org", "Organisation", { required: true, maxLength: 100 })}
        <label>
          Type
          <select name="kind" required defaultValue={listing.kind || ""}>
            <option value="" disabled>
              Choose a type
            </option>
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        {field("url", "Link to apply", {
          required: true,
          maxLength: 2000,
          inputMode: "url",
          placeholder: "https://",
        })}
        {field("place", "Location", {
          required: true,
          maxLength: 60,
          placeholder: "Country, Remote or Global",
        })}
        {field("date", "Deadline (leave empty if none)", { type: "date" })}
        {field("fund", "Funding or pay (optional)", {
          maxLength: 40,
          placeholder: "e.g. Fully funded",
        })}
        {field("skill", "Field (optional)", {
          maxLength: 40,
          placeholder: "e.g. Climate",
        })}
      </div>
      <label>
        Who can apply? (optional)
        <textarea
          name="eligibility"
          maxLength={300}
          defaultValue={listing.eligibility || ""}
        />
      </label>
      <label>
        Short description (optional)
        <textarea
          name="summary"
          maxLength={400}
          defaultValue={listing.summary || ""}
        />
      </label>
      {message && (
        <p className="share-error" role="alert">
          {message}
        </p>
      )}
      <div className="share-actions">{children(busy)}</div>
    </form>
  );
}

const labels = {
  pending: "In review",
  approved: "Published",
  declined: "Not published",
};
export function Share({ api, demo, show }) {
  const [mine, load] = useState([]),
    [thanks, thank] = useState(false),
    [failed, fail] = useState("");
  useEffect(() => {
    if (!demo)
      api("suggestions")
        .then((v) => load(v.mine))
        .catch((e) => fail(e.message));
  }, [api, demo]);
  if (demo)
    return (
      <section>
        <h2>Know an opportunity we missed?</h2>
        <p>
          Share it with the community. Create an account so we can show you when
          it is published.
        </p>
        <div className="share-actions">
          <button className="primary" onClick={() => show("signup")}>
            Create account
          </button>
          <button onClick={() => show("signin")}>Sign In</button>
        </div>
      </section>
    );
  return (
    <>
      <section>
        <h2>Know an opportunity we missed?</h2>
        <p>
          Share it with the community. We check each one before it is published.
          Your name and email are not shown.
        </p>
        <ListingForm
          submit={async (values, form) => {
            thank(false);
            load((await api("suggest", values)).mine);
            form.reset();
            thank(true);
          }}
        >
          {(busy) => (
            <>
              <button className="primary" disabled={busy}>
                {busy ? "Checking the link…" : "Share opportunity"}
              </button>
              {thanks && (
                <span role="status">Thank you. We will review it soon.</span>
              )}
            </>
          )}
        </ListingForm>
      </section>
      {failed && <p role="alert">{failed}</p>}
      {mine.length > 0 && (
        <section>
          <h2>Shared by you</h2>
          {mine.map((s) => (
            <div className="share-item" key={s.id}>
              <div>
                <b>{s.listing.title}</b>
                <small>
                  {s.listing.org}
                  {s.note && " · " + s.note}
                </small>
              </div>
              <span className={"share-status " + s.status}>
                {labels[s.status]}
              </span>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

function Suggestion({ item, review }) {
  const [note, write] = useState(""),
    [failed, fail] = useState("");
  return (
    <details className="share-review">
      <summary>
        <b>{item.listing.title}</b>
        <small>
          {item.listing.org} · {item.listing.kind} · from {item.email}
        </small>
      </summary>
      <p>
        <a href={item.listing.url} target="_blank" rel="noopener noreferrer">
          Open link <ExternalLink />
        </a>
        {item.loads
          ? "The page loads. Check that it matches these details."
          : "We could not load this page automatically. Check it yourself."}
      </p>
      <ListingForm
        listing={item.listing}
        submit={(listing) => review({ id: item.id, approve: true, listing })}
      >
        {(busy) => (
          <button className="primary" disabled={busy}>
            Approve and publish
          </button>
        )}
      </ListingForm>
      <form
        className="share-actions"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await review({ id: item.id, approve: false, note });
          } catch (e) {
            fail(e.message);
          }
        }}
      >
        <input
          aria-label="Reason shown to the person who shared it"
          placeholder="Reason, shown to them (optional)"
          maxLength={300}
          value={note}
          onChange={(e) => write(e.target.value)}
        />
        <button>Decline</button>
        {failed && <span role="alert">{failed}</span>}
      </form>
    </details>
  );
}

export function ManageListings({ api, list, relist }) {
  const [queue, load] = useState([]),
    [editing, edit] = useState(null),
    [find, search] = useState(""),
    [message, say] = useState("");
  useEffect(() => {
    api("suggestions")
      .then((v) => load(v.queue))
      .catch((e) => say(e.message));
  }, [api]);
  const live = list.filter((o) => o.live);
  const found = live.filter((o) =>
    (o.title + " " + o.org).toLowerCase().includes(find.trim().toLowerCase()),
  );
  return (
    <>
      {message && <p role="status">{message}</p>}
      <section>
        <h2>Community submissions ({queue.length})</h2>
        {!queue.length && <p>Nothing is waiting for review.</p>}
        {queue.map((item) => (
          <Suggestion
            key={item.id}
            item={item}
            review={async (data) => {
              load((await api("review", data)).queue);
              say(data.approve ? "Published." : "Declined.");
              await relist();
            }}
          />
        ))}
      </section>
      <section id="listing-form">
        <h2>{editing ? "Edit opportunity" : "Add an opportunity"}</h2>
        {!editing && <p>Goes live for everyone straight away.</p>}
        <ListingForm
          key={editing?.id ?? "new"}
          listing={editing || undefined}
          submit={async (values, form) => {
            say("");
            await api("publish", { ...values, id: editing?.id });
            form.reset();
            edit(null);
            say(editing ? "Changes saved." : "Published.");
            await relist();
          }}
        >
          {(busy) => (
            <>
              <button className="primary" disabled={busy}>
                {editing ? "Save changes" : "Publish"}
              </button>
              {editing && (
                <button type="button" onClick={() => edit(null)}>
                  Cancel
                </button>
              )}
            </>
          )}
        </ListingForm>
      </section>
      <section>
        <h2>Live opportunities ({live.length})</h2>
        <input
          aria-label="Find an opportunity"
          placeholder="Find by title or organisation"
          value={find}
          onChange={(e) => search(e.target.value)}
        />
        {found.slice(0, 20).map((o) => (
          <div className="share-item" key={o.id}>
            <div>
              <b>{o.title}</b>
              <small>
                {o.org} ·{" "}
                {{ team: "Added by you", community: "Community" }[o.by] ||
                  o.source ||
                  "Found by AI"}
              </small>
            </div>
            <div className="share-actions">
              {!o.source && (
                <button
                onClick={() => {
                  edit(o);
                  say("Editing " + o.title);
                  document.getElementById("listing-form").scrollIntoView();
                }}
              >
                Edit
                </button>
              )}
              <button
                onClick={async () => {
                  if (!window.confirm(`Remove "${o.title}" for everyone?`))
                    return;
                  try {
                    await api("unpublish", { id: o.id });
                    if (editing?.id === o.id) edit(null);
                    await relist();
                  } catch (e) {
                    say(e.message);
                  }
                }}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        {found.length > 20 && (
          <p>Showing 20 of {found.length}. Search to find others.</p>
        )}
      </section>
    </>
  );
}
