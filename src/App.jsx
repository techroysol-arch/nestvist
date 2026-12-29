import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Compass,
  GraduationCap,
  BriefcaseBusiness,
  HandCoins,
  Award,
  FileText,
  Bookmark,
  CalendarDays,
  Sparkles,
  UserRound,
  FolderClosed,
  Bell,
  Settings,
  CircleHelp,
  Search,
  Menu,
  ChevronDown,
  ArrowRight,
  MapPin,
  Clock3,
  CalendarClock,
  X,
  ChevronRight,
  Send,
  Shield,
  SlidersHorizontal,
  Check,
  Globe2,
  MessagesSquare,
} from "lucide-react";
import "./App.css";
import Landing from "./Landing";
import { Traffic } from "./Traffic";
import { usePage } from "./usePage";
const nav = [
  "Dashboard",
  "All Opportunities",
  "Scholarships",
  "Jobs & Careers",
  "Grants & Funding",
  "Fellowships",
  "My Applications",
  "Saved Opportunities",
  "Application Calendar",
  "AI Application Assistant",
  "My Profile",
  "My Documents",
  "Notifications",
  "Settings",
  "Help & Support",
  "Administration",
];
const icons = [
  LayoutDashboard,
  Compass,
  GraduationCap,
  BriefcaseBusiness,
  HandCoins,
  Award,
  FileText,
  Bookmark,
  CalendarDays,
  Sparkles,
  UserRound,
  FolderClosed,
  Bell,
  Settings,
  CircleHelp,
  Shield,
];
const cats = ["Scholarship", "Job", "Grant", "Fellowship"],
  statuses = [
    "Preparing",
    "Applied",
    "Under Review",
    "Interview or Assessment",
    "Successful",
    "Unsuccessful",
  ];
const steps = [
  "Personal information",
  "Your goals",
  "Education",
  "Professional profile",
  "Entrepreneurial profile",
  "Preferences",
];
const fields = [
  "Name,Residence,Nationality,Location,Age range",
  "Interests",
  "Qualification,Institution,Course,Graduation year,Grade,Study level,Study destinations",
  "Employment,Years of experience,Skills,Industry,Job type,Work mode,Work countries",
  "Business name,Business industry,Stage,Operating country,Funding needs,Description,Innovation focus",
  "Destinations",
];
const prefs = [
  "Fully funded only",
  "Partially funded",
  "Paid",
  "Remote",
  "International",
  "Deadline reminders",
];
const format = (
  date,
  options = { month: "short", day: "numeric", year: "numeric" },
) =>
  date
    ? new Date(date).toLocaleDateString("en-US", options)
    : "See provider for deadline";
const byDate = (a, b) => (a.date || 9e15) - (b.date || 9e15);
async function api(a, data = {}) {
  const body = JSON.stringify(data);
  const r = await fetch("/api/" + a, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    // Lets small saves outlive a reload. Browsers cap these at 64 KB in total.
    keepalive: a === "save" && new Blob([body]).size < 30000,
  });
  if (r.status === 429)
    throw Error("Too many requests. Please wait one minute.");
  if (!r.ok)
    throw Error(
      "Unable to save or load data. Check file sizes and connection.",
    );
  const v = await r.json();
  if (v.error) throw Error(v.error);
  return v;
}
const toggle = (arr, n) =>
  arr.includes(n) ? arr.filter((x) => x !== n) : [...arr, n];
