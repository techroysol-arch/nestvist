import { useEffect, useState } from "react";
import { Coins, Download, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import "./Cv.css";

const contactFields = [
  ["name", "Full name", "text"],
  ["email", "Email", "email"],
  ["phone", "Phone", "tel"],
  ["location", "Location", "text"],
  ["links", "Links", "text"],
];
const storyFields = [
  [
    "experience",
    "Work experience",
    "Role, organisation and dates for each job, then what you did and what changed because of it.",
  ],
  [
    "education",
    "Education",
    "Qualification, school, dates and grade for each one.",
  ],
  ["skills", "Skills", "Tools, languages and strengths."],
  [
    "achievements",
    "Achievements",
    "Awards, results and numbers you are proud of.",
  ],
  [
    "extra",
    "Anything else",
    "Certifications, volunteering, projects, languages or referees.",
  ],
];
const join = (...parts) => parts.filter(Boolean).join(" · ");
const money = (cents, currency) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);

function fromProfile(profile, email) {
  const p = (k) => profile[k] || "";
  return {
    name: p("Name"),
    email,
    phone: "",
    location: p("Location") || p("Residence"),
    links: "",
    role: "",
    listing: null,
    experience: [
      p("Employment"),
      p("Years of experience") && p("Years of experience") + " years",
      p("Business name"),
    ]
      .filter(Boolean)
      .join(", "),
    education: [
      "Qualification",
      "Course",
      "Institution",
      "Graduation year",
      "Grade",
    ]
      .map(p)
      .filter(Boolean)
      .join(", "),
    skills: p("Skills"),
    achievements: "",
    extra: "",
  };
}

function Sheet({ contact, content }) {
  const part = (title, body, show) =>
    show && (
      <div className="cv-part">
        <h2>{title}</h2>
        {body}
      </div>
    );
  const bullets = (list) =>
    list.length > 0 && (
      <ul>
        {list.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    );
  const entry = (title, dates, sub, body, key) => (
    <div className="cv-entry" key={key}>
      <div className="cv-line">
        <h3>{title}</h3>
        <span>{dates}</span>
      </div>
      {sub && <p className="cv-sub">{sub}</p>}
      {body}
    </div>
  );
  const c = content;
  return (
    <div className="cv-sheet">
      <h1>{contact.name}</h1>
      {c.headline && <p className="cv-headline">{c.headline}</p>}
      <p className="cv-contact">
        {join(contact.email, contact.phone, contact.location, contact.links)}
      </p>
      {part("Profile", <p>{c.summary}</p>, c.summary)}
      {part(
        "Experience",
        c.experience.map((x, i) =>
          entry(
            x.role || x.organisation,
            x.dates,
            join(x.role && x.organisation, x.place),
            bullets(x.points),
            i,
          ),
        ),
        c.experience.length > 0,
      )}
      {part(
        "Education",
        c.education.map((x, i) =>
          entry(
            x.award || x.institution,
            x.dates,
            x.award && x.institution,
            x.details && <p>{x.details}</p>,
            i,
          ),
        ),
        c.education.length > 0,
      )}
      {part("Skills", <p>{c.skills.join(" · ")}</p>, c.skills.length > 0)}
      {part("Achievements", bullets(c.achievements), c.achievements.length > 0)}
      {c.extras.map((x, i) => (
        <div className="cv-part" key={i}>
          <h2>{x.heading}</h2>
          {bullets(x.items)}
        </div>
      ))}
    </div>
  );
}

function Editor({ cv, done, cancel }) {
  const [contact, setContact] = useState(cv.contact);
  const [content, setContent] = useState(cv.content);
  const [saving, busy] = useState(false);
  const put = (key, value) => setContent((c) => ({ ...c, [key]: value }));
  const area = (label, value, change, rows = 4) => (
    <label>
      {label}
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
  const perLine = (label, list, change, rows) =>
    area(
      label + " (one per line)",
      list.join("\n"),
      (v) => change(v.split("\n")),
      rows,
    );
  // Repeating blocks such as jobs. The last field is a list or long text.
  const group = (key, title, fields, long) => {
    const rows = content[key];
    const set = (i, k, v) =>
      put(
        key,
        rows.map((r, n) => (n === i ? { ...r, [k]: v } : r)),
      );
    return (
      <fieldset>
        <legend>{title}</legend>
        {rows.map((r, i) => (
          <div className="cv-block" key={i}>
            <div className="cv-fields">
              {fields.map(([k, label]) => (
                <label key={k}>
                  {label}
                  <input
                    value={r[k]}
                    onChange={(e) => set(i, k, e.target.value)}
                  />
                </label>
              ))}
            </div>
            {Array.isArray(r[long[0]])
              ? perLine(long[1], r[long[0]], (v) => set(i, long[0], v))
              : area(long[1], r[long[0]], (v) => set(i, long[0], v), 2)}
            <button
              type="button"
              onClick={() =>
                put(
                  key,
                  rows.filter((_, n) => n !== i),
                )
              }
            >
              <Trash2 /> Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            put(key, [
              ...rows,
              {
                ...Object.fromEntries(fields.map(([k]) => [k, ""])),
                [long[0]]: long[2],
              },
            ])
          }
        >
          <Plus /> Add
        </button>
      </fieldset>
    );
  };
  return (
    <form
      className="cv-editor"
      onSubmit={async (e) => {
        e.preventDefault();
        busy(true);
        await done({ id: cv.id, contact, content });
        busy(false);
      }}
    >
      <div className="cv-fields">
        {contactFields.map(([k, label, type]) => (
          <label key={k}>
            {label}
            <input
              type={type}
              required={k === "name"}
              value={contact[k]}
              onChange={(e) => setContact({ ...contact, [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          Headline
          <input
            value={content.headline}
            onChange={(e) => put("headline", e.target.value)}
          />
        </label>
      </div>
      {area("Profile", content.summary, (v) => put("summary", v))}
      {group(
        "experience",
        "Experience",
        [
          ["role", "Role"],
          ["organisation", "Organisation"],
          ["place", "Place"],
          ["dates", "Dates"],
        ],
        ["points", "Points", []],
      )}
      {group(
        "education",
        "Education",
        [
          ["award", "Qualification"],
          ["institution", "Institution"],
          ["dates", "Dates"],
        ],
        ["details", "Details", ""],
      )}
      {perLine("Skills", content.skills, (v) => put("skills", v))}
      {perLine("Achievements", content.achievements, (v) =>
        put("achievements", v),
      )}
      {group(
        "extras",
        "Other sections",
        [["heading", "Heading"]],
        ["items", "Items", []],
      )}
      <div className="cv-actions">
        <button className="primary" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function download(cv) {
  // Browsers suggest the page title as the file name.
  const title = document.title;
  document.title = `${cv.contact.name} CV`;
  window.addEventListener("afterprint", () => (document.title = title), {
    once: true,
  });
  window.print();
}

export default function CvWriter({
  updateCredits,
  api,
  user,
  demo,
  profile,
  list,
  ai,
  show,
}) {
  const draftKey = "nv-cv-brief-" + user;
  const [state, load] = useState(null),
    [open, select] = useState(null), // id of the CV on screen, or null for the form
    [editing, edit] = useState(false),
    [writing, write] = useState(false),
    [paying, pay] = useState(""),
    [message, say] = useState("");
  const [brief, setBrief] = useState(() => {
    const blank = fromProfile(profile, demo ? "" : user);
    try {
      // Kept while the user is away on the payment page.
      return { ...blank, ...JSON.parse(sessionStorage.getItem(draftKey)) };
    } catch {
      return blank;
    }
  });
  useEffect(() => {
    if (demo) return;
    const payment = new URLSearchParams(location.search).get("payment");
    api("cvs")
      .then((v) => {
        load(v);
        updateCredits(v.credits);
        if (payment)
          say(
            payment === "done"
              ? "Payment received. Your credits are ready."
              : "We have not received a payment yet. If you paid, your credits will appear here shortly.",
          );
      })
      .catch((e) => say(e.message));
    if (payment) history.replaceState(null, "", "/" + location.hash);
  }, [api, demo, updateCredits]);

  function change(patch) {
    const next = { ...brief, ...patch };
    setBrief(next);
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(next));
    } catch {
      // The draft still works without browser storage.
    }
  }
  async function run(action, data) {
    say("");
    try {
      const v = await api(action, data);
      load(v);
      updateCredits(v.credits);
      return v;
    } catch (e) {
      say(e.message);
      return null;
    }
  }

  if (demo)
    return (
      <section>
        <h2>CV Writer</h2>
        <p>
          Share your details, education, skills and achievements, and get a
          polished CV tailored to the role you want. New accounts start with
          free credits.
        </p>
        <div className="cv-actions">
          <button className="primary" onClick={() => show("signup")}>
            Create account
          </button>
          <button onClick={() => show("signin")}>Sign In</button>
        </div>
      </section>
    );
  if (!state)
    return (
      <section>
        <p role="status">{message || "Loading your CVs…"}</p>
      </section>
    );

  const { credits, cvs, packs, currency, payments } = state;
  const cv = cvs.find((c) => c.id === open && c.content);
  const credit = (n) => n + (n === 1 ? " credit" : " credits");

  const store = (
    <section>
      <h2>Buy credits</h2>
      <p>One credit writes one CV. Editing and downloading are free.</p>
      <div className="cv-packs">
        {packs.map((p) => (
          <button
            key={p.id}
            disabled={!payments || !!paying}
            onClick={async () => {
              pay(p.id);
              say("");
              try {
                location.href = (await api("buy", { pack: p.id })).url;
              } catch (e) {
                say(e.message);
                pay("");
              }
            }}
          >
            <strong>{credit(p.credits)}</strong>
            <span>
              {paying === p.id ? "Opening…" : money(p.price, currency)}
            </span>
          </button>
        ))}
      </div>
      <small>
        {payments
          ? "You pay securely on Paystack."
          : "Buying credits is not available yet."}
      </small>
    </section>
  );

  const form = (
    <section>
      <h2>Your brief</h2>
      <p>
        Rough notes are fine. The more detail you give, the stronger the CV.
      </p>
      <form
        className="cv-editor"
        onSubmit={async (e) => {
          e.preventDefault();
          write(true);
          const v = await run("cvwrite", brief);
          // A failed or interrupted request may still have changed the balance.
          if (v) select(v.id);
          else await api("cvs").then(load, () => {});
          write(false);
          window.scrollTo(0, 0);
        }}
      >
        <div className="cv-fields">
          <label>
            Role you want
            <input
              required
              maxLength={200}
              placeholder="e.g. Product designer"
              value={brief.role}
              onChange={(e) => change({ role: e.target.value })}
            />
          </label>
          <label>
            Tailor to an opportunity
            <select
              value={brief.listing ?? ""}
              onChange={(e) =>
                change({
                  listing: e.target.value === "" ? null : +e.target.value,
                })
              }
            >
              <option value="">None</option>
              {list.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title} · {o.org}
                </option>
              ))}
            </select>
          </label>
          {contactFields.map(([k, label, type]) => (
            <label key={k}>
              {label}
              <input
                type={type}
                maxLength={300}
                required={k === "name"}
                value={brief[k]}
                onChange={(e) => change({ [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
        {storyFields.map(([k, label, hint]) => (
          <label key={k}>
            {label}
            <textarea
              maxLength={6000}
              placeholder={hint}
              value={brief[k]}
              onChange={(e) => change({ [k]: e.target.value })}
            />
          </label>
        ))}
        <small>
          Your brief is shared with OpenAI to write the CV. Your name, email,
          phone, location and links from the boxes above are not.
        </small>
        <div className="cv-actions">
          <button className="primary" disabled={writing || !ai || credits < 1}>
            <Sparkles />
            {writing ? "Writing your CV…" : "Write my CV · 1 credit"}
          </button>
          {writing && <span role="status">This can take a minute.</span>}
          {!writing && credits < 1 && (
            <span>You have no credits left. Buy more to continue.</span>
          )}
          {!ai && <span>The CV writer is not available yet.</span>}
        </div>
      </form>
    </section>
  );

  return (
    <div className="cv-layout">
      <div>
        {message && (
          <p className="cv-message" role="status">
            {message}
          </p>
        )}
        {!cv ? (
          form
        ) : editing ? (
          <section>
            <h2>Edit CV</h2>
            <Editor
              cv={cv}
              cancel={() => edit(false)}
              done={async (data) => {
                if (await run("cvsave", data)) edit(false);
              }}
            />
          </section>
        ) : (
          <>
            <div className="cv-actions cv-tools">
              <button className="primary" onClick={() => download(cv)}>
                <Download /> Download PDF
              </button>
              <button onClick={() => edit(true)}>
                <Pencil /> Edit
              </button>
              <button
                onClick={() => {
                  change(cv.brief);
                  select(null);
                }}
              >
                <Plus /> New version from this brief
              </button>
              <button
                onClick={async () => {
                  if (
                    window.confirm(
                      "Delete this CV? This does not return the credit.",
                    ) &&
                    (await run("cvdelete", { id: cv.id }))
                  )
                    select(null);
                }}
              >
                <Trash2 /> Delete
              </button>
            </div>
            <Sheet contact={cv.contact} content={cv.content} />
          </>
        )}
      </div>
      <aside className="cv-side">
        <section>
          <h2>
            <Coins /> {credit(credits)}
          </h2>
          {cv && (
            <button
              className="link"
              onClick={() => {
                select(null);
                edit(false);
              }}
            >
              <Plus /> Write another CV
            </button>
          )}
        </section>
        {cv?.content.tips.length > 0 && (
          <section>
            <h2>Make it stronger</h2>
            <ul>
              {cv.content.tips.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </section>
        )}
        {store}
        {cvs.length > 0 && (
          <section>
            <h2>My CVs</h2>
            {cvs.map((c) => (
              <button
                key={c.id}
                className={"cv-item" + (c.id === open ? " active" : "")}
                disabled={!c.content}
                onClick={() => {
                  select(c.id);
                  edit(false);
                  window.scrollTo(0, 0);
                }}
              >
                <span>{c.role}</span>
                <small>
                  {c.content
                    ? new Date(c.created).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    : "Writing…"}
                </small>
              </button>
            ))}
          </section>
        )}
      </aside>
    </div>
  );
}