function Brand({ inline = false }) {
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
    <a href="#welcome" className="brand">
      {logo}
    </a>
  );
}
function Chart({ n }) {
  const p = [
    "0,30 9,26 18,29 27,16 36,21 45,12 54,16 63,5 72,8 81,1",
    "0,29 10,24 20,26 31,13 41,18 51,16 61,8 71,11 81,2",
    "0,31 10,21 20,25 30,18 40,21 50,9 60,14 70,5 81,2",
    "0,30 10,24 20,27 30,14 40,19 50,11 60,16 70,6 81,3",
  ][n];
  return (
    <svg viewBox="-2 -2 86 44" className="chart">
      <defs>
        <linearGradient id={"c" + n} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".25" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={"0,40 " + p + " 81,40"} fill={"url(#c" + n + ")"} />
      <polyline
        points={p}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
let queue = Promise.resolve(),
  current = {}, // latest user data, including edits not sent yet
  pending = null; // latest edit waiting to be sent
async function flush() {
  while (pending) {
    const data = pending;
    pending = null;
    await api("save", data);
  }
}
// Sends an edit still waiting when the page is closed or reloaded.
window.addEventListener("pagehide", () => {
  flush().catch(() => {});
});
// Crops to a small square. Redrawing also drops location data in the photo.
async function squarePhoto(file) {
  const image = await createImageBitmap(file),
    side = Math.min(image.width, image.height),
    canvas = document.createElement("canvas"),
    size = 192;
  canvas.width = canvas.height = size;
  const draw = canvas.getContext("2d");
  draw.fillStyle = "white";
  draw.fillRect(0, 0, size, size);
  draw.drawImage(
    image,
    (image.width - side) / 2,
    (image.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  return canvas.toDataURL("image/jpeg", 0.8);
}
function App() {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [db, set] = useState(),
    [hash, route] = useState(location.hash),
    [q, search] = useState(""),
    [menu, open] = useState(false),
    [modal, show] = useState(""),
    [step, next] = useState(0),
    [filter, choose] = useState(-1),
    [sort, order] = useState(false),
    [target, pick] = useState(0),
    [answer, reply] = useState(""),
    [err, error] = useState(""),
    [email, address] = useState(""),
    [aiScores, rank] = useState({}),
    [matching, busy] = useState(false);
  // Rematch however the profile form is closed, not only on Finish.
  useEffect(() => {
    if (modal === "profile")
      return () => {
        refresh().catch((e) => error(e.message));
      };
  }, [modal]);
  useEffect(() => {
    api("load")
      .then((v) => {
        current = v.data;
        set(v);
        if (!v.data.profile && !v.user.startsWith("demo-")) show("profile");
      })
      .catch((e) => error(e.message));
    window.onhashchange = () => {
      route(location.hash);
      show("");
      open(false);
      window.scrollTo(0, 0);
    };
    window.onkeydown = (e) => {
      if (e.key === "Escape") {
        show("");
        open(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        document.querySelector("#search")?.focus();
      }
    };
  }, []);
  useEffect(() => {
    if (db?.google && ["signin", "signup"].includes(modal)) {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.onload = () => {
        window.google.accounts.id.initialize({
          client_id: db.google,
          callback: (r) =>
            api("google", r)
              .then(reload)
              .catch((e) => error(e.message)),
        });
        window.google.accounts.id.renderButton(
          document.querySelector("#google"),
          {},
        );
      };
      document.head.append(script);
    }
  }, [modal, db?.google]);
  function reload() {
    location.hash = "Dashboard";
    location.reload();
  }
  const { page, landing: isPublic, missing } = usePage(hash, nav, Boolean(db));
  if (!db) return <center>{err || "Loading NESVIST…"}</center>;
  const { data, user, list, admin } = db,
    {
      profile = {},
      goals = [],
      saved = [],
      apps = {},
      docs = [],
      preferences = [],
    } = data;
  const demo = user.startsWith("demo-"),
    name = profile.Name || user.split("@")[0],
    picture = data.avatar || (demo ? "/avatar.jpg" : ""),
    avatar = picture ? (
      <img className="avatar" src={picture} alt="" />
    ) : (
      <b className="avatar">{name[0]?.toUpperCase()}</b>
    );
  if (missing || (page === 15 && !admin))
    return (
      <main>
        <h1>404 · Page not found</h1>
        <a href="/">Return to NESVIST</a>
      </main>
    );
  const home = page <= 0 && hash !== "#matches";
  function go(i, s = "") {
    location.hash = encodeURIComponent(nav[i]);
    open(false);
    show("");
    search(s);
    choose(-1);
    order(false);
    window.scrollTo(0, 0);
  }
  function save(patch) {
    if (patch.goals || patch.preferences) rank({});
    const data = { ...current, ...patch };
    current = pending = data;
    set((db) => ({ ...db, data }));
    queue = queue
      .then(flush)
      .catch((e) => error(e.message + " Reload before continuing."));
  }
  // Saves finish first so matching sees the latest profile.
  async function refresh() {
    busy(true);
    try {
      await queue;
      const { list } = await api("match");
      set((db) => ({ ...db, list }));
      rank({});
    } finally {
      busy(false);
    }
  }
  const edit = () => {
    next(0);
    show("profile");
  };
  const complete = Math.min(
    100,
    10 *
      (Object.values(profile).filter(Boolean).length +
        Number(goals.length > 0)),
  );

  const all = list.map((o) => {
    // Calendar days, so a deadline tomorrow is always one day away.
    const days = o.date
      ? Math.round(
          (new Date(o.date).setHours(0, 0, 0, 0) -
            new Date(now).setHours(0, 0, 0, 0)) /
            86400000,
        )
      : Infinity;
    const reasons = [];
    if (goals.includes(o.type)) reasons.push(nav[o.type + 2]);
    const values = Object.values(profile).join(",").toLowerCase();
    for (const v of [o.place, o.skill, o.fund])
      if (
        values.includes(v.toLowerCase()) ||
        preferences.includes(v) ||
        (v === "Fully funded" && preferences.includes(prefs[0]))
      )
        reasons.push(v);
    if (o.match) reasons.splice(0, Infinity, ...o.match.reasons);
    const score =
      aiScores[o.id] ??
      o.match?.score ??
      Math.min(
        99,
        56 +
          (goals.includes(o.type) ? 24 : 0) +
          8 * reasons.filter((v) => v !== nav[o.type + 2]).length +
          (demo ? [8, 5, 3, 7][o.id] || 0 : 0),
      );
    return { ...o, score, days, reasons };
  });
  const matched = all
    .filter(
      (o) =>
        o.days >= 0 &&
        (!o.match || o.match.score >= 50) &&
        (!goals.length || goals.includes(o.type)) &&
        (!preferences.includes(prefs[0]) || o.fund === "Fully funded"),
    )
    .sort((a, b) => b.score - a.score);
  const tracking = all.filter((o) => o.id in apps),
    bookmarks = all.filter((o) => saved.includes(o.id)),
    deadlines = all
      .filter(
        (o) =>
          o.date &&
          o.days >= 0 &&
          (apps[o.id] === 0 || (!(o.id in apps) && saved.includes(o.id))),
      )
      .sort(byDate);
  const visible = (
    home || hash === "#matches"
      ? matched
      : page === 6
        ? tracking
        : page === 7
          ? bookmarks
          : page === 8
            ? deadlines
            : all
  ).filter(
    (o) =>
      (page < 2 || page > 5 || o.type === page - 2) &&
      (filter < 0 || o.type === filter) &&
      [o.title, o.org, o.place, o.fund, o.skill, cats[o.type], o.kind]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  if (sort) visible.sort(byDate);
  const link = (i, t = "View all") => (
    <button className="link" onClick={() => go(i)}>
      {t} <ArrowRight />
    </button>
  );
  const status = (o) => (
    <select
      value={apps[o.id] ?? ""}
      onChange={(e) => {
        const a = { ...apps };
        if (e.target.value === "") delete a[o.id];
        else a[o.id] = +e.target.value;
        save({ apps: a });
      }}
    >
      <option value="">Untracked</option>
      {statuses.map((t, i) => (
        <option value={i} key={t}>
          {t}
        </option>
      ))}
    </select>
  );
  const bookmark = (o) => (
    <button
      aria-label={saved.includes(o.id) ? "Unsave" : "Save"}
      className={saved.includes(o.id) ? "selected" : ""}
      onClick={() => save({ saved: toggle(saved, o.id) })}
    >
      <Bookmark fill={saved.includes(o.id) ? "currentColor" : "none"} />
    </button>
  );
  const logo = (o) => (
    <div className="logo">
      {o.domain ? <img src={"/" + o.domain + ".png"} /> : <Globe2 />}
    </div>
  );
  const card = (o) => (
    <article key={o.id}>
      {logo(o)}
      <div className="grow">
        <button className="title" onClick={() => show(o)}>
          {o.title}
        </button>
        <p>
          {o.org}
          {o.live ? " · Provider link available" : ""}
        </p>
        <div className="meta">
          <span className={"tag color" + o.type}>{o.kind || cats[o.type]}</span>
          <span>
            <MapPin />
            {o.place}
          </span>
          <span>
            <BriefcaseBusiness />
            {o.fund}
          </span>
          <span>
            <Clock3 />
            {o.days < 0 ? "Closed" : format(o.date)}
          </span>
        </div>
      </div>
      <div className="end">
        <div className="row">
          <span className="match" title={o.reasons.join(", ")}>
            <Sparkles />
            {o.score}% Match
          </span>
          {bookmark(o)}
        </div>
        {page === 6 ? (
          status(o)
        ) : (
          <button className="details" onClick={() => show(o)}>
            View Details <ChevronRight />
          </button>
        )}
      </div>
    </article>
  );
  const progress = (
    <section>
      <div className="row">
        <h2>My Application Progress</h2>
        {link(6, "View Applications")}
      </div>
      {statuses.map((s, i) => {
        const n = tracking.filter((o) => apps[o.id] === i).length;
        return (
          <div className="progress" key={s}>
            {s}
            <progress max={tracking.length || 1} value={n} />
            {n}
          </div>
        );
      })}
    </section>
  );
  const opportunities = (
    <section className="list">
      {home && (
        <div className="row">
          <h2>
            <Sparkles className="blue" />
            Opportunities Matched for You
          </h2>
          {link(1)}
        </div>
      )}
      <small className="sample">
        {matching
          ? "Matching opportunities to your profile…"
          : visible.some((o) => !o.live)
            ? "Sample listings · Dates and availability are unverified."
            : "Found on the web by AI · Confirm details with the provider."}
      </small>
      <div className="row tabs">
        {(page < 2 || page > 5) &&
          [
            "All",
            ...nav
              .slice(2, 6)
              .map((t, i) => (i === 1 ? "Jobs" : i === 2 ? "Grants" : t)),
          ].map((t, i) => (
            <button
              key={t}
              className={filter === i - 1 ? "active" : ""}
              onClick={() => choose(i - 1)}
            >
              {t}
            </button>
          ))}
        <button
          title="Sort by earliest deadline"
          className={"sort " + (sort ? "active" : "")}
          onClick={() => order(!sort)}
        >
          <SlidersHorizontal />
          {sort ? "Earliest" : "Sort"}
        </button>
      </div>
      {visible.slice(0, home ? 5 : undefined).map(card)}
      {!visible.length && (
        <p>No opportunities here yet. {link(1, "Explore all")}</p>
      )}
      {home && link(1, "View All Opportunities")}
    </section>
  );
  const reminders = (
    <section>
      <div className="row">
        <h2>Upcoming Deadlines</h2>
        {link(8)}
      </div>
      {deadlines.slice(0, 4).map((o, i) => (
        <button key={o.id} className="deadline" onClick={() => show(o)}>
          <b className={"date d" + i}>
            {format(o.date, { month: "short" })}
            <strong>{format(o.date, { day: "numeric" })}</strong>
          </b>
          <div>
            <b>{o.title}</b>
            <small>{o.days === 0 ? "Today" : o.days + " days left"}</small>
          </div>
          <ChevronRight />
        </button>
      ))}
      {!deadlines.length && <p>Save an opportunity to see its deadline.</p>}
    </section>
  );
  const dashboard = (
    <>
      <div className="row welcome">
        <div>
          <h1>
            Good{" "}
            {new Date(now).getHours() < 12
              ? "morning"
              : new Date(now).getHours() < 18
                ? "afternoon"
                : "evening"}
            , {name.split(" ")[0]} 👋
          </h1>
          <p>Here are opportunities selected for your next big move.</p>
        </div>
        <button className="today" onClick={() => go(8)}>
          <CalendarDays />
          {format(now, {
            weekday: "short",
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </button>
      </div>
      <div className="metrics">
        {[
          "Matched Opportunities",
          "Applications in Progress",
          "Saved Opportunities",
          "Upcoming Deadlines",
        ].map((t, i) => {
          const Icon = [Sparkles, FileText, Bookmark, CalendarClock][i];
          return (
            <button
              key={t}
              className={"metric color" + i}
              onClick={() =>
                i ? go([1, 6, 7, 8][i]) : (location.hash = "matches")
              }
            >
              <div>
                <i>
                  <Icon />
                </i>
                {t}
              </div>
              <strong>
                {
                  [
                    matched.length,
                    tracking.filter((o) => apps[o.id] < 4).length,
                    saved.length,
                    deadlines.length,
                  ][i]
                }
              </strong>
              {demo && <Chart n={i} />}
              <small>
                {
                  [
                    matched.filter((o) => o.score >= 90).length +
                      " strong matches",
                    tracking.filter((o) => apps[o.id] === 0).length +
                      " in preparation",
                    bookmarks.filter((o) => !(o.id in apps)).length +
                      " to explore",
                    deadlines.filter((o) => o.days <= 7).length +
                      " within 7 days",
                  ][i]
                }
              </small>
            </button>
          );
        })}
      </div>
      <div className="grid">
        <div>
          {opportunities}
          {progress}
        </div>
        <aside>
          <section className="profile">
            <div className="identity">
              {avatar}
              <div>
                <h2>{name}</h2>
                <p>
                  <MapPin />
                  {profile.Location || "Add location"}
                </p>
              </div>
            </div>
            <div className="row">
              <b>Profile completion</b>
              <b className="blue">{complete}%</b>
            </div>
            <progress value={complete} max="100" />
            <button className="primary" onClick={edit}>
              {complete === 100 ? "Edit" : "Complete"} Profile <ArrowRight />
            </button>
          </section>
          {reminders}
          <section>
            <h2>
              <Sparkles className="blue" />
              Application Assistant
            </h2>
            <p>Turn your experience into a tailored application.</p>
            {link(9, "Start writing")}
          </section>
        </aside>
      </div>
    </>
  );
  const selected = all.find((o) => o.id === target) || all[0];
  const assistant = (
    <section>
      <h2>
        <Sparkles />
        Application Assistant
      </h2>
      <p>
        {db.ai
          ? "Your request, profile and selected listing will be shared with OpenAI."
          : "Template mode · Connect an AI key for custom feedback."}
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const prompt = e.target.prompt.value;
          reply("Preparing…");
          try {
            reply(
              db.ai
                ? (await api("assist", { profile, selected, prompt })).answer
                : "Dear " +
                    selected.org +
                    " team,\n\nI am applying for the " +
                    selected.title +
                    " opportunity. My background in " +
                    (profile.Industry || "[field]") +
                    " and experience with " +
                    (profile.Skills || "[skills]") +
                    " align with your focus on " +
                    selected.skill +
                    ".\n\n" +
                    prompt +
                    "\n\n[Add a specific result and explain why this programme matters to you.]\n\nSincerely,\n" +
                    name,
            );
          } catch (e) {
            reply(e.message);
          }
        }}
      >
        <select
          value={selected?.id}
          onChange={(e) => {
            pick(+e.target.value);
            reply("");
          }}
        >
          {all.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title}
            </option>
          ))}
        </select>
        <textarea
          required
          name="prompt"
          placeholder={
            db.ai
              ? "Ask for a draft or paste your essay for feedback"
              : "Describe a relevant achievement for your letter"
          }
        />
        <button className="primary">
          <Send />
          Generate draft
        </button>
      </form>
      {answer && (
        <textarea
          className="output"
          value={answer}
          onChange={(e) => reply(e.target.value)}
        />
      )}
    </section>
  );
  const account = (
    <section>
      <h2>{name}</h2>
      <p>{demo ? "Demo account" : user}</p>
      {page === 10 &&
        Object.entries(profile).map(
          ([k, v]) =>
            v && (
              <p key={k}>
                <b>{k}</b> · {v}
              </p>
            ),
        )}
      <button className="primary" onClick={edit}>
        Edit profile and preferences
      </button>
      {demo ? (
        <>
          <button onClick={() => show("signin")}>Sign In</button>
          <button onClick={() => show("signup")}>Create account</button>
        </>
      ) : (
        <button
          onClick={() =>
            api("logout").then(() => {
              location.hash = "welcome";
              location.reload();
            })
          }
        >
          Sign out
        </button>
      )}
      <a href="#welcome">Visit NESVIST</a>
    </section>
  );
  const pages = {
    9: assistant,
    10: account,
    11: (
      <section>
        <h2>My Documents</h2>
        <p>Up to 8 MB total. Use sample files in demo mode.</p>
        <input
          type="file"
          onChange={(e) => {
            const f = e.target.files[0];
            if (!f) return;
            if (f.size + docs.reduce((n, d) => n + d.size, 0) > 8000000)
              return error("8 MB limit exceeded");
            const reader = new FileReader();
            reader.onload = () =>
              save({
                docs: [
                  ...docs,
                  { name: f.name, size: f.size, url: reader.result },
                ],
              });
            reader.readAsDataURL(f);
          }}
        />
        {docs.map((d, i) => (
          <div className="row" key={i}>
            <a
              download={d.name}
              href={
                typeof d.url === "string" && d.url.startsWith("data:")
                  ? d.url
                  : undefined
              }
            >
              {d.name}
            </a>
            <button onClick={() => save({ docs: docs.filter((x) => x !== d) })}>
              Delete
            </button>
          </div>
        ))}
      </section>
    ),
    12: (
      <>
        <section>
          <h2>{matched.length} matches for your profile</h2>
          {link(1, "Explore opportunities")}
          <button onClick={() => save({ read: true })}>
            {data.read ? "Read" : "Mark as read"}
          </button>
        </section>
        {reminders}
      </>
    ),
    13: account,
    14: (
      <section>
        <h2>Help & Support</h2>
        <p>
          Save opportunities using the bookmark. Open View Details to track your
          application. Change its stage in My Applications or select Untracked
          to remove it.
        </p>
        <p>
          Match percentages estimate fit based on goals and profile details.
          Confirm eligibility with the provider. Example dates are illustrative.
        </p>
        {link(10, "Manage profile")}
      </section>
    ),
    15: admin && (
      <>
        <Traffic api={api} />
        <section>
          <h2>{list.length} listings</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const b = Object.fromEntries(new FormData(e.target));
              await api("publish", {
                ...b,
                type: +b.type,
                date: Date.parse(b.date) + 43200000,
              });
              location.reload();
            }}
          >
            {["title", "org", "place", "skill", "fund", "date", "url"].map(
              (t) => (
                <input
                  key={t}
                  required
                  name={t}
                  placeholder={t}
                  type={["date", "url"].includes(t) ? t : "text"}
                />
              ),
            )}
            <select name="type">
              {cats.map((t, i) => (
                <option key={t} value={i}>
                  {t}
                </option>
              ))}
            </select>
            <button className="primary">Publish verified listing</button>
          </form>
        </section>
      </>
    ),
  };
  const o = typeof modal === "object" ? modal : null;
  const auth = {
    signin: "Sign In",
    signup: "Create account",
    forgot: "Forgot password",
    reset: "Reset password",
    verify: "Verify email",
  };
  const dialog = o ? (
    <>
      {logo(o)}
      <h2>{o.title}</h2>
      <p>
        {o.org} · {o.place} · {o.fund}
      </p>
      <p>
        {o.kind || cats[o.type]} · {o.skill} · {format(o.date)}
      </p>
      {o.summary && <p>{o.summary}</p>}
      {o.eligibility && <p>Eligibility: {o.eligibility}</p>}
      <h3>{o.score}% Match</h3>
      <p>
        {o.reasons.length
          ? (o.match?.ai ? "" : "Profile overlap: ") + o.reasons.join(", ")
          : "Add more profile details to refine this estimate."}{" "}
        Confirm eligibility with the provider.
      </p>
      {!o.live ? (
        <p>Illustrative listing. Availability and deadline are unverified.</p>
      ) : (
        <a href={o.url} target="_blank" rel="noreferrer">
          Apply with provider ↗
        </a>
      )}
      <div className="row">
        {o.id in apps ? (
          status(o)
        ) : (
          <button
            className="primary"
            onClick={() => save({ apps: { ...apps, [o.id]: 0 } })}
          >
            Track application
          </button>
        )}
        {bookmark(o)}
      </div>
      <button
        onClick={() => {
          pick(o.id);
          reply("");
          go(9);
        }}
      >
        <Sparkles />
        Prepare application
      </button>
    </>
  ) : modal === "profile" ? (
    <>
      <small>STEP {step + 1} OF 6</small>
      <h2>{steps[step]}</h2>
      {db.ai && !demo && (
        <p>
          Your profile, without your name, is shared with OpenAI to match you
          with opportunities.
        </p>
      )}
      {step === 0 && (
        <div className="row picture">
          {avatar}
          <label>
            Profile picture
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const file = e.target.files[0];
                e.target.value = "";
                if (!file) return;
                try {
                  save({ avatar: await squarePhoto(file) });
                } catch {
                  error("Could not read that image. Try a JPEG or PNG.");
                }
              }}
            />
          </label>
          {data.avatar && (
            <button onClick={() => save({ avatar: "" })}>Remove</button>
          )}
        </div>
      )}
      {fields[step].split(",").map((f) => (
        <label key={f}>
          {f}
          <input
            maxLength={2000}
            placeholder={
              f === "Interests" ? "e.g. climate, incubators, robotics" : ""
            }
            value={profile[f] || ""}
            onChange={(e) => {
              rank({});
              save({ profile: { ...profile, [f]: e.target.value } });
            }}
          />
        </label>
      ))}
      {[1, 5].includes(step) &&
        (step === 1 ? nav.slice(2, 6) : prefs).map((t, i) => (
          <button
            key={t}
            className="option"
            onClick={() =>
              save(
                step === 1
                  ? { goals: toggle(goals, i) }
                  : { preferences: toggle(preferences, t) },
              )
            }
          >
            {t}
            {(step === 1 ? goals.includes(i) : preferences.includes(t)) && (
              <Check />
            )}
          </button>
        ))}
      <div className="row">
        {step > 0 && <button onClick={() => next(step - 1)}>Back</button>}
        <button
          className="primary"
          onClick={() => {
            if (step < 5) next(step + 1);
            else show("");
          }}
        >
          {step === 5 ? "Finish" : "Continue"}
          <ArrowRight />
        </button>
        {step < 5 && <button onClick={() => next(step + 1)}>Skip</button>}
      </div>
    </>
  ) : (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await api(modal, Object.fromEntries(new FormData(e.target)));
          if (["forgot", "signup"].includes(modal))
            show(modal === "forgot" ? "reset" : "verify");
          else reload();
        } catch (e) {
          error(e.message);
        }
      }}
    >
      <h2>{auth[modal]}</h2>
      <input
        type="email"
        placeholder="Email"
        name="email"
        required
        value={email}
        onChange={(e) => address(e.target.value)}
      />
      {["reset", "verify"].includes(modal) && (
        <input required placeholder="Verification code" name="code" />
      )}
      {!["signup", "forgot"].includes(modal) && (
        <input
          type="password"
          name="password"
          required
          minLength="8"
          placeholder="Password (8+ characters)"
        />
      )}
      <button className="primary">
        {["signup", "forgot"].includes(modal)
          ? "Send verification code"
          : auth[modal]}
      </button>
      <div id="google" />
      {modal === "signin" && (
        <button type="button" onClick={() => show("forgot")}>
          Forgot password?
        </button>
      )}
      <button
        type="button"
        onClick={() => show(modal === "signin" ? "signup" : "signin")}
      >
        {modal === "signin" ? "Create account" : "Sign In"}
      </button>
    </form>
  );
  const landing = (
    <Landing {...{ Brand, go, show, demo, all, hash, menu, open }} />
  );
  return (
    <>
      {isPublic ? (
        landing
      ) : (
        <>
          {menu && <div className="shade" onClick={() => open(false)} />}
          <nav className={menu ? "open" : ""}>
            <Brand />
            <div className="links">
              {nav.slice(0, admin ? 16 : 15).map((t, i) => {
                const Icon = icons[i];
                return (
                  <div key={t}>
                    {[0, 1, 6, 10].includes(i) && (
                      <small>
                        {
                          {
                            0: "Overview",
                            1: "Discover",
                            6: "My Activities",
                            10: "Account",
                          }[i]
                        }
                      </small>
                    )}
                    <button
                      className={(home ? 0 : page) === i ? "active" : ""}
                      onClick={() => go(i)}
                    >
                      <Icon />
                      {t}
                      {i === 12 && !data.read && <em>1</em>}
                    </button>
                  </div>
                );
              })}
            </div>
            <button className="user" onClick={() => go(13)}>
              {avatar}
              <div>
                {name}
                <small>{demo ? "Demo account" : "Personal account"}</small>
              </div>
              <ChevronDown />
            </button>
          </nav>
          <div className="workspace">
            <header>
              <button className="mobile" onClick={() => open(true)}>
                <Menu />
              </button>
              <h2>
                {hash === "#matches"
                  ? "Matched Opportunities"
                  : nav[page] || nav[0]}
              </h2>
              <label className="search">
                <Search />
                <input
                  id="search"
                  placeholder="Search scholarships, jobs, grants and opportunities..."
                  value={q}
                  onChange={(e) => go(1, e.target.value)}
                />
                {q ? (
                  <button onClick={() => search("")}>
                    <X />
                  </button>
                ) : (
                  <kbd>⌘ K</kbd>
                )}
              </label>
              <button onClick={() => go(9)}>
                <MessagesSquare />
              </button>
              <button
                className={data.read ? "" : "unread"}
                onClick={() => go(12)}
              >
                <Bell />
              </button>
              <button className="headuser" onClick={() => go(13)}>
                {avatar}
                <ChevronDown />
              </button>
            </header>
            <main>
              {home
                ? dashboard
                : pages[page] || (
                    <>
                      {page === 6 && progress}
                      {page === 1 && db.ai && !demo && (
                        <button
                          className="primary"
                          onClick={async () => {
                            try {
                              await refresh();
                            } catch {
                              error("Could not calculate AI scores");
                            }
                          }}
                        >
                          AI match scores
                        </button>
                      )}
                      {opportunities}
                    </>
                  )}
              <small className="notice">
                {list.some((o) => !o.live) &&
                  "Sample listings and deadlines are illustrative. "}
                Verify availability with providers.
              </small>
            </main>
          </div>
        </>
      )}
      {modal && (
        <div className="overlay" onClick={() => show("")}>
          <section role="dialog" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => show("")}>
              <X />
            </button>
            {dialog}
          </section>
        </div>
      )}
      {err && (
        <button className="error" onClick={() => error("")}>
          {err}
          <X />
        </button>
      )}
    </>
  );
}
export default App;
